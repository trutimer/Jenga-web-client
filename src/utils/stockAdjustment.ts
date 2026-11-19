export interface PendingStockAdjustmentInfo {
  requestId?: string;
  requestNumber?: string;
  message: string;
  productName: string;
  movementType: 'ADJUSTMENT' | 'RETURN' | 'DAMAGED' | string;
  quantity: number;
  amount?: number | null;
}

/**
 * Checks whether an API response indicates a Maker-Checker approval hold (HTTP 202 PENDING_APPROVAL).
 */
export function isPendingApprovalResponse(res: any): boolean {
  if (!res || typeof res !== 'object') return false;
  return (
    res.status === 'PENDING_APPROVAL' ||
    res.pendingApproval === true ||
    (Boolean(res.requestId) && !res.id)
  );
}

/**
 * Normalizes backend HTTP 202 Maker-Checker response fields for UI alerts and confirmation dialogs.
 */
export function buildPendingStockAdjustmentInfo(
  res: any,
  context: {
    productName: string;
    movementType: string;
    quantity: number;
    fallbackMessage: string;
  }
): PendingStockAdjustmentInfo {
  const numericAmount =
    res?.amount !== undefined && res?.amount !== null && !Number.isNaN(Number(res.amount))
      ? Number(res.amount)
      : null;

  return {
    requestId: res?.requestId ? String(res.requestId) : undefined,
    requestNumber: res?.requestNumber ? String(res.requestNumber) : undefined,
    message: typeof res?.message === 'string' && res.message.trim()
      ? res.message.trim()
      : context.fallbackMessage,
    productName: context.productName,
    movementType: res?.type ? String(res.type) : context.movementType,
    quantity: res?.quantity !== undefined && !Number.isNaN(Number(res.quantity))
      ? Number(res.quantity)
      : context.quantity,
    amount: numericAmount
  };
}

/**
 * Mirrors backend DB trigger / controller semantics: DAMAGED and ADJUSTMENT deduct stock; RETURN restores it.
 */
export function isStockAdjustmentDeduction(type?: string | null): boolean {
  const normalized = (type || '').toUpperCase();
  return normalized === 'DAMAGED' || normalized === 'ADJUSTMENT';
}
