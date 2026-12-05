import { ref } from 'vue';
import { isElectron } from './offlineSalesService';
import { api } from './api';
import type {
  ManagedDevice,
  DeviceCashierUsage,
  DeviceOpenShiftInfo,
  DeviceLockInfo,
  DeactivateDeviceResponse,
  DeviceAuditLog
} from '../models/types';

export interface DeviceMetadata {
  deviceId: string;
  deviceType: 'DESKTOP';
  osName: string;
  osVersion: string;
  deviceModel: string;
  deviceManufacturer: string;
  appVersion: string;
  appBuildNumber?: string;
  fcmToken?: string;
  confirmDeviceTransfer: boolean;
}

const DEVICE_LOCKED_KEY = 'deviceLocked';
const DEVICE_LOCK_INFO_KEY = 'deviceLockInfo';

function readInitialLockInfo(): DeviceLockInfo | null {
  try {
    const raw = localStorage.getItem(DEVICE_LOCK_INFO_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const deviceLockStateRef = ref<{ locked: boolean; info: DeviceLockInfo | null }>({
  locked: typeof localStorage !== 'undefined' && localStorage.getItem(DEVICE_LOCKED_KEY) === 'true',
  info: typeof localStorage !== 'undefined' ? readInitialLockInfo() : null
});

export function isDeviceLockedSync(): boolean {
  if (deviceLockStateRef.value.locked) return true;
  try {
    return localStorage.getItem(DEVICE_LOCKED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function getDeviceLockInfoSync(): DeviceLockInfo | null {
  return deviceLockStateRef.value.info || readInitialLockInfo();
}

export async function getDeviceLockState(): Promise<{ locked: boolean; info: DeviceLockInfo | null }> {
  let locked = isDeviceLockedSync();
  let info = getDeviceLockInfoSync();

  if (isElectron()) {
    try {
      const ipcRes = await (window as any).ipcRenderer?.invoke('device:get-lock-state');
      if (ipcRes && typeof ipcRes.locked === 'boolean') {
        if (ipcRes.locked && !locked) {
          locked = true;
          info = ipcRes.info || info;
          localStorage.setItem(DEVICE_LOCKED_KEY, 'true');
          if (info) {
            localStorage.setItem(DEVICE_LOCK_INFO_KEY, JSON.stringify(info));
          }
        }
        deviceLockStateRef.value = { locked, info };
      }
    } catch (err) {
      console.warn('[DeviceService] Failed to read lock state from SQLite:', err);
    }
  }

  return { locked, info };
}

export async function setDeviceLockState(locked: boolean, info?: DeviceLockInfo | null): Promise<void> {
  const normalizedInfo = locked
    ? {
        deviceId: info?.deviceId || getCurrentDeviceIdentifier() || undefined,
        reason: info?.reason || 'Deactivated by store administrator',
        message:
          info?.message ||
          'This device has been deactivated by an administrator. Cashier access is locked until the device is reactivated.',
        lockedAt: info?.lockedAt || new Date().toISOString(),
        deactivatedByName: info?.deactivatedByName,
        keepShiftOpen: info?.keepShiftOpen ?? true
      }
    : null;

  try {
    if (locked) {
      localStorage.setItem(DEVICE_LOCKED_KEY, 'true');
      if (normalizedInfo) {
        localStorage.setItem(DEVICE_LOCK_INFO_KEY, JSON.stringify(normalizedInfo));
      }
    } else {
      localStorage.removeItem(DEVICE_LOCKED_KEY);
      localStorage.removeItem(DEVICE_LOCK_INFO_KEY);
    }
  } catch (err) {
    console.warn('[DeviceService] Failed to update localStorage device lock state:', err);
  }

  deviceLockStateRef.value = { locked, info: normalizedInfo };

  if (isElectron()) {
    try {
      await (window as any).ipcRenderer?.invoke('device:set-lock-state', {
        locked,
        info: normalizedInfo
      });
    } catch (err) {
      console.warn('[DeviceService] Failed to persist device lock state in SQLite:', err);
    }
  }
}

export function isDesktopApp(): boolean {
  return isElectron();
}

export function getOrCreateDeviceId(): string | null {
  // Web browser version strictly does not use or store device ID
  if (!isElectron()) {
    try {
      localStorage.removeItem('deviceId');
    } catch (_) {}
    return null;
  }

  let id = localStorage.getItem('deviceId');
  if (!id) {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      id = crypto.randomUUID();
    } else {
      id = 'dev_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
    }
    localStorage.setItem('deviceId', id);
  }
  return id;
}

export function getCurrentDeviceIdentifier(): string | null {
  if (isElectron()) {
    return localStorage.getItem('deviceFingerprint') || localStorage.getItem('deviceId') || getOrCreateDeviceId();
  }
  return localStorage.getItem('deviceId');
}

export async function resolveCurrentDeviceIdentifier(): Promise<string | null> {
  if (!isElectron()) {
    return null;
  }
  try {
    const fp = await (window as any).ipcRenderer?.invoke('get-fingerprint');
    if (fp && typeof fp === 'string' && fp.trim() !== '' && fp !== 'UNKNOWN-DEVICE') {
      localStorage.setItem('deviceFingerprint', fp.trim());
      return fp.trim();
    }
  } catch {
    // Fallback to stored deviceId
  }
  return getOrCreateDeviceId();
}

/**
 * Returns desktop device metadata for Electron POS terminals.
 * For Web browser version, returns null because WEB is exempted from device enforcing.
 */
export function getDesktopDeviceMetadata(
  confirmTransfer: boolean = false,
  hardwareFingerprint?: string | null
): DeviceMetadata | null {
  if (!isElectron()) {
    return null;
  }

  const deviceId =
    hardwareFingerprint && hardwareFingerprint.trim() !== ''
      ? hardwareFingerprint.trim()
      : getOrCreateDeviceId() || 'DESKTOP-POS';

  if (hardwareFingerprint && hardwareFingerprint.trim() !== '') {
    try {
      localStorage.setItem('deviceFingerprint', hardwareFingerprint.trim());
    } catch (_) {}
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  let osName = 'Windows';
  let deviceManufacturer = 'PC';

  if (ua.includes('Win')) {
    osName = 'Windows';
    deviceManufacturer = 'PC';
  } else if (ua.includes('Mac')) {
    osName = 'macOS';
    deviceManufacturer = 'Apple';
  } else if (ua.includes('Linux')) {
    osName = 'Linux';
    deviceManufacturer = 'PC';
  } else {
    osName = 'Desktop';
    deviceManufacturer = 'Desktop PC';
  }

  const deviceModel = `Jenga POS Desktop (${osName})`;
  const appVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.8.0';

  return {
    deviceId,
    deviceType: 'DESKTOP',
    osName,
    osVersion: (navigator as any)?.userAgentData?.platform || navigator.platform || '1.0',
    deviceModel,
    deviceManufacturer,
    appVersion,
    appBuildNumber: '1',
    confirmDeviceTransfer: confirmTransfer
  };
}

// Backwards-compatible alias for existing imports
export const getClientDeviceMetadata = getDesktopDeviceMetadata;

export function clearAuthStorage(): void {
  const deviceId = isElectron() ? localStorage.getItem('deviceId') : null;
  const deviceFingerprint = isElectron() ? localStorage.getItem('deviceFingerprint') : null;
  const lastPhone = localStorage.getItem('lastPhone');
  const deviceLocked = localStorage.getItem(DEVICE_LOCKED_KEY);
  const deviceLockInfo = localStorage.getItem(DEVICE_LOCK_INFO_KEY);

  localStorage.clear();
  sessionStorage.clear();

  if (isElectron() && deviceId) {
    localStorage.setItem('deviceId', deviceId);
  }
  if (isElectron() && deviceFingerprint) {
    localStorage.setItem('deviceFingerprint', deviceFingerprint);
  }
  if (lastPhone) {
    localStorage.setItem('lastPhone', lastPhone);
  }
  if (deviceLocked === 'true') {
    localStorage.setItem(DEVICE_LOCKED_KEY, 'true');
  }
  if (deviceLockInfo) {
    localStorage.setItem(DEVICE_LOCK_INFO_KEY, deviceLockInfo);
  }
}

export async function deregisterCurrentDevice(): Promise<void> {
  // Web version does not register personal devices
  if (!isElectron()) {
    return;
  }
  try {
    await api.post('/api/devices/current/deregister', {}, { suppressToast: true });
  } catch (err) {
    console.warn('Failed to deregister current device:', err);
  }
}

// ============================================================================
// Device Normalization & Store-Wide Device Management API
// ============================================================================

function normalizeOpenShift(raw: any): DeviceOpenShiftInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const status = String(raw.status || 'OPEN').toUpperCase();
  if (status !== 'OPEN') return null;
  return {
    shiftId: raw.shiftId || raw.id || '',
    id: raw.id || raw.shiftId || '',
    cashierId: raw.cashierId || raw.userId || '',
    cashierName: raw.cashierName || raw.fullName || 'Cashier',
    branchId: raw.branchId || raw.storeBranchId || undefined,
    branchName: raw.branchName || undefined,
    openedAt: raw.openedAt || '',
    openingCash: Number(raw.openingCash ?? 0),
    expectedCash: raw.expectedCash != null ? Number(raw.expectedCash) : undefined,
    totalSales: raw.totalSales != null ? Number(raw.totalSales) : undefined,
    status
  };
}

export function normalizeDeviceCashierUsage(raw: any): DeviceCashierUsage {
  const openShift = normalizeOpenShift(raw.openShift || (raw.openShiftId ? {
    id: raw.openShiftId,
    shiftId: raw.openShiftId,
    cashierId: raw.userId || raw.cashierId,
    cashierName: raw.fullName || raw.cashierName,
    branchId: raw.branchId,
    branchName: raw.branchName,
    openedAt: raw.openShiftOpenedAt,
    openingCash: raw.openShiftOpeningCash ?? 0,
    expectedCash: raw.openShiftExpectedCash,
    totalSales: raw.openShiftTotalSales,
    status: 'OPEN'
  } : null));

  return {
    userId: raw.userId || raw.cashierId || raw.id || '',
    cashierId: raw.cashierId || raw.userId || raw.id || '',
    fullName: raw.fullName || raw.cashierName || raw.name || 'Unknown Cashier',
    cashierName: raw.cashierName || raw.fullName || raw.name || 'Unknown Cashier',
    phone: raw.phone || raw.phoneNumber || undefined,
    role: raw.role || 'CASHIER',
    branchId: raw.branchId || raw.storeBranchId || undefined,
    branchName: raw.branchName || undefined,
    lastLoginAt: raw.lastLoginAt || raw.lastUsedAt || raw.loginAt || undefined,
    lastActiveAt: raw.lastActiveAt || raw.lastLoginAt || undefined,
    loginCount: raw.loginCount != null ? Number(raw.loginCount) : undefined,
    totalSalesCount: raw.totalSalesCount != null ? Number(raw.totalSalesCount) : undefined,
    isCurrentlyLoggedIn: Boolean(raw.isCurrentlyLoggedIn ?? raw.currentlyLoggedIn ?? raw.activeSession),
    hasOpenShift: Boolean(raw.hasOpenShift || openShift),
    openShift
  };
}

export function normalizeManagedDevice(raw: any): ManagedDevice {
  const rawStatus = String(raw.status || (raw.isLocked || raw.locked ? 'LOCKED' : raw.deactivatedAt ? 'DEACTIVATED' : 'ACTIVE')).toUpperCase();
  const isLocked = Boolean(
    raw.isLocked ?? raw.locked ?? (rawStatus === 'DEACTIVATED' || rawStatus === 'LOCKED' || rawStatus === 'INACTIVE')
  );
  const isActive = raw.isActive !== undefined ? Boolean(raw.isActive) : !isLocked && rawStatus === 'ACTIVE';

  const openShiftsRaw = Array.isArray(raw.openShifts) ? raw.openShifts : [];
  const normalizedOpenShifts = openShiftsRaw
    .map(normalizeOpenShift)
    .filter((s: DeviceOpenShiftInfo | null): s is DeviceOpenShiftInfo => s !== null);

  const primaryOpenShift = normalizeOpenShift(raw.openShift) || normalizedOpenShifts[0] || null;
  const cashiersRaw = Array.isArray(raw.cashiers)
    ? raw.cashiers
    : Array.isArray(raw.usedByCashiers)
      ? raw.usedByCashiers
      : Array.isArray(raw.sessions)
        ? raw.sessions
        : undefined;

  const normalizedCashiers: DeviceCashierUsage[] | undefined = cashiersRaw
    ? cashiersRaw.map(normalizeDeviceCashierUsage)
    : undefined;
  const cashierHasOpenShift = Boolean(normalizedCashiers?.some((c: DeviceCashierUsage) => c.hasOpenShift));

  return {
    id: raw.id || raw.deviceId || raw.deviceFingerprint || '',
    deviceId: raw.deviceId || raw.deviceFingerprint || raw.fingerprint || raw.id || '',
    deviceFingerprint: raw.deviceFingerprint || raw.fingerprint || raw.deviceId || undefined,
    storeId: raw.storeId || '',
    storeName: raw.storeName || undefined,
    branchId: raw.branchId || raw.storeBranchId || null,
    branchName: raw.branchName || raw.storeBranchName || null,
    deviceName: raw.deviceName || raw.deviceModel || raw.name || 'POS Terminal',
    deviceType: String(raw.deviceType || 'DESKTOP').toUpperCase(),
    osName: raw.osName || undefined,
    osVersion: raw.osVersion || undefined,
    deviceModel: raw.deviceModel || raw.deviceName || undefined,
    deviceManufacturer: raw.deviceManufacturer || undefined,
    appVersion: raw.appVersion || undefined,
    status: isLocked ? (rawStatus === 'ACTIVE' ? 'DEACTIVATED' : rawStatus) : rawStatus,
    isActive,
    isLocked,
    isOnline: raw.isOnline !== undefined ? Boolean(raw.isOnline) : undefined,
    deactivatedAt: raw.deactivatedAt || null,
    deactivatedById: raw.deactivatedById || null,
    deactivatedByName: raw.deactivatedByName || null,
    deactivationReason: raw.deactivationReason || raw.reason || null,
    lastActiveAt: raw.lastActiveAt || raw.updatedAt || null,
    registeredAt: raw.registeredAt || raw.createdAt || null,
    createdAt: raw.createdAt || null,
    currentUserId: raw.currentUserId || raw.currentCashierId || null,
    currentUserName: raw.currentUserName || raw.currentCashierName || null,
    hasOpenShift: Boolean(raw.hasOpenShift || primaryOpenShift || normalizedOpenShifts.length > 0 || cashierHasOpenShift),
    openShift: primaryOpenShift,
    openShifts: normalizedOpenShifts,
    cashiers: normalizedCashiers
  };
}

function normalizeDeviceAuditLog(raw: any): DeviceAuditLog {
  return {
    id: Number(raw?.id ?? 0),
    deviceId: String(raw?.deviceId || raw?.entityId || ''),
    rawDeviceId: raw?.rawDeviceId || null,
    deviceName: raw?.deviceName || 'POS Terminal',
    branchId: raw?.branchId || null,
    branchName: raw?.branchName || null,
    action: String(raw?.action || ''),
    reason: raw?.reason || raw?.newValue?.reason || null,
    openShiftKeptOpen: Boolean(raw?.openShiftKeptOpen),
    oldValue: raw?.oldValue || null,
    newValue: raw?.newValue || null,
    performedById: raw?.performedById || raw?.createdById || null,
    performedByName: raw?.performedByName || raw?.createdByName || 'System',
    performedByPhone: raw?.performedByPhone || raw?.createdByPhone || null,
    createdAt: raw?.createdAt || new Date().toISOString()
  };
}

export const deviceService = {
  /**
   * Fetch all connected/registered devices for the current store across ALL branches.
   */
  async getStoreDevices(storeId?: string): Promise<ManagedDevice[]> {
    const resolvedStoreId = storeId || localStorage.getItem('storeId') || '';
    const query = resolvedStoreId ? `?storeId=${encodeURIComponent(resolvedStoreId)}` : '';
    const response = await api.get<any>(`/api/devices${query}`);
    const list: any[] = Array.isArray(response) ? response : response?.content || response?.devices || [];
    return list.map(normalizeManagedDevice);
  },

  /**
   * Fetch full details for a single device (including cashiers & open shifts).
   */
  async getDeviceDetails(deviceId: string): Promise<ManagedDevice> {
    const response = await api.get<any>(`/api/devices/${encodeURIComponent(deviceId)}`);
    return normalizeManagedDevice(response);
  },

  /**
   * Fetch cashiers who have used / logged into a specific device.
   */
  async getDeviceCashiers(deviceId: string): Promise<DeviceCashierUsage[]> {
    const response = await api.get<any>(`/api/devices/${encodeURIComponent(deviceId)}/cashiers`);
    const list: any[] = Array.isArray(response) ? response : response?.content || response?.cashiers || [];
    return list.map(normalizeDeviceCashierUsage);
  },

  /**
   * Fetch store-wide device management audit logs across all branches.
   */
  async getStoreDeviceAuditLogs(limit = 50, storeId?: string): Promise<DeviceAuditLog[]> {
    const resolvedStoreId = storeId || localStorage.getItem('storeId') || '';
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    if (resolvedStoreId) params.set('storeId', resolvedStoreId);
    const response = await api.get<any>(`/api/devices/audit-logs?${params.toString()}`, { suppressToast: true });
    const list: any[] = Array.isArray(response) ? response : response?.content || [];
    return list.map(normalizeDeviceAuditLog);
  },

  /**
   * Fetch audit logs for a specific device.
   */
  async getDeviceAuditLogs(deviceId: string, limit = 50): Promise<DeviceAuditLog[]> {
    const response = await api.get<any>(
      `/api/devices/${encodeURIComponent(deviceId)}/audit-logs?limit=${encodeURIComponent(String(limit))}`,
      { suppressToast: true }
    );
    const list: any[] = Array.isArray(response) ? response : response?.content || [];
    return list.map(normalizeDeviceAuditLog);
  },

  /**
   * Deactivate (lock) a device. Keeps any open cashier shift open and triggers a
   * WebSocket lockout notification to force-logout the active cashier.
   */
  async deactivateDevice(
    deviceId: string,
    options?: {
      reason?: string;
      keepShiftOpen?: boolean;
      notifyViaWebsocket?: boolean;
    }
  ): Promise<DeactivateDeviceResponse> {
    const payload = {
      reason: options?.reason?.trim() || 'Deactivated by store administrator',
      keepShiftOpen: options?.keepShiftOpen ?? true,
      notifyViaWebsocket: options?.notifyViaWebsocket ?? true,
      forceLogoutCashier: true
    };
    const res = await api.post<any>(`/api/devices/${encodeURIComponent(deviceId)}/deactivate`, payload);
    if (res && typeof res === 'object') {
      const normalizedDevice = res.device ? normalizeManagedDevice(res.device) : res.id ? normalizeManagedDevice(res) : undefined;
      return {
        ...res,
        device: normalizedDevice
      };
    }
    return { shiftKeptOpen: true, websocketNotified: true };
  },

  /**
   * Reactivate (unlock) a deactivated device so cashiers can sign in again.
   */
  async reactivateDevice(deviceId: string): Promise<ManagedDevice> {
    const res = await api.post<any>(`/api/devices/${encodeURIComponent(deviceId)}/activate`, {}, { suppressToast: true });
    return normalizeManagedDevice(res?.device || res);
  },

  /**
   * Verify the current terminal's lock/activation status with the backend.
   */
  async checkCurrentDeviceStatus(deviceId?: string): Promise<{ locked: boolean; status: string; info: DeviceLockInfo | null } | null> {
    const targetDeviceId = deviceId || getCurrentDeviceIdentifier();
    if (!targetDeviceId) return null;

    try {
      const res = await api.get<any>(
        `/api/devices/current/status?deviceId=${encodeURIComponent(targetDeviceId)}`,
        { suppressToast: true }
      );
      if (!res || typeof res !== 'object') return null;

      const status = String(res.status || 'ACTIVE').toUpperCase();
      const locked = Boolean(
        res.locked ?? res.isLocked ?? (status === 'DEACTIVATED' || status === 'LOCKED' || status === 'INACTIVE')
      );

      const info: DeviceLockInfo | null = locked
        ? {
            deviceId: targetDeviceId,
            reason: res.deactivationReason || res.reason || 'Device deactivated by administrator',
            message: res.message || 'This device has been deactivated and locked for cashier access.',
            lockedAt: res.deactivatedAt || res.lockedAt || new Date().toISOString(),
            deactivatedByName: res.deactivatedByName,
            keepShiftOpen: true
          }
        : null;

      await setDeviceLockState(locked, info);
      return { locked, status, info };
    } catch (err: any) {
      if (
        err?.status === 403 ||
        err?.status === 423 ||
        err?.data?.error === 'DEVICE_LOCKED' ||
        err?.data?.error === 'DEVICE_DEACTIVATED'
      ) {
        const info: DeviceLockInfo = {
          deviceId: targetDeviceId,
          reason: err?.data?.reason || err?.data?.deactivationReason || 'Device deactivated',
          message: err?.data?.message || err?.message || 'This device is locked.',
          lockedAt: err?.data?.deactivatedAt || new Date().toISOString(),
          deactivatedByName: err?.data?.deactivatedByName,
          keepShiftOpen: true
        };
        await setDeviceLockState(true, info);
        return { locked: true, status: 'DEACTIVATED', info };
      }
      return null;
    }
  }
};
