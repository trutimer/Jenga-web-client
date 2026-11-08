import { api } from './api';
import type {
  BranchProductPrice,
  BranchProductPriceUpdatePayload,
  BranchDiscountRule
} from '../models/types';

export interface ProductDiscountPayload {
  discountType: 'PERCENTAGE' | 'FIXED' | 'NONE';
  discountRate: number;
  name?: string;
  applyToAllBranches?: boolean;
}

export const branchPricingService = {
  /**
   * Set or update custom price override for a product at a specific branch
   */
  async upsertBranchPrice(payload: BranchProductPriceUpdatePayload): Promise<BranchProductPrice> {
    const branchId = payload.storeBranchId;
    return api.put<BranchProductPrice>(`/api/branches/${encodeURIComponent(branchId)}/products/${encodeURIComponent(payload.productId)}/price`, {
      storeBranchId: branchId,
      productId: payload.productId,
      costPrice: payload.costPrice,
      sellingPrice: payload.retailPrice,
      retailPrice: payload.retailPrice,
      wholesalePrice: payload.wholesalePrice
    });
  },

  /**
   * Bulk upsert product prices for a branch
   */
  async bulkUpsertBranchPrices(storeBranchId: string, items: Array<{ productId: string; retailPrice: number; wholesalePrice?: number | null }>): Promise<BranchProductPrice[]> {
    return api.put<BranchProductPrice[]>(`/api/branches/${encodeURIComponent(storeBranchId)}/prices/bulk`, {
      storeBranchId,
      prices: items.map(it => ({
        productId: it.productId,
        sellingPrice: it.retailPrice,
        retailPrice: it.retailPrice,
        wholesalePrice: it.wholesalePrice
      }))
    });
  },

  /**
   * Get price and discount for a specific product at a specific branch
   */
  async getBranchPrice(branchId: string, productId: string): Promise<BranchProductPrice | null> {
    try {
      const res = await api.get<any>(`/api/branches/${encodeURIComponent(branchId)}/products/${encodeURIComponent(productId)}/price`, { suppressToast: true });
      if (!res) return null;
      return {
        ...res,
        storeBranchId: res.storeBranchId || res.branchId,
        retailPrice: Number(res.retailPrice ?? res.sellingPrice ?? 0),
        wholesalePrice: res.wholesalePrice != null ? Number(res.wholesalePrice) : null,
        hasBranchOverride: res.hasBranchOverride ?? !!res.id,
        hasPredefinedDiscount: !!res.hasPredefinedDiscount,
        discountType: res.discountType,
        discountValue: res.discountValue != null ? Number(res.discountValue) : null,
        discountRuleId: res.discountRuleId,
        discountRuleName: res.discountRuleName
      };
    } catch {
      return null;
    }
  },

  /**
   * Get active promotional discount rule for a specific product at a branch
   */
  async getProductDiscount(branchId: string, productId: string): Promise<BranchDiscountRule | null> {
    try {
      const res = await api.get<any>(`/api/branches/${encodeURIComponent(branchId)}/products/${encodeURIComponent(productId)}/discount`, { suppressToast: true });
      if (!res || !res.isActive || !res.discountRate) return null;
      return {
        id: res.id,
        storeBranchId: res.storeBranchId || res.branchId || branchId,
        ruleName: res.ruleName || res.name || 'Product Discount',
        discountType: res.discountType,
        discountValue: Number(res.discountValue ?? res.discountRate ?? 0),
        scope: 'PRODUCT',
        targetProductId: productId,
        isActive: res.isActive !== false
      };
    } catch {
      return null;
    }
  },

  /**
   * Set or update promotional discount for a specific product
   */
  async setProductDiscount(branchId: string, productId: string, payload: ProductDiscountPayload): Promise<BranchDiscountRule | null> {
    const res = await api.put<any>(`/api/branches/${encodeURIComponent(branchId)}/products/${encodeURIComponent(productId)}/discount`, payload);
    if (!res || res.hasDiscount === false) return null;
    return {
      id: res.id,
      storeBranchId: res.storeBranchId || res.branchId || branchId,
      ruleName: res.ruleName || res.name || 'Product Discount',
      discountType: res.discountType,
      discountValue: Number(res.discountValue ?? res.discountRate ?? 0),
      scope: 'PRODUCT',
      targetProductId: productId,
      isActive: res.isActive !== false
    };
  },

  /**
   * Remove promotional discount for a specific product
   */
  async removeProductDiscount(branchId: string, productId: string, applyToAllBranches = false): Promise<void> {
    return api.delete<void>(`/api/branches/${encodeURIComponent(branchId)}/products/${encodeURIComponent(productId)}/discount?applyToAllBranches=${applyToAllBranches}`);
  },

  /**
   * Fetch active promotional discount rules for a branch
   */
  async getBranchDiscountRules(branchId: string): Promise<BranchDiscountRule[]> {
    try {
      const rules = await api.get<any[]>(`/api/branches/${encodeURIComponent(branchId)}/discounts`, { suppressToast: true });
      if (!Array.isArray(rules)) return [];
      return rules.map(r => ({
        id: r.id,
        storeBranchId: r.storeBranchId || r.branchId || branchId,
        ruleName: r.ruleName || r.name,
        discountType: r.discountType,
        discountValue: Number(r.discountValue ?? r.discountRate ?? 0),
        scope: r.scope,
        targetCategoryId: r.targetCategoryId || (r.scope === 'CATEGORY' ? r.targetId : null),
        targetProductId: r.targetProductId || (r.scope === 'PRODUCT' ? r.targetId : null),
        minSpend: r.minSpend != null ? Number(r.minSpend) : (r.minOrderAmount != null ? Number(r.minOrderAmount) : null),
        startsAt: r.startsAt || r.validFrom || null,
        endsAt: r.endsAt || r.validUntil || null,
        isActive: r.isActive !== false
      }));
    } catch (err) {
      console.error('Failed to fetch branch discount rules:', err);
      return [];
    }
  },

  /**
   * Create a promotional discount rule for a branch
   */
  async createBranchDiscountRule(rule: Partial<BranchDiscountRule>): Promise<BranchDiscountRule> {
    const branchId = rule.storeBranchId;
    return api.post<BranchDiscountRule>(`/api/branches/${encodeURIComponent(branchId || '')}/discounts`, {
      ...rule,
      name: rule.ruleName,
      discountRate: rule.discountValue,
      minOrderAmount: rule.minSpend ?? rule.minOrderAmount,
      validFrom: rule.startsAt,
      validUntil: rule.endsAt,
      targetId: rule.targetProductId || rule.targetCategoryId
    });
  },

  /**
   * Delete a promotional discount rule
   */
  async deleteBranchDiscountRule(id: string, branchId?: string): Promise<void> {
    if (branchId) {
      return api.delete<void>(`/api/branches/${encodeURIComponent(branchId)}/discounts/${encodeURIComponent(id)}`);
    }
    return api.delete<void>(`/api/branch-pricing/discounts/${encodeURIComponent(id)}`);
  }
};
