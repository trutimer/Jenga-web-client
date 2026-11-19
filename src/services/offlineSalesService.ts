import type { Transaction, CashierShift, CashMovement, Product, Customer } from '@/models/types'

export function isElectron(): boolean {
  return typeof window !== 'undefined' && (window as any).ipcRenderer !== undefined
}

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// ------------ Product & Customer Offline Persistence ------------ //

function buildProductsStorageKey(cacheKey: string): string {
  return `dukapro_products_cache_${cacheKey}`
}

export async function cacheBranchProducts(cacheKey: string, products: Product[], clearExisting: boolean = true): Promise<number> {
  const now = Date.now()
  if (!cacheKey) return now

  if (isElectron()) {
    try {
      const res = await (window as any).ipcRenderer.invoke('db:save-products', {
        branchId: cacheKey,
        products,
        clearExisting
      })
      if (res?.syncedAt) {
        return res.syncedAt
      }
    } catch (err) {
      console.error('[Offline Service] Failed to cache products in SQLite:', err)
    }
  }

  try {
    localStorage.setItem(buildProductsStorageKey(cacheKey), JSON.stringify({
      products,
      lastSyncedAt: now
    }))
  } catch (err) {
    console.warn('[Offline Service] Failed to save products to localStorage cache:', err)
  }
  return now
}

export async function getCachedBranchProducts(cacheKey: string): Promise<Product[]> {
  const res = await getCachedProductsWithMeta(cacheKey)
  return res.products
}

function isValidCachedProduct(p: any): boolean {
  return Boolean(p && p.id && typeof p.name === 'string' && p.name.trim() !== '' && !p.purchaseId && !p.saleId)
}

export async function getCachedProductsWithMeta(cacheKey: string): Promise<{ products: Product[]; lastSyncedAt: number | null }> {
  if (!cacheKey) return { products: [], lastSyncedAt: null }

  if (isElectron()) {
    try {
      const [products, meta] = await Promise.all([
        (window as any).ipcRenderer.invoke('db:get-products', { branchId: cacheKey }),
        (window as any).ipcRenderer.invoke('db:get-products-meta', { branchId: cacheKey }).catch(() => null)
      ])
      if (Array.isArray(products)) {
        const validProducts = products.filter(isValidCachedProduct)
        // If un-restarted SQLite returned legacy polluted rows with no sync metadata yet, ignore invalid cache so it re-seeds cleanly
        if (validProducts.length < products.length && !meta?.lastSyncedAt) {
          return { products: [], lastSyncedAt: null }
        }
        if (validProducts.length > 0 || meta?.lastSyncedAt) {
          return {
            products: validProducts,
            lastSyncedAt: meta?.lastSyncedAt || null
          }
        }
      }
    } catch (err) {
      console.error('[Offline Service] Failed to get products from SQLite:', err)
    }
  }

  try {
    const raw = localStorage.getItem(buildProductsStorageKey(cacheKey))
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.products)) {
        const validProducts = parsed.products.filter(isValidCachedProduct)
        if (validProducts.length > 0 || parsed.lastSyncedAt) {
          return {
            products: validProducts,
            lastSyncedAt: parsed.lastSyncedAt || null
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Offline Service] Failed to read products from localStorage cache:', err)
  }

  return { products: [], lastSyncedAt: null }
}

export async function getCachedPaginatedProducts(branchId: string, page: number = 0, size: number = 50, search?: string) {
  if (!isElectron() || !branchId) return { content: [], totalElements: 0, totalPages: 0, number: 0, size, first: true, last: true, empty: true }
  try {
    return await (window as any).ipcRenderer.invoke('db:get-paginated-products', { branchId, page, size, search })
  } catch (err) {
    console.error('[Offline Service] Failed to get paginated products from SQLite:', err)
    return { content: [], totalElements: 0, totalPages: 0, number: 0, size, first: true, last: true, empty: true }
  }
}

export async function updateCachedStock(cacheKey: string, productId: string, qtyDelta: number) {
  if (!cacheKey || !productId) return
  if (isElectron()) {
    try {
      await (window as any).ipcRenderer.invoke('db:update-stock', { branchId: cacheKey, productId, qtyDelta })
    } catch (err) {
      console.error('[Offline Service] Failed to update product stock in SQLite:', err)
    }
  }

  try {
    const raw = localStorage.getItem(buildProductsStorageKey(cacheKey))
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.products)) {
        let changed = false
        for (const prod of parsed.products) {
          if (prod && prod.id === productId) {
            prod.stock = Math.max(0, (Number(prod.stock) || 0) - qtyDelta)
            changed = true
          }
        }
        if (changed) {
          localStorage.setItem(buildProductsStorageKey(cacheKey), JSON.stringify(parsed))
        }
      }
    }
  } catch (_) {}
}

