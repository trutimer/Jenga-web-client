import { api } from './api';
import type {
  StoreApprovalPolicy,
  StoreApprovalPolicyUpdateRequest,
  MakerCheckerRequest,
  MakerCheckerRequestDetails,
  MakerCheckerAction,
  MakerCheckerStatus,
  MakerCheckerDecisionRequest,
  PurchaseOrder,
  StockTransfer,
  Product,
  MakerCheckerSaleDetail,
  MakerCheckerPurchaseDetail,
  PageResponse
} from '../models/types';

function parsePayloadSnapshot(snapshot?: string): Record<string, any> {
  if (!snapshot || !snapshot.trim()) return {};
  try {
    const parsed = JSON.parse(snapshot);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export const makerCheckerService = {
  /**
   * Fetch all configured approval policies for the current store
   */
  async getPolicies(branchId?: string, options?: { suppressToast?: boolean }): Promise<StoreApprovalPolicy[]> {
    const url = branchId ? `/api/maker-checker/policies?branchId=${encodeURIComponent(branchId)}` : '/api/maker-checker/policies';
    return api.get<StoreApprovalPolicy[]>(url, options);
  },

  /**
   * Update an approval policy for a specific action type (Admin only)
   */
  async updatePolicy(
    actionType: MakerCheckerAction,
    payload: StoreApprovalPolicyUpdateRequest
  ): Promise<StoreApprovalPolicy> {
    return api.put<StoreApprovalPolicy>(`/api/maker-checker/policies/${actionType}`, payload);
  },

  /**
   * Fetch pending approval requests for current store / branch
   */
  async getPendingRequests(branchId?: string): Promise<MakerCheckerRequest[]> {
    let url = '/api/maker-checker/requests/pending';
    if (branchId) {
      url += `?branchId=${encodeURIComponent(branchId)}`;
    }
    return api.get<MakerCheckerRequest[]>(url);
  },

  /**
   * Search approval requests history with pagination and filters
   */
  async searchRequests(params: {
    branchId?: string;
    actionType?: MakerCheckerAction;
    status?: MakerCheckerStatus;
    page?: number;
    size?: number;
  } = {}): Promise<PageResponse<MakerCheckerRequest>> {
    const query = new URLSearchParams();
    if (params.branchId) query.append('branchId', params.branchId);
    if (params.actionType) query.append('actionType', params.actionType);
    if (params.status) query.append('status', params.status);
    query.append('page', String(params.page ?? 0));
    query.append('size', String(params.size ?? 20));

    return api.get<PageResponse<MakerCheckerRequest>>(`/api/maker-checker/requests?${query.toString()}`);
  },

  /**
   * Fetch full enriched details for a Maker-Checker approval request.
   * Falls back gracefully to individual entity endpoints if the enriched endpoint is unavailable.
   */
  async getRequestDetails(req: MakerCheckerRequest): Promise<MakerCheckerRequestDetails> {
    try {
      const enriched = await api.get<MakerCheckerRequestDetails>(
        `/api/maker-checker/requests/${encodeURIComponent(req.id)}/details`,
        { suppressToast: true }
      );
      if (enriched && enriched.request) {
        return enriched;
      }
    } catch {
      // Fallback below if running against an older backend version or transient error
    }

    const parsedPayload = parsePayloadSnapshot(req.payloadSnapshot);
    const details: MakerCheckerRequestDetails = {
      request: req,
      parsedPayload,
      reason: parsedPayload.reason || parsedPayload.notes || req.description
    };

    const entityId = req.entityId;
    if (!entityId) return details;

    try {
      if (req.actionType === 'PURCHASE_ORDER') {
        details.purchaseOrder = await api.get<PurchaseOrder>(
          `/api/purchase-orders/${encodeURIComponent(entityId)}`,
          { suppressToast: true }
        );
        if (!parsedPayload.reason && details.purchaseOrder?.notes) {
          details.reason = details.purchaseOrder.notes;
        }
      } else if (
        req.actionType === 'SALE_DISCOUNT' ||
        req.actionType === 'CREDIT_SALE' ||
        req.actionType === 'SALE_REVERSAL'
      ) {
        details.sale = await api.get<MakerCheckerSaleDetail>(
          `/api/sales/${encodeURIComponent(entityId)}`,
          { suppressToast: true }
        );
        if (!parsedPayload.reason && details.sale?.discountReason) {
          details.reason = details.sale.discountReason;
        }
      } else if (req.actionType === 'PURCHASE_RETURN') {
        details.purchase = await api.get<MakerCheckerPurchaseDetail>(
          `/api/purchases/${encodeURIComponent(entityId)}`,
          { suppressToast: true }
        );
      } else if (req.actionType === 'STOCK_TRANSFER') {
        details.stockTransfer = await api.get<StockTransfer>(
          `/api/stock-transfers/${encodeURIComponent(entityId)}`,
          { suppressToast: true }
        );
        if (!parsedPayload.reason && details.stockTransfer?.notes) {
          details.reason = details.stockTransfer.notes;
        }
      } else if (req.actionType === 'STOCK_ADJUSTMENT') {
        const productId = parsedPayload.productId || entityId;
        const branchId = parsedPayload.branchId || req.branchId;
        const branchQuery = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
        details.product = await api.get<Product>(
          `/api/products/${encodeURIComponent(productId)}${branchQuery}`,
          { suppressToast: true }
        );
        const currentStock = Number(details.product?.stock ?? 0);
        const qty = parsedPayload.quantity != null ? Number(parsedPayload.quantity) : undefined;
        const adjType = parsedPayload.type ? String(parsedPayload.type) : undefined;
        const isDeduction = adjType === 'DAMAGED' || adjType === 'ADJUSTMENT';
        details.stockAdjustmentContext = {
          adjustmentType: adjType,
          quantity: qty,
          valuationAmount: parsedPayload.valuationAmount != null ? Number(parsedPayload.valuationAmount) : req.amount,
          costPrice: parsedPayload.costPrice != null ? Number(parsedPayload.costPrice) : (details.product?.costPrice ?? details.product?.cost),
          sellingPrice: parsedPayload.sellingPrice != null ? Number(parsedPayload.sellingPrice) : (details.product?.sellingPrice ?? details.product?.price),
          notes: parsedPayload.notes,
          branchId: branchId,
          branchName: req.branchName,
          currentOnHand: currentStock,
          projectedStockAfter: qty != null ? (isDeduction ? currentStock - qty : currentStock + qty) : currentStock
        };
      }
    } catch (err) {
      console.warn('[MakerChecker] Partial entity fetch fallback failed:', err);
    }

    return details;
  },

  /**
   * Approve a pending maker-checker request (Checker decision)
   */
  async approveRequest(id: string, notes?: string): Promise<MakerCheckerRequest> {
    const body: MakerCheckerDecisionRequest = notes ? { notes } : {};
    return api.post<MakerCheckerRequest>(`/api/maker-checker/requests/${id}/approve`, body);
  },

  /**
   * Reject a pending maker-checker request with required reason
   */
  async rejectRequest(id: string, reason: string): Promise<MakerCheckerRequest> {
    const body: MakerCheckerDecisionRequest = { reason };
    return api.post<MakerCheckerRequest>(`/api/maker-checker/requests/${id}/reject`, body);
  },

  /**
   * Cancel a pending request by maker
   */
  async cancelRequest(id: string): Promise<MakerCheckerRequest> {
    return api.post<MakerCheckerRequest>(`/api/maker-checker/requests/${id}/cancel`);
  }
};
