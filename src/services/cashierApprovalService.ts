import { api } from './api';
import type { CashierApprovalStatus, CashierPendingApproval, PageResponse } from '../models/types';

export const cashierApprovalService = {
  async getPending(shiftId?: string, options?: { suppressToast?: boolean }): Promise<CashierPendingApproval[]> {
    const url = shiftId
      ? `/api/cashier-approvals/pending?shiftId=${encodeURIComponent(shiftId)}`
      : '/api/cashier-approvals/pending';
    return api.get<CashierPendingApproval[]>(url, options);
  },

  async search(params: {
    branchId?: string;
    shiftId?: string;
    status?: CashierApprovalStatus;
    page?: number;
    size?: number;
  } = {}): Promise<PageResponse<CashierPendingApproval>> {
    const query = new URLSearchParams();
    if (params.branchId) query.append('branchId', params.branchId);
    if (params.shiftId) query.append('shiftId', params.shiftId);
    if (params.status) query.append('status', params.status);
    query.append('page', String(params.page ?? 0));
    query.append('size', String(params.size ?? 20));
    return api.get<PageResponse<CashierPendingApproval>>(`/api/cashier-approvals?${query.toString()}`);
  },

  async approve(id: string): Promise<CashierPendingApproval> {
    return api.post<CashierPendingApproval>(`/api/cashier-approvals/${encodeURIComponent(id)}/approve`);
  },

  async reject(id: string, reason?: string): Promise<CashierPendingApproval> {
    return api.post<CashierPendingApproval>(`/api/cashier-approvals/${encodeURIComponent(id)}/reject`, reason ? { reason } : {});
  }
};
