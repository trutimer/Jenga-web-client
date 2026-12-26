import { ref, type Ref } from 'vue';
import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';
import { BASE_URL } from './api';
import { isJwtExpired } from './authSession';

export interface RealtimeDeviceEvent {
  eventType?: 'DEVICE_DEACTIVATED' | 'DEVICE_LOCKED' | 'DEVICE_ACTIVATED' | 'DEVICE_UNLOCKED' | 'FORCE_LOGOUT' | string;
  type?: string;
  action?: string;
  deviceId?: string;
  deviceFingerprint?: string;
  storeId?: string;
  branchId?: string;
  cashierId?: string;
  userId?: string;
  status?: string;
  locked?: boolean;
  isLocked?: boolean;
  keepShiftOpen?: boolean;
  reason?: string;
  message?: string;
  deactivatedByName?: string;
  deactivatedAt?: string;
  timestamp?: string;
}

export type WebSocketConnectionState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'RECONNECTING';

export interface RealtimeEnvelope<T = any> {
  type: string;
  eventType?: string;
  storeId?: string;
  branchId?: string;
  payload: T;
  timestamp: string;
  traceId?: string;
}

export interface RealtimeSaleEvent {
  branchId: string;
  saleId?: string;
  receiptNumber?: string;
  totalAmount?: number;
  paymentMethod?: string;
  cashierName?: string;
  timestamp?: string;
}

export interface RealtimeShiftEvent {
  branchId: string;
  shiftId?: string;
  cashierId?: string;
  cashierName?: string;
  openingCash?: number;
  closingCash?: number;
  discrepancy?: number;
  eventType: 'SHIFT_OPENED' | 'SHIFT_CLOSED';
  timestamp?: string;
}

export interface RealtimeCashMovementEvent {
  branchId: string;
  movementId?: string;
  type: string;
  amount: number;
  reason?: string;
  cashierName?: string;
  timestamp?: string;
}

export interface RealtimeNotificationEvent {
  notificationId: string;
  recipientId: string;
  storeId?: string;
  branchId?: string;
  branchName?: string;
  title: string;
  message: string;
  type: string;
  priority: string;
  actionUrl?: string;
  createdAt: string;
}

export interface RealtimeHealthEvent {
  status: string;
  timestamp: string;
  activeConnections?: number;
}

export interface RealtimeDashboardKpiEvent {
  branchId: string;
  totalSales: number;
  transactionsCount: number;
  netCashflow: number;
  timestamp: string;
}

export type MessageCallback<T = any> = (payload: T, envelope: RealtimeEnvelope<T>) => void;

class WebSocketService {
  private client: Client | null = null;
  private shouldBeConnected: boolean = false;

  public readonly isConnected: Ref<boolean> = ref(false);
  public readonly connectionState: Ref<WebSocketConnectionState> = ref('DISCONNECTED');
  public readonly lastMessageTimestamp: Ref<string | null> = ref(null);

  // Map of destination -> Set of callbacks
  private topicListeners = new Map<string, Set<MessageCallback>>();
  // Map of destination -> active STOMP subscription
  private stompSubscriptions = new Map<string, StompSubscription>();

  /**
   * Builds the native WebSocket URL (ws:// or wss://) with query param token
   */
  private getWebSocketUrl(token?: string): string {
    let url = BASE_URL.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
    if (!url.endsWith('/ws')) {
      url = `${url.replace(/\/+$/, '')}/ws`;
    }
    if (token && token !== 'null' && token !== 'undefined' && token.trim() !== '') {
      const cleanToken = token.startsWith('Bearer ') || token.startsWith('bearer ')
        ? token.substring(7).trim()
        : token.trim();
      const sep = url.includes('?') ? '&' : '?';
      url = `${url}${sep}token=${encodeURIComponent(cleanToken)}`;
    }
    return url;
  }

