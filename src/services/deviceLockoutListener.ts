import { websocketService, type RealtimeDeviceEvent } from './websocketService';
import {
  deviceService,
  getDeviceLockState,
  setDeviceLockState,
  resolveCurrentDeviceIdentifier,
  getCurrentDeviceIdentifier
} from './deviceService';
import { handleDeviceLockout } from './authSession';
import { isElectron } from './offlineSalesService';

let activeUnsubscribers: Array<() => void> = [];
let activeListenerKey = '';

function isLockoutEvent(event: any, envelope?: any): boolean {
  const eventType = String(
    event?.eventType || event?.type || event?.action || envelope?.type || ''
  ).toUpperCase();
  const status = String(event?.status || '').toUpperCase();

  return (
    eventType === 'DEVICE_DEACTIVATED' ||
    eventType === 'DEVICE_LOCKED' ||
    eventType === 'DEVICE_REVOKED' ||
    eventType === 'CASHIER_LOCKOUT' ||
    eventType === 'FORCE_LOGOUT' ||
    event?.locked === true ||
    event?.isLocked === true ||
    status === 'DEACTIVATED' ||
    status === 'LOCKED'
  );
}

function isActivationEvent(event: any, envelope?: any): boolean {
  const eventType = String(
    event?.eventType || event?.type || event?.action || envelope?.type || ''
  ).toUpperCase();
  const status = String(event?.status || '').toUpperCase();

  return (
    eventType === 'DEVICE_ACTIVATED' ||
    eventType === 'DEVICE_UNLOCKED' ||
    status === 'ACTIVE'
  );
}

function matchesCurrentDevice(event: RealtimeDeviceEvent, currentDeviceId: string | null): boolean {
  const eventDevId = event?.deviceId || event?.deviceFingerprint;
  if (!eventDevId) {
    // If no deviceId specified on user-targeted notification, treat as targeting current session
    return true;
  }
  if (!currentDeviceId) {
    return false;
  }
  return eventDevId.trim().toLowerCase() === currentDeviceId.trim().toLowerCase();
}

export function stopDeviceLockoutListener(): void {
  activeUnsubscribers.forEach((unsub) => {
    try {
      unsub();
    } catch (_) {}
  });
  activeUnsubscribers = [];
  activeListenerKey = '';
}

export async function startDeviceLockoutListener(): Promise<void> {
  const token = localStorage.getItem('accessToken');
  if (!token || token === 'null' || token === 'undefined') {
    stopDeviceLockoutListener();
    return;
  }

  const userId = localStorage.getItem('userId') || localStorage.getItem('cashierId') || '';
  const storeId = localStorage.getItem('storeId') || '';
  const role = (localStorage.getItem('cashierRole') || '').toUpperCase();

  // Check persisted lock state first; cashiers cannot remain logged in on a locked device
  const lockState = await getDeviceLockState();
  if (lockState.locked && role === 'CASHIER') {
    await handleDeviceLockout(lockState.info || undefined);
    return;
  }

  const resolvedDeviceId = (await resolveCurrentDeviceIdentifier()) || getCurrentDeviceIdentifier();
  const listenerKey = `${userId}::${storeId}::${resolvedDeviceId || 'WEB'}`;

  if (activeListenerKey === listenerKey && activeUnsubscribers.length > 0) {
    return;
  }

  stopDeviceLockoutListener();
  activeListenerKey = listenerKey;

  // Connect WebSocket (now enabled in both Web and Electron Desktop)
  websocketService.connect();

  const handleEvent = async (payload: RealtimeDeviceEvent, envelope: any) => {
    if (!payload && !envelope) return;
    const data: RealtimeDeviceEvent = payload || envelope?.payload || {};

    if (isLockoutEvent(data, envelope)) {
      if (!matchesCurrentDevice(data, resolvedDeviceId)) return;

      // Also check if event specifies a cashierId that doesn't match (when no deviceId matched)
      const currentRole = (localStorage.getItem('cashierRole') || '').toUpperCase();
      if (data.cashierId && userId && data.cashierId !== userId && currentRole !== 'CASHIER') {
        return;
      }

      await handleDeviceLockout({
        deviceId: data.deviceId || data.deviceFingerprint || resolvedDeviceId || undefined,
        reason: data.reason || 'Deactivated by store administrator',
        message:
          data.message ||
          'This terminal has been deactivated by an administrator. Your shift remains open, and cashier access is locked.',
        lockedAt: data.deactivatedAt || data.timestamp || new Date().toISOString(),
        deactivatedByName: data.deactivatedByName,
        keepShiftOpen: data.keepShiftOpen ?? true
      });
    } else if (isActivationEvent(data, envelope)) {
      if (matchesCurrentDevice(data, resolvedDeviceId)) {
        await setDeviceLockState(false, null);
      }
    }
  };

  if (resolvedDeviceId) {
    activeUnsubscribers.push(websocketService.onDeviceEvents(resolvedDeviceId, handleEvent));
  }

  if (storeId && storeId !== 'null' && storeId !== 'undefined') {
    activeUnsubscribers.push(
      websocketService.onStoreDeviceEvents(storeId, (payload, envelope) => {
        // Only act on store-wide broadcast if it specifically targets this device
        const eventDevId = payload?.deviceId || payload?.deviceFingerprint;
        if (resolvedDeviceId && eventDevId && eventDevId.trim().toLowerCase() === resolvedDeviceId.trim().toLowerCase()) {
          handleEvent(payload, envelope);
        }
      })
    );
  }

  if (userId) {
    activeUnsubscribers.push(
      websocketService.onUserNotifications(userId, (notif: any, envelope: any) => {
        if (isLockoutEvent(notif, envelope)) {
          handleEvent(notif, envelope);
        }
      })
    );
  }

  // Verify live device status with backend when online on desktop terminals
  if (isElectron() && resolvedDeviceId && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
    deviceService.checkCurrentDeviceStatus(resolvedDeviceId).then((statusRes) => {
      const currentRole = (localStorage.getItem('cashierRole') || '').toUpperCase();
      if (statusRes?.locked && currentRole === 'CASHIER') {
        handleDeviceLockout(statusRes.info || undefined);
      }
    }).catch(() => {});
  }
}