export async function cacheBranchCustomers(branchId: string, customers: Customer[]) {
  if (!isElectron() || !branchId) return
  try {
    await (window as any).ipcRenderer.invoke('db:save-customers', { branchId, customers })
  } catch (err) {
    console.error('[Offline Service] Failed to cache customers in SQLite:', err)
  }
}

export async function getCachedBranchCustomers(branchId: string): Promise<Customer[]> {
  if (!isElectron() || !branchId) return []
  try {
    return await (window as any).ipcRenderer.invoke('db:get-customers', { branchId })
  } catch (err) {
    console.error('[Offline Service] Failed to get customers from SQLite:', err)
    return []
  }
}

// ------------ Auth Persistence ------------ //

export async function cacheAuthCredentials(user: any, token: string, branchId: string, passwordHash?: string | null, passwordSalt?: string | null) {
  if (!isElectron() || !user) return
  try {
    const effectiveBranchId = branchId || user.branchId || user.storeBranchId || ''
    await (window as any).ipcRenderer.invoke('db:cache-auth', { user, token, branchId: effectiveBranchId, passwordHash, passwordSalt })
  } catch (err) {
    console.error('[Offline Service] Failed to cache auth credentials:', err)
  }
}

export async function getCachedAuth(identifier: string, branchId?: string | null): Promise<{ user: any; token: string; branchId: string; passwordHash: string | null; passwordSalt: string | null } | null> {
  if (!isElectron() || !identifier) return null
  try {
    return await (window as any).ipcRenderer.invoke('db:get-cached-auth', { identifier, branchId })
  } catch (err) {
    console.error('[Offline Service] Failed to fetch cached auth:', err)
    return null
  }
}

// ------------ POS Checkout & Sales Outbox (1ms Local-First) ------------ //

export async function processOfflineSale(salePayload: any, branchId: string, token: string) {
  const saleId = salePayload.id || generateUUID()
  const idempotencyKey = `sale-${saleId}`
  const now = new Date().toISOString()

  let totalAmount = Number(salePayload.totalAmount || salePayload.total || 0)
  if (!totalAmount && salePayload.items && Array.isArray(salePayload.items)) {
    totalAmount = salePayload.items.reduce((sum: number, item: any) => {
      const price = item.unitPrice || item.product?.price || 0
      const qty = item.quantity || 1
      const discPct = item.discountPercent || 0
      return sum + (price * qty * (1 - discPct / 100))
    }, 0)
  }

  // 1. Decrement local product stock in SQLite in 0ms
  if (salePayload.items && Array.isArray(salePayload.items)) {
    let cachedProdsMap: Map<string, any> | null = null;
    const hasWholesale = salePayload.items.some((it: any) => it.isWholesale);
    if (hasWholesale) {
      try {
        const cachedList = await getCachedBranchProducts(branchId);
        cachedProdsMap = new Map(cachedList.map((p: any) => [p.id, p]));
      } catch (_) {}
    }

    for (const item of salePayload.items) {
      const pId = item.productId || item.product?.id
      if (pId) {
        try {
          let qtyDelta = Number(item.quantity) || 1;
          if (item.isWholesale) {
            const cachedProd = cachedProdsMap?.get(pId);
            const conv = Number(cachedProd?.conversionFactor ?? item.product?.conversionFactor ?? 1);
            if (conv > 1) {
              qtyDelta = qtyDelta * conv;
            }
          }
          await updateCachedStock(branchId, pId, qtyDelta)
        } catch (e) {}
      }
    }
  }

  // 2. Enqueue sale to Outbox in 0ms
  const outboxItem = {
    id: saleId,
    branch_id: branchId,
    action_type: 'SALE',
    endpoint: '/api/sales',
    method: 'POST',
    payload: JSON.stringify({ ...salePayload, id: saleId, totalAmount, _authToken: token }),
    idempotency_key: idempotencyKey
  }

  if (isElectron()) {
    try {
      await (window as any).ipcRenderer.invoke('db:enqueue-outbox', { item: outboxItem })
      await (window as any).ipcRenderer.invoke('sync:trigger-now')
    } catch (e) {
      console.warn('IPC invoke error during outbox enqueue:', e)
    }
  }

  return {
    ...salePayload,
    id: saleId,
    totalAmount,
    createdAt: now,
    offlineSaved: true,
    message: 'Sale completed in 0ms and queued for background sync'
  }
}