  /**
   * Initializes and starts the STOMP connection via native browser WebSocket
   */
  public connect(): void {
    const token = localStorage.getItem('accessToken');
    if (!token || token === 'null' || token === 'undefined' || token.trim() === '' || isJwtExpired(token)) {
      return; // No token available or token expired; do not attempt connection
    }

    const cleanToken = token.startsWith('Bearer ') || token.startsWith('bearer ')
      ? token.substring(7).trim()
      : token.trim();

    this.shouldBeConnected = true;

    if (this.client && this.client.active) {
      return; // Already connected or connecting
    }

    this.connectionState.value = 'CONNECTING';

    const wsUrl = this.getWebSocketUrl(cleanToken);

    this.client = new Client({
      brokerURL: wsUrl,
      connectHeaders: {
        Authorization: `Bearer ${cleanToken}`,
        token: cleanToken,
        passcode: cleanToken
      },
      heartbeatIncoming: 25000,
      heartbeatOutgoing: 25000,
      reconnectDelay: 5000,
      beforeConnect: () => {
        const freshToken = localStorage.getItem('accessToken');
        if (!freshToken || freshToken === 'null' || freshToken === 'undefined' || freshToken.trim() === '' || isJwtExpired(freshToken)) {
          console.warn('[WebSocket] Aborting connection: No valid or unexpired access token found in storage.');
          this.disconnect();
          return Promise.reject(new Error('No valid access token'));
        }

        const cleanFreshToken = freshToken.startsWith('Bearer ') || freshToken.startsWith('bearer ')
          ? freshToken.substring(7).trim()
          : freshToken.trim();

        if (this.client) {
          this.client.brokerURL = this.getWebSocketUrl(cleanFreshToken);
          this.client.connectHeaders = {
            Authorization: `Bearer ${cleanFreshToken}`,
            token: cleanFreshToken,
            passcode: cleanFreshToken
          };
        }
      },
      onConnect: () => {
        this.isConnected.value = true;
        this.connectionState.value = 'CONNECTED';
        console.log('[WebSocket] Connected securely to STOMP broker via native WebSocket.');

        // Re-subscribe to all registered topics
        this.resubscribeAll();
      },
      onDisconnect: () => {
        this.isConnected.value = false;
        this.connectionState.value = this.shouldBeConnected ? 'RECONNECTING' : 'DISCONNECTED';
        this.stompSubscriptions.clear();
        console.log('[WebSocket] Disconnected from STOMP broker.');
      },
      onStompError: (frame) => {
        const errorMsg = frame.headers['message'] || '';
        console.error('[WebSocket] STOMP error frame:', errorMsg, frame.body);

        // If server rejected credentials or access is denied, disconnect immediately to prevent connection storm
        const lower = errorMsg.toLowerCase();
        if (lower.includes('auth') || lower.includes('token') || lower.includes('access denied')) {
          console.warn('[WebSocket] Authentication rejected by broker. Terminating connection.');
          this.disconnect();
        }
      },
      onWebSocketError: (event) => {
        console.error('[WebSocket] Native WebSocket transport error occurred:', event);
      },
      onWebSocketClose: (closeEvent) => {
        this.isConnected.value = false;
        if (this.shouldBeConnected) {
          this.connectionState.value = 'RECONNECTING';
        } else {
          this.connectionState.value = 'DISCONNECTED';
        }
        this.stompSubscriptions.clear();
        console.warn(`[WebSocket] Closed (Code: ${closeEvent?.code ?? 'unknown'}, Reason: "${closeEvent?.reason || 'none'}"). State: ${this.connectionState.value}`);
        if (closeEvent?.code === 1006) {
          console.warn('[WebSocket] Code 1006 indicates handshake rejection or abnormal connection drop. If running behind Nginx, verify that "proxy_set_header Upgrade $http_upgrade" and "proxy_set_header Connection "upgrade"" are configured.');
        }
      },
      debug: (str) => {
        if (import.meta.env.DEV || str.toLowerCase().includes('error') || str.toLowerCase().includes('fail') || str.toLowerCase().includes('closed')) {
          console.debug('[STOMP]', str);
        }
      }
    });

    try {
      this.client.activate();
    } catch (err) {
      console.error('[WebSocket] Activation failed:', err);
      this.connectionState.value = 'DISCONNECTED';
    }
  }

  /**
   * Resubscribe all registered topics after connect/reconnect
   */
  private resubscribeAll(): void {
    if (!this.client || !this.client.connected) return;

    this.topicListeners.forEach((callbacks, topic) => {
      if (callbacks.size > 0 && !this.stompSubscriptions.has(topic)) {
        this.bindStompSubscription(topic);
      }
    });
  }

  /**
   * Internal helper to subscribe on the active STOMP client
   */
  private bindStompSubscription(topic: string): void {
    if (!this.client || !this.client.connected) return;

    try {
      const sub = this.client.subscribe(topic, (message: IMessage) => {
        this.lastMessageTimestamp.value = new Date().toISOString();
        let envelope: RealtimeEnvelope;
        try {
          envelope = JSON.parse(message.body);
        } catch {
          envelope = {
            type: 'RAW',
            payload: message.body,
            timestamp: new Date().toISOString()
          };
        }

        const listeners = this.topicListeners.get(topic);
        if (listeners) {
          listeners.forEach((cb) => {
            try {
              cb(envelope.payload ?? envelope, envelope);
            } catch (err) {
              console.error(`[WebSocket] Error in callback for ${topic}:`, err);
            }
          });
        }
      });

      this.stompSubscriptions.set(topic, sub);
    } catch (err) {
      console.error(`[WebSocket] Failed to subscribe to ${topic}:`, err);
    }
  }

  /**
   * Subscribe to an arbitrary topic. Returns an unsubscribe function.
   */
  public subscribe<T = any>(topic: string, callback: MessageCallback<T>): () => void {
    if (!this.topicListeners.has(topic)) {
      this.topicListeners.set(topic, new Set());
    }
    this.topicListeners.get(topic)!.add(callback as MessageCallback);

    // If client is already connected and no subscription exists yet, create it now
    if (this.client && this.client.connected && !this.stompSubscriptions.has(topic)) {
      this.bindStompSubscription(topic);
    } else if (!this.client || !this.client.active) {
      // Auto-connect if not already started
      this.connect();
    }

    return () => {
      const listeners = this.topicListeners.get(topic);
      if (listeners) {
        listeners.delete(callback as MessageCallback);
        if (listeners.size === 0) {
          this.topicListeners.delete(topic);
          const sub = this.stompSubscriptions.get(topic);
          if (sub) {
            try {
              sub.unsubscribe();
            } catch (e) {
              // Ignore cleanup error
            }
            this.stompSubscriptions.delete(topic);
          }
        }
      }
    };
  }

