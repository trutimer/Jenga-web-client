import { api } from './api';
import type {
  NotificationInboxItem,
  PageResponse,
  UnreadCountResponse
} from '../models/types';

function resolveContextIds(params?: { storeId?: string; branchId?: string }) {
  const rawStoreId = params?.storeId ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('storeId') : null);
  const rawBranchId = params?.branchId ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('branchId') : null);

  const storeId = rawStoreId && rawStoreId !== 'null' && rawStoreId !== 'undefined' && rawStoreId.trim() !== ''
    ? rawStoreId.trim()
    : undefined;
  const branchId = rawBranchId && rawBranchId !== 'null' && rawBranchId !== 'undefined' && rawBranchId.trim() !== ''
    ? rawBranchId.trim()
    : undefined;

  return { storeId, branchId };
}

export const notificationService = {
  /**
   * Fetch inbox notifications with optional unread filter, store/branch scope, and pagination.
   */
  async getInbox(params?: {
    unreadOnly?: boolean;
    storeId?: string;
    branchId?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<NotificationInboxItem>> {
    const query = new URLSearchParams();
    if (params?.unreadOnly !== undefined) {
      query.append('unreadOnly', params.unreadOnly.toString());
    }
    const { storeId, branchId } = resolveContextIds(params);
    if (storeId) query.append('storeId', storeId);
    if (branchId) query.append('branchId', branchId);
    query.append('page', (params?.page ?? 0).toString());
    query.append('size', (params?.size ?? 20).toString());

    const endpoint = `/api/notifications?${query.toString()}`;
    return api.get<PageResponse<NotificationInboxItem>>(endpoint, { suppressToast: true });
  },

  /**
   * Fetch unread notification count for badge rendering, scoped to active store & branch.
   */
  async getUnreadCount(params?: { storeId?: string; branchId?: string }): Promise<UnreadCountResponse> {
    const query = new URLSearchParams();
    const { storeId, branchId } = resolveContextIds(params);
    if (storeId) query.append('storeId', storeId);
    if (branchId) query.append('branchId', branchId);
    const qs = query.toString();
    return api.get<UnreadCountResponse>(`/api/notifications/unread-count${qs ? `?${qs}` : ''}`, { suppressToast: true });
  },

  /**
   * Mark a specific notification as read.
   */
  async markAsRead(recipientId: string): Promise<NotificationInboxItem> {
    return api.patch<NotificationInboxItem>(`/api/notifications/${recipientId}/read`, {}, { suppressToast: true });
  },

  /**
   * Mark all unread notifications as read for the current user within the active store/branch.
   */
  async markAllAsRead(params?: { storeId?: string; branchId?: string }): Promise<{ updatedCount: number; message: string }> {
    const query = new URLSearchParams();
    const { storeId, branchId } = resolveContextIds(params);
    if (storeId) query.append('storeId', storeId);
    if (branchId) query.append('branchId', branchId);
    const qs = query.toString();
    return api.post<{ updatedCount: number; message: string }>(`/api/notifications/mark-all-read${qs ? `?${qs}` : ''}`, {}, { suppressToast: true });
  },

  /**
   * Archive / dismiss a notification.
   */
  async archiveNotification(recipientId: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(`/api/notifications/${recipientId}`, { suppressToast: true });
  }
};