// ------------ Register Shifts Offline ------------ //

export async function processOfflineOpenShift(shiftPayload: Partial<CashierShift>, branchId: string, token: string) {
  const shiftId = shiftPayload.id || generateUUID()
  const shiftObj: CashierShift = {
    id: shiftId,
    storeId: shiftPayload.storeId || '',
    branchId: branchId,
    cashierId: shiftPayload.cashierId || localStorage.getItem('userId') || '',
    status: 'OPEN',
    openedAt: new Date().toISOString(),
    openingCash: shiftPayload.openingCash || 0,
    expectedCash: shiftPayload.openingCash || 0,
    totalSales: 0,
    notes: shiftPayload.notes || ''
  }

  if (isElectron()) {
    try {
      await (window as any).ipcRenderer.invoke('db:save-shift', { shift: shiftObj })
      await (window as any).ipcRenderer.invoke('db:enqueue-outbox', {
        item: {
          id: generateUUID(),
          branch_id: branchId,
          action_type: 'SHIFT_OPEN',
          endpoint: '/api/shifts/open',
          method: 'POST',
          payload: JSON.stringify({ ...shiftObj, _authToken: token }),
          idempotency_key: `shift-open-${shiftId}`
        }
      })
      await (window as any).ipcRenderer.invoke('sync:trigger-now')
    } catch (e) {}
  }

  return shiftObj
}

export async function processOfflineCloseShift(shiftId: string, actualCash: number, notes: string, branchId: string, cashierId: string, token: string) {
  let activeShift: CashierShift | null = null

  if (isElectron()) {
    try {
      activeShift = await (window as any).ipcRenderer.invoke('db:get-active-shift', { branchId, cashierId })
    } catch (e) {}
  }

  const closedAt = new Date().toISOString()
  const updatedShift: CashierShift = activeShift ? {
    ...activeShift,
    status: 'CLOSED',
    closedAt,
    actualCash,
    discrepancy: actualCash - (activeShift.expectedCash || 0),
    notes
  } : {
    id: shiftId,
    storeId: '',
    branchId,
    cashierId,
    status: 'CLOSED',
    openedAt: closedAt,
    closedAt,
    openingCash: 0,
    expectedCash: 0,
    actualCash,
    discrepancy: 0,
    totalSales: 0,
    notes
  }

  if (isElectron()) {
    try {
      await (window as any).ipcRenderer.invoke('db:save-shift', { shift: updatedShift })
      await (window as any).ipcRenderer.invoke('db:enqueue-outbox', {
        item: {
          id: generateUUID(),
          branch_id: branchId,
          action_type: 'SHIFT_CLOSE',
          endpoint: '/api/shifts/close',
          method: 'POST',
          payload: JSON.stringify({ ...updatedShift, actualCash, notes, _authToken: token }),
          idempotency_key: `shift-close-${shiftId}-${Date.now()}`
        }
      })
      await (window as any).ipcRenderer.invoke('sync:trigger-now')
    } catch (e) {}
  }

  return updatedShift
}

// ------------ Money Movements Offline ------------ //

export async function processOfflineMoneyMovement(movement: Partial<CashMovement>, branchId: string, token: string) {
  const movementId = movement.id || generateUUID()
  const movementObj: CashMovement = {
    id: movementId,
    branchId,
    shiftId: movement.shiftId,
    type: movement.type || 'CASH_IN',
    amount: movement.amount || 0,
    reason: movement.reason || '',
    performedById: movement.performedById || '',
    createdAt: new Date().toISOString()
  }

  if (isElectron()) {
    try {
      await (window as any).ipcRenderer.invoke('db:record-money-movement', { movement: movementObj })
      await (window as any).ipcRenderer.invoke('db:enqueue-outbox', {
        item: {
          id: generateUUID(),
          branch_id: branchId,
          action_type: 'MONEY_MOVEMENT',
          endpoint: '/api/cash-movements',
          method: 'POST',
          payload: JSON.stringify({ ...movementObj, _authToken: token }),
          idempotency_key: `money-movement-${movementId}`
        }
      })
      await (window as any).ipcRenderer.invoke('sync:trigger-now')
    } catch (e) {}
  }

  return movementObj
}