  /**
   * Disconnect STOMP broker cleanly
   */
  public disconnect(): void {
    const hadActiveClient = this.client != null;
    this.shouldBeConnected = false;
    this.stompSubscriptions.forEach((sub) => {
      try {
        sub.unsubscribe();
      } catch {}
    });
    this.stompSubscriptions.clear();
    this.topicListeners.clear();

    if (this.client) {
      try {
        this.client.deactivate();
      } catch (err) {
        console.error('[WebSocket] Deactivate error:', err);
      }
      this.client = null;
    }
    this.isConnected.value = false;
    this.connectionState.value = 'DISCONNECTED';
    console.log(`[WebSocket] disconnect() called. Session teardown complete. (HadActiveClient: ${hadActiveClient}). State: DISCONNECTED.`);
  }

  // ==========================================
  // Typed Topic Subscriptions
  // ==========================================

  /**
   * Real-time sales for a specific branch (SALE_COMPLETED, SALE_REVERSED)
   */
  public onBranchSales(branchId: string, callback: MessageCallback<RealtimeSaleEvent>): () => void {
    return this.subscribe<RealtimeSaleEvent>(`/topic/branch/${branchId}/sales`, callback);
  }

  /**
   * Real-time shifts for a specific branch (SHIFT_OPENED, SHIFT_CLOSED)
   */
  public onBranchShifts(branchId: string, callback: MessageCallback<RealtimeShiftEvent>): () => void {
    return this.subscribe<RealtimeShiftEvent>(`/topic/branch/${branchId}/shifts`, callback);
  }

  /**
   * Real-time cash movements for a specific branch (PAY_IN, PAY_OUT, DROP)
   */
  public onBranchCashMovements(branchId: string, callback: MessageCallback<RealtimeCashMovementEvent>): () => void {
    return this.subscribe<RealtimeCashMovementEvent>(`/topic/branch/${branchId}/cash-movements`, callback);
  }

  /**
   * Real-time dashboard KPI push events for a specific branch
   */
  public onBranchDashboard(branchId: string, callback: MessageCallback<RealtimeDashboardKpiEvent>): () => void {
    return this.subscribe<RealtimeDashboardKpiEvent>(`/topic/branch/${branchId}/dashboard`, callback);
  }

  /**
   * Real-time store-level sales (for multi-branch owner view)
   */
  public onStoreSales(storeId: string, callback: MessageCallback<RealtimeSaleEvent>): () => void {
    return this.subscribe<RealtimeSaleEvent>(`/topic/store/${storeId}/sales`, callback);
  }

  /**
   * Real-time notifications for the logged in user
   */
  public onUserNotifications(userId: string, callback: MessageCallback<RealtimeNotificationEvent>): () => void {
    // Spring STOMP user queue (canonical user point-to-point destination)
    const unsubUserQueue = this.subscribe<RealtimeNotificationEvent>('/user/queue/notifications', callback);
    // Explicit user ID destination fallback
    const unsubExplicit = userId ? this.subscribe<RealtimeNotificationEvent>(`/user/${userId}/queue/notifications`, callback) : () => {};

    return () => {
      unsubUserQueue();
      unsubExplicit();
    };
  }

  /**
   * Real-time store broadcast notifications (for managers and store owners)
   */
  public onStoreNotifications(storeId: string, callback: MessageCallback<RealtimeNotificationEvent>): () => void {
    return this.subscribe<RealtimeNotificationEvent>(`/topic/store/${storeId}/notifications`, callback);
  }

  /**
   * Real-time system health heartbeat
   */
  public onSystemHealth(callback: MessageCallback<RealtimeHealthEvent>): () => void {
    return this.subscribe<RealtimeHealthEvent>('/topic/system/health', callback);
  }

  /**
   * Real-time device lifecycle & deactivation lockout events for a specific terminal
   */
  public onDeviceEvents(deviceId: string, callback: MessageCallback<RealtimeDeviceEvent>): () => void {
    if (!deviceId) return () => {};
    const unsubSingular = this.subscribe<RealtimeDeviceEvent>(`/topic/device/${deviceId}`, callback);
    const unsubPlural = this.subscribe<RealtimeDeviceEvent>(`/topic/devices/${deviceId}`, callback);
    return () => {
      unsubSingular();
      unsubPlural();
    };
  }

  /**
   * Real-time store-wide device status updates (deactivations, activations, live sessions)
   */
  public onStoreDeviceEvents(storeId: string, callback: MessageCallback<RealtimeDeviceEvent>): () => void {
    if (!storeId) return () => {};
    return this.subscribe<RealtimeDeviceEvent>(`/topic/store/${storeId}/devices`, callback);
  }
}

export const websocketService = new WebSocketService();
