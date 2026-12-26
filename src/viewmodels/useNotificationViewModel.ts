import { ref, computed, watch } from 'vue';
import { notificationService } from '../services/notificationService';
import type { NotificationInboxItem } from '../models/types';
import { showToast } from '../services/toastService';
import { websocketService, type RealtimeEnvelope, type RealtimeNotificationEvent } from '../services/websocketService';
import { isElectron } from '../services/offlineSalesService';
import { desktopNotificationService } from '../services/desktopNotificationService';

// Global shared state for real-time notification synchronization across views
const unreadCount = ref<number>(0);
const notifications = ref<NotificationInboxItem[]>([]);
const isLoading = ref<boolean>(false);
const isActionLoading = ref<boolean>(false);
const unreadOnlyFilter = ref<boolean>(false);
const currentPage = ref<number>(0);
const totalPages = ref<number>(0);
const totalElements = ref<number>(0);

let pollTimer: any = null;
let pollIntervalMs = 60000;
let isSyncActive = false;
let hasInitializedNotifiedCache = false;
const notifiedRecipientIds = new Set<string>();

function getActiveScope(): { storeId?: string; branchId?: string } {
  if (typeof localStorage === 'undefined') return {};
  const rawStoreId = localStorage.getItem('storeId');
  const rawBranchId = localStorage.getItem('branchId');
  const storeId = rawStoreId && rawStoreId !== 'null' && rawStoreId !== 'undefined' && rawStoreId.trim() !== ''
    ? rawStoreId.trim()
    : undefined;
  const branchId = rawBranchId && rawBranchId !== 'null' && rawBranchId !== 'undefined' && rawBranchId.trim() !== ''
    ? rawBranchId.trim()
    : undefined;
  return { storeId, branchId };
}

function matchesActiveBranchScope(
  itemBranchId?: string | null,
  itemStoreId?: string | null,
  scope = getActiveScope()
): boolean {
  if (scope.storeId && itemStoreId && itemStoreId !== scope.storeId) {
    return false;
  }
  if (scope.branchId) {
    // Strictly show only notifications belonging to the currently active branch
    return Boolean(itemBranchId && itemBranchId === scope.branchId);
  }
  return true;
}

// Keep external OS and browser badges in sync whenever unread count changes
watch(unreadCount, (count) => {
  desktopNotificationService.updateBadge(count);
}, { immediate: true });

export function useNotificationViewModel() {
  const badgeText = computed<string>(() => {
    if (!unreadCount.value || unreadCount.value <= 0) return '';
    if (unreadCount.value > 99) return '99+';
    return String(unreadCount.value);
  });

  const hasUnread = computed<boolean>(() => unreadCount.value > 0);

  const resetNotificationState = () => {
    unreadCount.value = 0;
    notifications.value = [];
    currentPage.value = 0;
    totalPages.value = 0;
    totalElements.value = 0;
    hasInitializedNotifiedCache = false;
    notifiedRecipientIds.clear();
  };

  const fetchUnreadCount = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const scopeAtStart = getActiveScope();
    try {
      const prevCount = unreadCount.value;
      const res = await notificationService.getUnreadCount(scopeAtStart);

      // Discard stale response if user switched branch/store while request was in flight
      const scopeNow = getActiveScope();
      if (scopeAtStart.branchId !== scopeNow.branchId || scopeAtStart.storeId !== scopeNow.storeId) {
        return;
      }

      if (res && typeof res.unreadCount === 'number') {
        const newCount = res.unreadCount;
        unreadCount.value = newCount;

        // In Electron desktop: check for new unread notifications and trigger native OS notification
        if (isElectron()) {
          if (!hasInitializedNotifiedCache) {
            hasInitializedNotifiedCache = true;
            // Prime cache with already-existing unread IDs for the current branch so we don't spam on startup/switch
            try {
              const initialInbox = await notificationService.getInbox({
                ...scopeAtStart,
                unreadOnly: true,
                page: 0,
                size: 20
              });
              if (initialInbox && initialInbox.content) {
                initialInbox.content.forEach((n) => notifiedRecipientIds.add(n.recipientId));
              }
            } catch {
              // Ignore initial priming error
            }
          } else if (newCount > prevCount) {
            // New unread notification detected in Electron for the active branch!
            try {
              const latestInbox = await notificationService.getInbox({
                ...scopeAtStart,
                unreadOnly: true,
                page: 0,
                size: 5
              });
              const scopeAfter = getActiveScope();
              if (scopeAtStart.branchId !== scopeAfter.branchId || scopeAtStart.storeId !== scopeAfter.storeId) {
                return;
              }
              if (latestInbox && latestInbox.content) {
                for (const item of latestInbox.content) {
                  if (!matchesActiveBranchScope(item.branchId, item.storeId, scopeAfter)) {
                    continue;
                  }
                  if (!notifiedRecipientIds.has(item.recipientId)) {
                    notifiedRecipientIds.add(item.recipientId);
                    desktopNotificationService.showNotification({
                      title: item.title,
                      message: item.message,
                      actionUrl: item.actionUrl,
                      priority: item.priority
                    });
                    const itemType = String(item.type || '').toUpperCase();
                    if (itemType === 'REVERSAL_TRANSACTION' || itemType === 'CASH_MOVEMENT') {
                      window.dispatchEvent(new CustomEvent('cashier-approvals-updated'));
                    } else if (itemType === 'STOCK_MOVEMENT') {
                      window.dispatchEvent(new CustomEvent('goods-received-updated'));
                    }
                  }
                }
              }
            } catch {
              // Ignore fetch error
            }
          }
        }
      }
    } catch (err) {
      console.warn('Failed to fetch unread notification count:', err);
    }
  };

  const normalizeNotification = (raw: any): NotificationInboxItem => {
    const isRead = raw.isRead !== undefined 
      ? Boolean(raw.isRead) 
      : (raw.read !== undefined ? Boolean(raw.read) : Boolean(raw.readAt));
    return {
      ...raw,
      isRead,
      read: isRead
    };
  };

  const fetchNotifications = async (reset = false) => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    if (reset) {
      currentPage.value = 0;
    }

    const scopeAtStart = getActiveScope();
    isLoading.value = true;
    try {
      const pageRes = await notificationService.getInbox({
        ...scopeAtStart,
        unreadOnly: unreadOnlyFilter.value,
        page: currentPage.value,
        size: 20
      });

      // Discard stale response if branch/store changed mid-flight
      const scopeNow = getActiveScope();
      if (scopeAtStart.branchId !== scopeNow.branchId || scopeAtStart.storeId !== scopeNow.storeId) {
        return;
      }

      if (pageRes) {
        const rawContent = pageRes.content || [];
        const normalized = rawContent
          .map(normalizeNotification)
          .filter((item) => matchesActiveBranchScope(item.branchId, item.storeId, scopeNow));
        if (reset || currentPage.value === 0) {
          notifications.value = normalized;
        } else {
          notifications.value = [...notifications.value, ...normalized];
        }
        totalPages.value = pageRes.totalPages || 0;
        totalElements.value = pageRes.totalElements || 0;
      }
      // Also refresh unread count
      await fetchUnreadCount();
    } catch (err: any) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      isLoading.value = false;
    }
  };

  const markAsRead = async (recipientId: string) => {
    try {
      const updated = await notificationService.markAsRead(recipientId);
      if (updated) {
        const item = notifications.value.find((n) => n.recipientId === recipientId);
        if (item) {
          item.isRead = true;
          item.read = true;
          item.readAt = updated.readAt || new Date().toISOString();
          if (unreadCount.value > 0) {
            unreadCount.value--;
          }
        }
      }
    } catch (err: any) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount.value === 0 && !notifications.value.some((n) => !n.isRead)) {
      return;
    }

    const scope = getActiveScope();
    isActionLoading.value = true;
    try {
      const res = await notificationService.markAllAsRead(scope);
      notifications.value.forEach((n) => {
        n.isRead = true;
        n.read = true;
        n.readAt = new Date().toISOString();
      });
      unreadCount.value = 0;
      showToast(res.message || 'All notifications marked as read', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to mark all as read', 'error');
    } finally {
      isActionLoading.value = false;
    }
  };

  const archiveNotification = async (recipientId: string) => {
    isActionLoading.value = true;
    try {
      await notificationService.archiveNotification(recipientId);
      const target = notifications.value.find((n) => n.recipientId === recipientId);
      if (target && !target.isRead && unreadCount.value > 0) {
        unreadCount.value--;
      }
      notifications.value = notifications.value.filter((n) => n.recipientId !== recipientId);
      showToast('Notification removed', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to remove notification', 'error');
    } finally {
      isActionLoading.value = false;
    }
  };

  let wsUnsubscribe: (() => void) | null = null;
  let wsReconnectStopWatch: (() => void) | null = null;

  const setupWebSocket = () => {
    if (isElectron()) return; // Notifications via WebSocket do not apply to Electron desktop
    if (wsUnsubscribe) return;
    const userId = localStorage.getItem('userId');
    const { storeId } = getActiveScope();
    if (!userId && !storeId) return;

    // Ensure WebSocket client is connected
    websocketService.connect();

    const handleIncoming = (event: RealtimeNotificationEvent, envelope?: RealtimeEnvelope<RealtimeNotificationEvent>) => {
      const eventBranchId = event.branchId ?? envelope?.branchId ?? null;
      const eventStoreId = event.storeId ?? envelope?.storeId ?? null;

      // Enforce strict branch isolation: ignore notifications meant for any other branch or store
      if (!matchesActiveBranchScope(eventBranchId, eventStoreId)) {
        return;
      }

      // Deduplicate by recipientId or notificationId
      const exists = notifications.value.some(
        (n) => (event.recipientId && n.recipientId === event.recipientId) ||
               (event.notificationId && n.notificationId === event.notificationId)
      );
      if (exists) return;

      unreadCount.value++;
      const newNotif: NotificationInboxItem = {
        recipientId: event.recipientId,
        notificationId: event.notificationId,
        storeId: eventStoreId || undefined,
        branchId: eventBranchId || undefined,
        branchName: event.branchName || undefined,
        title: event.title,
        message: event.message,
        type: (event.type as any) || 'GENERAL',
        priority: (event.priority as any) || 'MEDIUM',
        actionUrl: event.actionUrl,
        isRead: false,
        read: false,
        createdAt: event.createdAt || new Date().toISOString()
      };
      notifications.value = [newNotif, ...notifications.value];
      totalElements.value++;
      showToast(`${event.title}: ${event.message}`, 'info');

      // Trigger external Desktop / Web OS notification outside the app
      desktopNotificationService.showNotification({
        title: event.title,
        message: event.message,
        actionUrl: event.actionUrl,
        priority: event.priority
      });

      const evtType = String(event.type || '').toUpperCase();
      if (evtType === 'REVERSAL_TRANSACTION' || evtType === 'CASH_MOVEMENT') {
        window.dispatchEvent(new CustomEvent('cashier-approvals-updated'));
      } else if (evtType === 'STOCK_MOVEMENT') {
        window.dispatchEvent(new CustomEvent('goods-received-updated'));
      } else if (evtType === 'STOCK_TRANSFER') {
        window.dispatchEvent(new CustomEvent('stock-transfers-updated'));
      }
    };

    // Subscribe strictly to the logged-in user's personal notification queue (never store-wide broadcast which leaks across branches)
    const unsubUser = userId ? websocketService.onUserNotifications(userId, handleIncoming) : () => {};

    wsUnsubscribe = () => {
      unsubUser();
    };

    // Reconcile unread count once when recovering from a connection interruption
    if (!wsReconnectStopWatch) {
      wsReconnectStopWatch = watch(
        () => websocketService.isConnected.value,
        (connected, prev) => {
          if (connected && prev === false) {
            fetchUnreadCount();
          }
        }
      );
    }
  };

  /**
   * Initializes notification synchronization.
   * - In the web browser: loads baseline unread count ONCE, then relies 100% on real-time WebSocket push.
   *   No periodic HTTP polling interval is run.
   * - In Electron desktop: runs a relaxed fallback polling interval since WebSockets are disabled.
   */
  const startPolling = (intervalMs = 60000) => {
    pollIntervalMs = intervalMs;
    // 1. Clean up any existing state first
    stopPolling();
    isSyncActive = true;

    // 2. Baseline fetch: load current unread count once on initialization
    fetchUnreadCount();

    // 3. In the browser, listen via real-time WebSocket with ZERO periodic polling
    if (!isElectron()) {
      setupWebSocket();
    } else {
      // Electron desktop fallback: poll at a responsive interval (default: 30s)
      pollTimer = setInterval(() => {
        fetchUnreadCount();
      }, Math.min(Math.max(intervalMs, 15000), 60000));
    }
  };

  const stopPolling = () => {
    isSyncActive = false;
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (wsUnsubscribe) {
      wsUnsubscribe();
      wsUnsubscribe = null;
    }
    if (wsReconnectStopWatch) {
      wsReconnectStopWatch();
      wsReconnectStopWatch = null;
    }
  };

  const refreshForBranchChange = () => {
    resetNotificationState();
    if (isSyncActive) {
      startPolling(pollIntervalMs);
    } else if (localStorage.getItem('accessToken')) {
      fetchUnreadCount();
    }
  };

  // Register global context listeners once
  if (typeof window !== 'undefined' && !(window as any).__jengaNotifScopeListenerBound) {
    (window as any).__jengaNotifScopeListenerBound = true;
    window.addEventListener('branch-context-changed', () => {
      refreshForBranchChange();
    });
    window.addEventListener('auth-context-cleared', () => {
      stopPolling();
      resetNotificationState();
    });
  }

  const formatRelativeTime = (dateStr?: string | null): string => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHours = Math.floor(diffMin / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffSec < 45) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  return {
    unreadCount,
    badgeText,
    hasUnread,
    notifications,
    isLoading,
    isActionLoading,
    unreadOnlyFilter,
    currentPage,
    totalPages,
    totalElements,
    fetchUnreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    startPolling,
    stopPolling,
    resetNotificationState,
    refreshForBranchChange,
    formatRelativeTime
  };
}
