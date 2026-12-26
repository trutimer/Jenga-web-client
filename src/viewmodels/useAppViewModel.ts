import { ref, computed, watch, nextTick } from 'vue';
import type { 
  Product, 
  StoreSettings, 
  Transaction, 
  Supplier, 
  CashierShift,
  CashierPendingApproval,
  StoreResponse,
  StoreBranch,
  StoreBranchResponse,
  ContextSwitchRequest,
  ContextSwitchResponse
} from '../models/types';
import { INITIAL_PRODUCTS, INITIAL_STORE_SETTINGS, INITIAL_SUPPLIERS } from '../models/mockData';
import { api } from '../services/api';
import { cashierApprovalService } from '../services/cashierApprovalService';
import { showToast } from '../services/toastService';
import {
  isElectron,
  cacheBranchProducts,
  getCachedProductsWithMeta,
  updateCachedStock
} from '../services/offlineSalesService';
import { websocketService } from '../services/websocketService';
import { clearAuthStorage, deregisterCurrentDevice } from '../services/deviceService';
import { startDeviceLockoutListener, stopDeviceLockoutListener } from '../services/deviceLockoutListener';
import { isJwtExpired, registerSessionExpireCallback, parseJwtPayload } from '../services/authSession';
import { usePurchaseOrderCart } from '../composables/usePurchaseOrderCart';
import router from '../router';

const formatDateForInput = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const str = String(dateStr).trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(str);
  if (isNaN(d.getTime())) return str.slice(0, 10);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Check for expired token on initial evaluation
const initialToken = localStorage.getItem('accessToken');
if (initialToken && isJwtExpired(initialToken)) {
  clearAuthStorage();
}

const isInitialAuthValid = () => {
  const token = localStorage.getItem('accessToken');
  return !!token && !isJwtExpired(token);
};

const getInitialUserRole = (): string | null => {
  if (!isInitialAuthValid()) return null;

  // 1. Check stored cashierRole / role / userRole
  const storedRole = localStorage.getItem('cashierRole') || localStorage.getItem('role') || localStorage.getItem('userRole');
  if (storedRole && storedRole.trim()) {
    return storedRole.trim().toUpperCase();
  }

  // 2. Decode from JWT token claims
  const token = localStorage.getItem('accessToken');
  if (token) {
    const payload = parseJwtPayload(token);
    if (payload && payload.role) {
      const role = String(payload.role).trim().toUpperCase();
      localStorage.setItem('cashierRole', role);
      return role;
    }
  }

  return 'CASHIER';
};

const getInitialUserPermissions = (): string[] => {
  try {
    const rawStored = localStorage.getItem('userPermissions');
    if (rawStored !== null) {
      const parsed = JSON.parse(rawStored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
    const token = localStorage.getItem('accessToken');
    if (token && !isJwtExpired(token)) {
      const payload = parseJwtPayload(token);
      if (payload && Array.isArray(payload.permissions) && payload.permissions.length > 0) {
        localStorage.setItem('userPermissions', JSON.stringify(payload.permissions));
        return payload.permissions;
      }
    }
  } catch (err) {
    console.error('Failed to parse initial permissions:', err);
  }
  return [];
};

export function getStoredUserStores(): StoreResponse[] {
  try {
    const raw = localStorage.getItem('userStores');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getStoredUserBranches(): StoreBranchResponse[] {
  try {
    const raw = localStorage.getItem('userBranches');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Global shared reactive states
const user = ref<string | null>(
  isInitialAuthValid()
    ? (localStorage.getItem('cashierName') || 'User')
    : null
);
const userRole = ref<string | null>(getInitialUserRole());
const userId = ref<string | null>(localStorage.getItem('cashierId'));
const activeStoreId = ref<string | null>(localStorage.getItem('storeId'));
const activeStoreName = ref<string>(localStorage.getItem('storeName') || '');
const activeBranchId = ref<string | null>(localStorage.getItem('branchId'));
const activeBranchName = ref<string>(localStorage.getItem('branchName') || '');
const userStores = ref<StoreResponse[]>(getStoredUserStores());
const userBranches = ref<StoreBranchResponse[]>(getStoredUserBranches());
const mobileMenuOpen = ref(false);
const sidebarCollapsed = ref(false);
const products = ref<Product[]>(INITIAL_PRODUCTS);
const isFetchingProducts = ref(false);
const productsLastSyncedAt = ref<number | null>(null);
const loadedProductsCacheKey = ref<string | null>(null);
const inFlightProductsPromises = new Map<string, Promise<boolean>>();
const isFetchingSales = ref(false);
const isFetchingSuppliers = ref(false);
const settings = ref<StoreSettings>(INITIAL_STORE_SETTINGS);
const transactionsHistory = ref<Transaction[]>([]);
const lastTransaction = ref<Transaction | null>(null);
const suppliers = ref<Supplier[]>(INITIAL_SUPPLIERS);
const searchQuery = ref('');
const currentShift = ref<CashierShift | null>(null);
const cashMovementAnalytics = ref<any>(null);
const shiftSales = ref<any[]>([]);
const pendingCashierApprovals = ref<CashierPendingApproval[]>([]);
const isLoadingCashierApprovals = ref(false);
const showCashierApprovalsModal = ref(false);
const userPermissions = ref<string[]>(getInitialUserPermissions());
let inFlightPermissionsPromise: Promise<void> | null = null;
let lastPermissionsFetchTime = 0;
const PERMISSIONS_CACHE_TTL_MS = 60 * 1000; // 60s cache TTL

export const fetchCurrentUserPermissions = async (force: boolean = false): Promise<void> => {
  const currentUserId = userId.value || localStorage.getItem('cashierId') || localStorage.getItem('userId');
  const token = localStorage.getItem('accessToken');

  // Pre-populate immediately from token claims ONLY if storage has never been initialized
  if (token && localStorage.getItem('userPermissions') === null) {
    const payload = parseJwtPayload(token);
    if (payload && Array.isArray(payload.permissions)) {
      userPermissions.value = payload.permissions;
      localStorage.setItem('userPermissions', JSON.stringify(payload.permissions));
    }
  }

  if (!currentUserId || !token || isJwtExpired(token)) return;

  const now = Date.now();
  if (!force && (now - lastPermissionsFetchTime < PERMISSIONS_CACHE_TTL_MS) && userPermissions.value.length > 0) {
    return;
  }

  if (inFlightPermissionsPromise) {
    return inFlightPermissionsPromise;
  }

  inFlightPermissionsPromise = (async () => {
    try {
      const res = await api.get<any>(`/api/users/${currentUserId}/permissions`, { suppressToast: true });
      if (res && Array.isArray(res.permissions)) {
        userPermissions.value = res.permissions;
        localStorage.setItem('userPermissions', JSON.stringify(res.permissions));
        lastPermissionsFetchTime = Date.now();
      }
    } catch (err) {
      console.warn('Failed to fetch current user permissions from server:', err);
      // Fallback to token payload if server call fails and storage was never populated
      if (token && localStorage.getItem('userPermissions') === null) {
        const payload = parseJwtPayload(token);
        if (payload && Array.isArray(payload.permissions)) {
          userPermissions.value = payload.permissions;
          localStorage.setItem('userPermissions', JSON.stringify(payload.permissions));
        }
      }
    } finally {
      inFlightPermissionsPromise = null;
    }
  })();

  return inFlightPermissionsPromise;
};

// Global single-registration listeners for permissions
if (isInitialAuthValid()) {
  fetchCurrentUserPermissions().catch(() => {});
}

if (typeof window !== 'undefined') {
  window.addEventListener('focus', () => {
    if (isInitialAuthValid()) {
      fetchCurrentUserPermissions().catch(() => {});
    }
  });
}

router.afterEach(() => {
  if (isInitialAuthValid()) {
    fetchCurrentUserPermissions().catch(() => {});
  }
});

// Register session expire callback to reset user state when token expires
registerSessionExpireCallback(() => {
  user.value = null;
  userRole.value = null;
  userId.value = null;
  activeStoreId.value = null;
  activeStoreName.value = '';
  activeBranchId.value = null;
  activeBranchName.value = '';
  userStores.value = [];
  userBranches.value = [];
  userPermissions.value = [];
  mobileMenuOpen.value = false;
  currentShift.value = null;
  lastPermissionsFetchTime = 0;
  products.value = [];
  productsLastSyncedAt.value = null;
  loadedProductsCacheKey.value = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auth-context-cleared'));
  }
});

// Lockout & inactivity functions
let timeoutId: any = null;
const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];

export const lockScreen = () => {
  if (timeoutId) {
    clearTimeout(timeoutId);
    timeoutId = null;
  }
  user.value = null;
  userRole.value = null;
  userId.value = null;
  activeStoreId.value = null;
  activeStoreName.value = '';
  activeBranchId.value = null;
  activeBranchName.value = '';
  userStores.value = [];
  userBranches.value = [];
  userPermissions.value = [];
  mobileMenuOpen.value = false;
  websocketService.disconnect();
  lastPermissionsFetchTime = 0;
  products.value = [];
  productsLastSyncedAt.value = null;
  loadedProductsCacheKey.value = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auth-context-cleared'));
  }
  clearAuthStorage();
  router.push('/login');
};

const resetInactivityTimeout = () => {
  if (timeoutId) clearTimeout(timeoutId);
  timeoutId = setTimeout(() => {
    lockScreen();
  }, 5 * 60 * 1000); // 5 minutes
};

const handleActivity = () => {
  if (user.value) {
    resetInactivityTimeout();
  }
};

watch(
  user,
  (newUser) => {
    if (newUser) {
      resetInactivityTimeout();
      activityEvents.forEach((event) => {
        window.addEventListener(event, handleActivity);
      });
    } else {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    }
  },
  { immediate: true }
);

export function useAppViewModel() {
  const lowStockCount = computed(() => {
    return products.value.filter((p) => p.stock > 0 && p.minStock > 0 && p.stock <= p.minStock).length;
  });

  const fetchSettings = async () => {
    const storeId = localStorage.getItem('storeId');
    if (!storeId) return;
    try {
      const settingsData: any = await api.get(`/api/stores/${storeId}`);
      if (settingsData) {
        const branchesList = Array.isArray(settingsData.branches) ? settingsData.branches : [];
        const curBranchId = activeBranchId.value || localStorage.getItem('branchId');
        const activeBranch = (curBranchId ? branchesList.find((b: any) => b.id === curBranchId) : null) || branchesList[0] || null;

        if (activeBranch && activeBranch.name) {
          activeBranchName.value = activeBranch.name;
          localStorage.setItem('branchName', activeBranch.name);
        }

        settings.value = {
          name: settingsData.name || activeStoreName.value || localStorage.getItem('storeName') || '',
          tin: settingsData.tin || '',
          physicalAddress: settingsData.physicalAddress || activeBranch?.location || '',
          phone: settingsData.phone || activeBranch?.phone || '',
          email: settingsData.email || activeBranch?.email || '',
          currency: (settingsData.currency || 'TZS') as 'TZS' | 'USD' | 'EUR',
          timezone: settingsData.timezone || 'Africa/Dar_es_Salaam',
          enablePerpetualCogs: true,
          vatMode: settingsData.vatMode === 'EXCLUSIVE' ? 'EXCLUSIVE' : 'INCLUSIVE',
          branches: branchesList,
        };
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err);
    }
  };

  const buildProductCacheKey = (branchId: string, locationId?: string): string => {
    return locationId ? `${branchId}::loc::${locationId}` : branchId;
  };

  const mapBackendProduct = (p: any): Product => {
    let statusType: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Soon to expire' | 'Expired' = 'In Stock';
    const stockNum = Number(p.stock) || 0;
    const reorderLvl = p.reorderLevel !== undefined && p.reorderLevel !== null
      ? Number(p.reorderLevel)
      : (p.minStock !== undefined && p.minStock !== null ? Number(p.minStock) : 0);
    const formattedExpiry = formatDateForInput(p.expiryDate);
    if (formattedExpiry) {
      const exp = new Date(formattedExpiry);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const diffMs = exp.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays <= 0) {
        statusType = 'Expired';
      } else if (diffDays <= 90) {
        statusType = 'Soon to expire';
      }
    }
    if (statusType === 'In Stock') {
      if (stockNum === 0) {
        statusType = 'Out of Stock';
      } else if (reorderLvl > 0 && stockNum <= reorderLvl) {
        statusType = 'Low Stock';
      }
    }
    return {
      id: p.id,
      name: String(p.name || 'Unnamed Product'),
      barcode: p.barcode || '',
      category: p.categoryName || p.category || 'General',
      cost: Number(p.costPrice ?? p.cost) || 0,
      price: Number(p.sellingPrice ?? p.price) || 0,
      stock: stockNum,
      onHandStock: p.onHandStock !== undefined && p.onHandStock !== null ? Number(p.onHandStock) : undefined,
      reservedStock: p.reservedStock !== undefined && p.reservedStock !== null ? Number(p.reservedStock) : undefined,
      minStock: reorderLvl,
      status: statusType,
      supplier: p.supplierName || p.supplier || '',
      sku: p.sku || '',
      wholesalePrice: p.wholesalePrice ? Number(p.wholesalePrice) : undefined,
      unitOfMeasure: p.unitOfMeasure || p.UnitOfMeasure || undefined,
      expiryDate: formattedExpiry || undefined,
      wholesaleBarcode: p.wholesaleBarcode || undefined,
      conversionFactor: p.conversionFactor ? Number(p.conversionFactor) : undefined,
      categoryName: p.categoryName || p.category || 'General',
      supplierName: p.supplierName || p.supplier || '',
      isActive: p.isActive,
      purpose: p.purpose,
      catalogScope: p.catalogScope,
      totalStoreStock: p.totalStoreStock !== undefined ? Number(p.totalStoreStock) : stockNum,
      locationStock: p.locationStock !== undefined ? Number(p.locationStock) : undefined,
      storeBranchId: p.storeBranchId,
      storeId: p.storeId,
      hasBranchOverride: p.hasBranchOverride ?? false,
      storeDefaultPrice: p.storeDefaultPrice !== undefined ? Number(p.storeDefaultPrice) : undefined,
      storeDefaultWholesalePrice: p.storeDefaultWholesalePrice !== undefined ? Number(p.storeDefaultWholesalePrice) : undefined,
      hasPredefinedDiscount: !!(p.hasPredefinedDiscount || (p.discountValue && Number(p.discountValue) > 0) || (p.predefinedDiscountValue && Number(p.predefinedDiscountValue) > 0)),
      discountType: p.discountType || p.predefinedDiscountType || 'PERCENTAGE',
      discountValue: p.discountValue !== undefined && p.discountValue !== null ? Number(p.discountValue) : (p.predefinedDiscountValue !== undefined && p.predefinedDiscountValue !== null ? Number(p.predefinedDiscountValue) : undefined),
      discountRuleId: p.discountRuleId || p.predefinedDiscountRuleId || undefined,
      discountRuleName: p.discountRuleName || p.predefinedDiscountRuleName || undefined
    };
  };

  const fetchProducts = async (
    locationId?: string,
    options?: { force?: boolean; silent?: boolean }
  ): Promise<boolean> => {
    const branchId = activeBranchId.value || localStorage.getItem('branchId');
    if (!branchId || branchId === 'null' || branchId === 'undefined') return false;

    const force = Boolean(options?.force);
    const cacheKey = buildProductCacheKey(branchId, locationId);

    // Cache-First: if not forcing a network sync, serve from memory or SQLite/localStorage cache
    if (!force) {
      if (loadedProductsCacheKey.value === cacheKey && productsLastSyncedAt.value !== null) {
        return true;
      }

      try {
        const cached = await getCachedProductsWithMeta(cacheKey);
        if (cached.lastSyncedAt !== null || cached.products.length > 0) {
          products.value = cached.products.map(mapBackendProduct);
          productsLastSyncedAt.value = cached.lastSyncedAt;
          loadedProductsCacheKey.value = cacheKey;
          return true;
        }
      } catch (cacheErr) {
        console.warn('Failed to load products from local cache:', cacheErr);
      }
    }

    const existingPromise = inFlightProductsPromises.get(cacheKey);
    if (existingPromise) {
      return existingPromise;
    }

    isFetchingProducts.value = true;
    const promise = (async () => {
      try {
        const locQuery = locationId ? `&locationId=${encodeURIComponent(locationId)}` : '';
        const productsData = await api.get<any>(`/api/products?storeBranchId=${branchId}${locQuery}`, {
          suppressToast: options?.silent
        });
        const productsList: any[] = Array.isArray(productsData) ? productsData : (productsData?.content || []);

        if (Array.isArray(productsList)) {
          const mappedProducts: Product[] = productsList.map(mapBackendProduct);
          const syncedAt = await cacheBranchProducts(cacheKey, mappedProducts, true);
          const currentBranch = activeBranchId.value || localStorage.getItem('branchId');
          if (currentBranch === branchId) {
            products.value = mappedProducts;
            loadedProductsCacheKey.value = cacheKey;
            productsLastSyncedAt.value = syncedAt;
          }
          return true;
        }
        return false;
      } catch (err) {
        console.error('Failed to fetch products:', err);
        const currentBranch = activeBranchId.value || localStorage.getItem('branchId');
        if (currentBranch === branchId && products.value.length === 0) {
          try {
            const cached = await getCachedProductsWithMeta(cacheKey);
            if (cached.products.length > 0) {
              products.value = cached.products.map(mapBackendProduct);
              productsLastSyncedAt.value = cached.lastSyncedAt;
              loadedProductsCacheKey.value = cacheKey;
            }
          } catch (_) {}
        }
        return false;
      } finally {
        inFlightProductsPromises.delete(cacheKey);
        if (inFlightProductsPromises.size === 0) {
          isFetchingProducts.value = false;
        }
      }
    })();

    inFlightProductsPromises.set(cacheKey, promise);
    return promise;
  };

  const persistProductsCache = async (locationId?: string) => {
    const branchId = activeBranchId.value || localStorage.getItem('branchId');
    if (!branchId || branchId === 'null' || branchId === 'undefined') return;
    const cacheKey = loadedProductsCacheKey.value || buildProductCacheKey(branchId, locationId);
    const syncedAt = await cacheBranchProducts(cacheKey, products.value, true);
    productsLastSyncedAt.value = syncedAt;
  };


  const fetchSuppliers = async () => {
    const storeId = localStorage.getItem('storeId');
    if (!storeId || storeId === 'null' || storeId === 'undefined') return;
    isFetchingSuppliers.value = true;
    try {
      const suppliersData = await api.get<any>(`/api/suppliers?storeId=${storeId}&size=1000`);
      const suppliersList: any[] = Array.isArray(suppliersData) ? suppliersData : (suppliersData?.content || []);
      if (suppliersList && Array.isArray(suppliersList)) {
        const mappedSuppliers: Supplier[] = suppliersList.map((s) => ({
          id: s.id,
          code: s.code || (s.id ? s.id.slice(0, 6).toUpperCase() : 'SUP'),
          name: s.name,
          contactPerson: s.contactPerson || s.contact_person || '',
          phone: s.phone || '',
          email: s.email || '',
          category: s.category || 'Wholesale',
          balance: Number(s.balance) || 0,
          status: (s.status || 'Active') as 'Active' | 'Inactive',
        }));
        suppliers.value = mappedSuppliers;
      }
    } catch (err) {
      console.error('Failed to fetch suppliers:', err);
    } finally {
      isFetchingSuppliers.value = false;
    }
  };


  const fetchSalesHistory = async (startDate?: string, endDate?: string) => {
    isFetchingSales.value = true;
    try {
      let url = '/api/sales';
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      params.append('size', '1000');
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      const response = await api.get<any>(url);
      const salesData = response?.content || [];
      if (salesData) {
        const mappedSales: Transaction[] = salesData.map((s: any) => {
          const totalVal = Number(s.totalAmount) || 0;
          let method = 'Cash';
          if (s.paymentMethod === 'MOBILE' || s.paymentMethod === 'MOBILE_MONEY') {
            method = 'M-Pesa';
          } else if (s.paymentMethod === 'CARD') {
            method = 'Card';
          } else if (s.paymentMethod === 'BANK_TRANSFER' || s.paymentMethod === 'BANK' || s.paymentMethod === 'TRANSFER') {
            method = 'Bank Transfer';
          } else if (s.paymentMethod === 'CREDIT' || s.paymentMethod === 'ON_CREDIT') {
            method = 'CREDIT';
          } else if (s.paymentMethod) {
            method = s.paymentMethod;
          }

          return {
            id: s.id,
            createdAt: s.createdAt || undefined,
            storeBranchId: s.storeBranchId || undefined,
            shiftId: s.shiftId || undefined,
            date: (s.createdAt
              ? (() => {
                  const d = new Date(s.createdAt);
                  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                })()
              : (() => {
                  const d = new Date();
                  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                })()) ?? '',
            items: (s.items || []).map((item: any) => ({
              product: {
                id: item.productId,
                name: item.productName || 'Product',
                barcode: item.productBarcode || '',
                category: 'General',
                cost: Number(item.unitCost ?? item.costPrice ?? item.cost) || 0,
                price: Number(item.unitPrice) || 0,
                conversionFactor: item.conversionFactor ? Number(item.conversionFactor) : undefined,
                stock: 0,
                minStock: 10,
                status: 'In Stock' as const,
                supplier: '',
              },
              quantity: Number(item.quantity) || 1,
              discount: Number(item.discountPercent) || 0,
              subtotal: item.subtotal != null ? Number(item.subtotal) : undefined,
              profit: item.profit != null ? Number(item.profit) : undefined,
              isWholesale: Boolean(item.isWholesale ?? item.wholesale),
            })),
            subtotal: Number(s.grossAmount ?? s.subtotal) || totalVal,
            discount: Number(s.totalDiscountAmount) || 0,
            tax: s.taxAmount != null
              ? Number(s.taxAmount)
              : (s.vatMode === 'EXCLUSIVE' ? (totalVal * 0.18) / 1.18 : (totalVal * 0.18) / 1.18) || 0,
            total: totalVal,
            vatMode: s.vatMode === 'EXCLUSIVE' ? 'EXCLUSIVE' : 'INCLUSIVE',
            extraExpenseAmount: Number(s.extraExpenseAmount) || 0,
            extraExpenseNote: s.extraExpenseNote || undefined,
            grossProfit: s.grossProfit != null ? Number(s.grossProfit) : undefined,
            paymentMethod: method,
            amountReceived: totalVal,
            changeDue: 0,
            refCode: s.customerCode || (s.id ? s.id.substring(0, 8).toUpperCase() : ''),
            cashierId: s.cashierId || undefined,
            cashierName: s.cashierName || undefined,
            customerId: s.customerId || undefined,
            customerName: s.customerName || undefined,
            customerCode: s.customerCode || undefined,
            reversedById: s.reversedById || null,
            hasPendingReversal: Boolean(s.hasPendingReversal),
            pendingReversalStage: s.pendingReversalStage || null,
            status: s.status || (s.reversedById ? 'VOID' : 'PAID'),
          };
        });
        transactionsHistory.value = mappedSales;
      }
    } catch (err) {
      console.error('Failed to fetch sales history:', err);
      transactionsHistory.value = [];
    } finally {
      isFetchingSales.value = false;
    }
  };

  const fetchCurrentShift = async () => {
    if (userRole.value !== 'CASHIER') {
      currentShift.value = null;
      return;
    }
    const branchId = activeBranchId.value || localStorage.getItem('branchId') || '';
    const cashierId = localStorage.getItem('cashierId') || localStorage.getItem('userId') || '';
    try {
      const shift = await api.get<CashierShift>('/api/shifts/open', { suppressToast: true });
      if (shift && shift.status === 'OPEN') {
        currentShift.value = shift;
        if (isElectron() && branchId) {
          try { await (window as any).ipcRenderer.invoke('db:save-shift', { shift }); } catch (e) {}
        }
      } else {
        currentShift.value = null;
        if (isElectron() && branchId && cashierId && typeof navigator !== 'undefined' && navigator.onLine) {
          try { await (window as any).ipcRenderer.invoke('db:clear-active-shifts', { branchId, cashierId }); } catch (e) {}
        }
      }
    } catch (err: any) {
      console.log('No open shift found or error fetching shift:', err);
      currentShift.value = null;
    }
  };

  const openShift = async (openingCash: number) => {
    try {
      const shift = await api.post<CashierShift>('/api/shifts/open', { openingCash });
      currentShift.value = shift;
      const branchId = activeBranchId.value || localStorage.getItem('branchId') || '';
      if (isElectron() && branchId && shift) {
        try { await (window as any).ipcRenderer.invoke('db:save-shift', { shift }); } catch (e) {}
      }
      showToast('Shift opened successfully', 'success');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to open shift', 'error');
      return false;
    }
  };

  const closeShift = async (actualCash: number, notes?: string) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Internet connection is required to close register shift and log out. Please connect to the internet.', 'error');
      return false;
    }
    try {
      const shift = await api.post<CashierShift>('/api/shifts/close', { actualCash, notes });
      currentShift.value = null;
      const branchId = activeBranchId.value || localStorage.getItem('branchId') || '';
      const cashierId = localStorage.getItem('cashierId') || localStorage.getItem('userId') || '';
      if (isElectron() && branchId && cashierId) {
        try { await (window as any).ipcRenderer.invoke('db:clear-active-shifts', { branchId, cashierId }); } catch (e) {}
      }
      showToast('Shift closed successfully. Discrepancy: ' + (shift?.discrepancy || 0), 'success');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to close shift', 'error');
      return false;
    }
  };



  const fetchCashMovementAnalytics = async (date?: string) => {
    if (userRole.value !== 'CASHIER') return;
    try {
      const url = date ? `/api/cash-movements/analytics?date=${date}` : '/api/cash-movements/analytics';
      const data = await api.get<any>(url);
      cashMovementAnalytics.value = data;
    } catch (err: any) {
      console.error('Failed to fetch cash movement analytics:', err);
    }
  };

  const createCashMovement = async (type: string, amount: number, reason: string, chartOfAccountId?: string) => {
    try {
      await api.post('/api/cash-movements', { 
        type, 
        amount, 
        reason,
        chartOfAccountId: chartOfAccountId && chartOfAccountId.trim() !== '' ? chartOfAccountId : undefined
      });
      showToast('Cash movement recorded successfully', 'success');
      await fetchCashMovementAnalytics(); // Refresh analytics
      return { success: true };
    } catch (err: any) {
      showToast(err.message || 'Failed to record cash movement', 'error');
      return { success: false, error: err.message || 'Failed to record cash movement' };
    }
  };

  const updateCashMovement = async (id: string, type: string, amount: number, reason: string, chartOfAccountId?: string) => {
    try {
      await api.put(`/api/cash-movements/${id}`, { 
        type, 
        amount, 
        reason,
        chartOfAccountId: chartOfAccountId && chartOfAccountId.trim() !== '' ? chartOfAccountId : undefined
      });
      showToast('Cash movement updated successfully', 'success');
      await fetchCashMovementAnalytics(); // Refresh analytics
      return { success: true };
    } catch (err: any) {
      showToast(err.message || 'Failed to update cash movement', 'error');
      return { success: false, error: err.message || 'Failed to update cash movement' };
    }
  };

  const deleteCashMovement = async (id: string) => {
    try {
      await api.delete(`/api/cash-movements/${id}`);
      showToast('Cash movement deleted successfully', 'success');
      await fetchCashMovementAnalytics(); // Refresh analytics
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to delete cash movement', 'error');
      return false;
    }
  };

  const fetchShiftSales = async () => {
    if (userRole.value !== 'CASHIER') return;
    try {
      const data = await api.get<any[]>('/api/cashier/sales');
      shiftSales.value = data || [];
    } catch (err: any) {
      console.error('Failed to fetch shift sales:', err);
    }
  };

  const reverseTransaction = async (id: string, reason?: string) => {
    try {
      const response = await api.post(`/api/cashier/sales/${id}/reverse`, reason ? { reason } : undefined);
      showToast(response.message || 'Transaction reversed successfully', 'success');
      await fetchShiftSales(); // Refresh the list
      await fetchCurrentShift(); // Refresh shift balances
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to reverse transaction', 'error');
      return false;
    }
  };

  const reverseSaleAsSupervisor = async (id: string, reason?: string): Promise<{ success: boolean; status?: string; stage?: string; message?: string }> => {
    try {
      const response = await api.post<any>(`/api/sales/${id}/reverse`, reason ? { reason } : {});
      showToast(response?.message || 'Sale reversal processed', response?.status === 'PENDING_APPROVAL' ? 'info' : 'success');
      return {
        success: true,
        status: response?.status,
        stage: response?.stage,
        message: response?.message
      };
    } catch (err: any) {
      showToast(err.message || 'Failed to reverse transaction', 'error');
      return { success: false, message: err.message };
    }
  };

  const fetchPendingCashierApprovals = async (options?: { suppressToast?: boolean }) => {
    const token = localStorage.getItem('accessToken');
    if (!token || isJwtExpired(token)) {
      pendingCashierApprovals.value = [];
      return [];
    }
    if (userRole.value !== 'CASHIER') {
      pendingCashierApprovals.value = [];
      return [];
    }
    isLoadingCashierApprovals.value = true;
    try {
      const list = await cashierApprovalService.getPending(undefined, { suppressToast: options?.suppressToast ?? true });
      pendingCashierApprovals.value = list || [];
      return pendingCashierApprovals.value;
    } catch (err) {
      console.warn('Failed to fetch pending cashier approvals:', err);
      return pendingCashierApprovals.value;
    } finally {
      isLoadingCashierApprovals.value = false;
    }
  };

  const approveCashierApproval = async (id: string): Promise<boolean> => {
    try {
      await cashierApprovalService.approve(id);
      showToast('Approval confirmed and executed successfully', 'success');
      await fetchPendingCashierApprovals({ suppressToast: true });
      await fetchCurrentShift();
      await fetchShiftSales();
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to approve request', 'error');
      return false;
    }
  };

  const rejectCashierApproval = async (id: string, reason?: string): Promise<boolean> => {
    try {
      await cashierApprovalService.reject(id, reason);
      showToast('Request rejected', 'info');
      await fetchPendingCashierApprovals({ suppressToast: true });
      await fetchCurrentShift();
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to reject request', 'error');
      return false;
    }
  };

  const resetBranchScopedState = (newBranchId?: string | null, newStoreId?: string | null) => {
    products.value = [];
    productsLastSyncedAt.value = null;
    loadedProductsCacheKey.value = null;
    transactionsHistory.value = [];
    lastTransaction.value = null;
    try {
      sessionStorage.removeItem('jenga_last_receipt_txn');
      sessionStorage.removeItem('jenga_reports_saved_filters');
    } catch (_) {}
    cashMovementAnalytics.value = null;
    shiftSales.value = [];
    pendingCashierApprovals.value = [];
    currentShift.value = null;
    suppliers.value = [];
    usePurchaseOrderCart().syncCartToBranch(newBranchId);
    if (isElectron()) {
      try {
        (window as any).ipcRenderer?.invoke('sync:set-config', {
          branchId: newBranchId || '',
          storeId: newStoreId || activeStoreId.value || localStorage.getItem('storeId') || ''
        });
      } catch (err) {
        console.warn('Failed to update sync branch context:', err);
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('branch-context-changed', {
        detail: { branchId: newBranchId || null, storeId: newStoreId || activeStoreId.value || null }
      }));
    }
  };

  const switchContext = async (targetStoreId: string, targetBranchId?: string): Promise<boolean> => {
    try {
      const isDesktop = isElectron();
      const deviceFingerprint = isDesktop ? localStorage.getItem('deviceId') : null;
      const body: ContextSwitchRequest = {
        storeId: targetStoreId,
        branchId: targetBranchId,
        deviceId: deviceFingerprint || undefined
      };

      const res = await api.post<ContextSwitchResponse>('/api/auth/switch-context', body);
      if (!res || !res.accessToken) {
        throw new Error('Failed to switch context: Invalid response');
      }

      // 1. Update JWT Token
      localStorage.setItem('accessToken', res.accessToken);
      if (isElectron()) {
        try {
          (window as any).ipcRenderer?.invoke('sync:set-config', { token: res.accessToken });
        } catch (err) {
          console.warn('Failed to update sync token on context switch:', err);
        }
      }

      // 2. Resolve target names & store data
      const updatedUser = res.user;
      if (updatedUser) {
        if (updatedUser.storeId) {
          activeStoreId.value = updatedUser.storeId;
          localStorage.setItem('storeId', updatedUser.storeId);
        }
        if (updatedUser.branchId) {
          activeBranchId.value = updatedUser.branchId;
          localStorage.setItem('branchId', updatedUser.branchId);
        }
        if (updatedUser.role) {
          userRole.value = updatedUser.role;
          localStorage.setItem('cashierRole', updatedUser.role);
        }
        if (updatedUser.fullName) {
          user.value = updatedUser.fullName;
          localStorage.setItem('cashierName', updatedUser.fullName);
        }
        if (updatedUser.stores) {
          userStores.value = updatedUser.stores;
          localStorage.setItem('userStores', JSON.stringify(updatedUser.stores));
        }
        if (updatedUser.branches) {
          userBranches.value = updatedUser.branches;
          localStorage.setItem('userBranches', JSON.stringify(updatedUser.branches));
        }
        if (updatedUser.permissions) {
          const perms: string[] = Array.isArray(updatedUser.permissions)
            ? (updatedUser.permissions as string[])
            : Array.from(updatedUser.permissions as Iterable<string>);
          userPermissions.value = perms;
          localStorage.setItem('userPermissions', JSON.stringify(perms));
        }

        // Resolve branch name
        const matchedBranch = (updatedUser.branches || []).find(b => b.id === updatedUser.branchId)
          || (userStores.value.flatMap(s => s.branches || [])).find(b => b.id === updatedUser.branchId);
        if (matchedBranch?.name) {
          activeBranchName.value = matchedBranch.name;
          localStorage.setItem('branchName', matchedBranch.name);
        }

        // Resolve store name
        const matchedStore = (userStores.value || []).find(s => s.id === updatedUser.storeId);
        if (matchedStore?.name) {
          activeStoreName.value = matchedStore.name;
          localStorage.setItem('storeName', matchedStore.name);
        }
      }

      // 3. Clear stale branch-scoped state and reload context data
      const resolvedNewBranchId = updatedUser?.branchId || targetBranchId || activeBranchId.value || '';
      const resolvedNewStoreId = updatedUser?.storeId || targetStoreId || activeStoreId.value || '';
      resetBranchScopedState(resolvedNewBranchId, resolvedNewStoreId);
      try {
        await Promise.allSettled([
          fetchSettings(),
          fetchProducts(),
          userRole.value === 'CASHIER' ? fetchCurrentShift() : Promise.resolve()
        ]);
      } catch (prefetchErr) {
        console.warn('Post-switch prefetch non-critical warning:', prefetchErr);
      }

      return true;
    } catch (err: any) {
      console.error('Context switch error:', err);
      throw err;
    }
  };

  const setActiveBranch = async (branchId: string, branchName?: string) => {
    const currentStoreId = activeStoreId.value || localStorage.getItem('storeId');
    if (currentStoreId) {
      try {
        await switchContext(currentStoreId, branchId);
        return;
      } catch (e) {
        console.warn('switchContext failed, falling back to local branch update:', e);
      }
    }
    localStorage.setItem('branchId', branchId);
    activeBranchId.value = branchId;
    if (branchName) {
      localStorage.setItem('branchName', branchName);
      activeBranchName.value = branchName;
    }
    resetBranchScopedState(branchId, currentStoreId);
    await fetchSettings();
    await fetchProducts();
  };

  const hasPermission = (code: string): boolean => {
    const currentRole = (userRole.value || getInitialUserRole() || '').toUpperCase();
    if (currentRole === 'SUPER_ADMIN' || currentRole === 'ADMIN') {
      return true;
    }
    if (currentRole === 'CASHIER' && (code === 'pos:checkout' || code === 'POS_CHECKOUT')) {
      return true;
    }
    if (currentRole === 'MANAGER' && (code === 'reports:export' || code === 'REPORTS_EXPORT')) {
      return true;
    }
    if (!code) {
      return false;
    }
    let perms = userPermissions.value;
    if (perms.length === 0) {
      perms = getInitialUserPermissions();
      if (perms.length > 0) {
        userPermissions.value = perms;
      }
    }
    if (perms.length === 0) {
      return false;
    }
    const target = code.toLowerCase().trim();
    const targetNormalized = target.replace(/_/g, ':');
    return perms.some((p) => {
      const perm = p.toLowerCase().trim();
      const permNormalized = perm.replace(/_/g, ':');
      return (
        perm === target ||
        permNormalized === targetNormalized ||
        perm === '*' ||
        permNormalized === '*' ||
        permNormalized === targetNormalized.split(':')[0] + ':*'
      );
    });
  };

  const hasCategoryAccess = (category: string): boolean => {
    const currentRole = (userRole.value || getInitialUserRole() || '').toUpperCase();
    if (currentRole === 'SUPER_ADMIN' || currentRole === 'ADMIN') {
      return true;
    }
    const cat = category.toLowerCase();
    if (cat === 'pos' || cat === 'checkout') {
      return hasPermission('pos:checkout');
    }
    let perms = userPermissions.value;
    if (perms.length === 0) {
      perms = getInitialUserPermissions();
    }
    return perms.some((p) => p.toLowerCase().startsWith(cat + ':'));
  };

  const refreshUserStores = async (): Promise<StoreResponse[]> => {
    // 1. Re-read from localStorage
    userStores.value = getStoredUserStores();
    userBranches.value = getStoredUserBranches();

    // 2. Fetch fresh user profile from API if userStores is still missing or has 1 store
    const currentUserId = userId.value || localStorage.getItem('cashierId') || localStorage.getItem('userId');
    if (currentUserId && userStores.value.length <= 1) {
      try {
        const profile = await api.get<any>(`/api/users/${currentUserId}`, { suppressToast: true });
        if (profile && Array.isArray(profile.stores) && profile.stores.length > 0) {
          userStores.value = profile.stores;
          localStorage.setItem('userStores', JSON.stringify(profile.stores));
        }
        if (profile && Array.isArray(profile.branches) && profile.branches.length > 0) {
          userBranches.value = profile.branches;
          localStorage.setItem('userBranches', JSON.stringify(profile.branches));
        }
      } catch (_) {
        // Silently continue with existing cached stores
      }
    }

    // Auto-resolve store name if missing
    if (!activeStoreName.value && activeStoreId.value && userStores.value.length > 0) {
      const match = userStores.value.find(s => s.id === activeStoreId.value);
      if (match?.name) {
        activeStoreName.value = match.name;
        localStorage.setItem('storeName', match.name);
      }
    }

    return userStores.value;
  };

  const handleLogin = (name: string, resolvedBranchId: string | null) => {
    activeBranchId.value = resolvedBranchId;
    user.value = name;
    userRole.value = localStorage.getItem('cashierRole') || 'CASHIER';
    userId.value = localStorage.getItem('cashierId');
    activeStoreId.value = localStorage.getItem('storeId');
    activeStoreName.value = localStorage.getItem('storeName') || '';
    activeBranchName.value = localStorage.getItem('branchName') || '';
    userStores.value = getStoredUserStores();
    userBranches.value = getStoredUserBranches();

    if (!activeStoreId.value && userStores.value.length > 0 && userStores.value[0]?.id) {
      activeStoreId.value = userStores.value[0].id;
      localStorage.setItem('storeId', userStores.value[0].id);
    }
    if (!activeStoreName.value && activeStoreId.value && userStores.value.length > 0) {
      const match = userStores.value.find(s => s.id === activeStoreId.value);
      if (match?.name) {
        activeStoreName.value = match.name;
        localStorage.setItem('storeName', match.name);
      }
    }

    fetchCurrentUserPermissions(true);
    if (userRole.value === 'CASHIER') {
      fetchCurrentShift();
    }
    startDeviceLockoutListener();
    nextTick(() => {
      const hasMultiStores = userStores.value && userStores.value.length > 1;
      const currentStore = userStores.value.find(s => s.id === activeStoreId.value);
      const branchesCount = (userBranches.value && userBranches.value.length) || (currentStore?.branches?.length || 0);
      const hasMultiBranches = branchesCount > 1;

      if (hasMultiStores || hasMultiBranches || (userRole.value === 'ADMIN' && (!resolvedBranchId || resolvedBranchId === ''))) {
        router.push('/select-branch');
      } else if (userRole.value === 'CASHIER') {
        router.push('/checkout');
      } else {
        router.push('/dashboard');
      }
    });
  };

  const handleLogout = () => {
    // Note: Active shifts persist across sessions and are strictly closed only via closeShift.
    stopDeviceLockoutListener();
    deregisterCurrentDevice().catch(() => {});
    websocketService.disconnect();
    if (isElectron()) {
      try {
        (window as any).ipcRenderer?.invoke('sync:set-config', { token: '' });
      } catch (_) {}
    }
    user.value = null;
    userRole.value = null;
    userId.value = null;
    activeStoreId.value = null;
    activeStoreName.value = '';
    activeBranchId.value = null;
    activeBranchName.value = '';
    userStores.value = [];
    userBranches.value = [];
    mobileMenuOpen.value = false;
    currentShift.value = null;
    userPermissions.value = [];
    lastPermissionsFetchTime = 0;
    const forgetPhone = sessionStorage.getItem('forgetPhoneOnLogout') === 'true';
    clearAuthStorage();
    if (forgetPhone) {
      localStorage.removeItem('lastPhone');
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth-context-cleared'));
    }
    router.push('/login');
  };

  const handleUpdateSettings = async (newSettings: StoreSettings) => {
    settings.value = newSettings;
    const storeId = localStorage.getItem('storeId');
    if (!storeId) return;

    try {
      await api.put(`/api/stores/${storeId}`, {
        name: newSettings.name,
        tin: newSettings.tin,
        physicalAddress: newSettings.physicalAddress,
        phone: newSettings.phone,
        email: newSettings.email,
        currency: newSettings.currency,
        timezone: newSettings.timezone,
        enablePerpetualCogs: true,
        vatMode: newSettings.vatMode || 'INCLUSIVE',
      });
      activeStoreName.value = newSettings.name;
      localStorage.setItem('storeName', newSettings.name);
    } catch (err) {
      console.error('Failed to update store settings in backend:', err);
      throw err;
    }
  };

  const updateBranchDetails = async (branchId: string, branchData: Partial<StoreBranch>): Promise<StoreBranchResponse> => {
    const updated = await api.put<StoreBranchResponse>(`/api/branches/${branchId}`, branchData);
    
    // If updating current active branch
    if (branchId === activeBranchId.value || branchId === localStorage.getItem('branchId')) {
      if (updated.name) {
        activeBranchName.value = updated.name;
        localStorage.setItem('branchName', updated.name);
      }
    }

    // Update in userBranches
    if (Array.isArray(userBranches.value)) {
      const idx = userBranches.value.findIndex(b => b.id === branchId);
      if (idx !== -1) {
        userBranches.value[idx] = { ...userBranches.value[idx], ...updated };
        localStorage.setItem('userBranches', JSON.stringify(userBranches.value));
      }
    }

    // Update in settings.branches
    if (settings.value && (settings.value as any).branches) {
      const bIdx = (settings.value as any).branches.findIndex((b: any) => b.id === branchId);
      if (bIdx !== -1) {
        (settings.value as any).branches[bIdx] = { ...(settings.value as any).branches[bIdx], ...updated };
      }
    }

    return updated;
  };

  const toggleCogs = async (_enabled?: boolean) => {
    // Perpetual real-time COGS is standard and enabled by default for all stores across Jenga
    settings.value = {
      ...settings.value,
      enablePerpetualCogs: true,
    };
    return { enablePerpetualCogs: true };
  };

  const handleTransactionCompleted = async (txn: Transaction) => {
    const storeId = activeStoreId.value || localStorage.getItem('storeId');
    const cashierId = localStorage.getItem('cashierId');
    const branchId = activeBranchId.value || localStorage.getItem('branchId');

    if (!storeId || !cashierId || !branchId) {
      showToast('Error: Active session credentials not found. Please log in again.', 'error');
      return;
    }

    if (userRole.value === 'CASHIER' && (!currentShift.value || currentShift.value.status !== 'OPEN')) {
      showToast('Error: You must have an active open register shift to process sales. Please open your shift first.', 'error');
      return;
    }

    let pm: 'CASH' | 'CARD' | 'MOBILE' | 'CREDIT' | 'BANK_TRANSFER' = 'CASH';
    if (txn.paymentMethod === 'Card') pm = 'CARD';
    else if (txn.paymentMethod === 'M-Pesa') pm = 'MOBILE';
    else if (txn.paymentMethod === 'Bank Transfer' || txn.paymentMethod === 'BANK_TRANSFER') pm = 'BANK_TRANSFER';
    else if (txn.paymentMethod === 'On Credit' || txn.paymentMethod === 'CREDIT') pm = 'CREDIT';

    const items = txn.items.map((item) => {
      const activePrice = (item.isWholesale && item.product.wholesalePrice !== undefined && item.product.wholesalePrice !== null)
        ? item.product.wholesalePrice
        : item.product.price;
      let discountPercent = item.discountPercent ?? 0;
      let discountAmount = item.discountAmount ?? item.discount ?? 0;
      if (item.discountType === 'FIXED_AMOUNT') {
        const lineGross = activePrice * item.quantity;
        if (item.hasPredefinedDiscount) {
          discountAmount = Math.min(activePrice, Math.max(0, item.discount || 0));
          discountPercent = activePrice > 0 ? (discountAmount / activePrice) * 100 : 0;
        } else {
          const fixedTotal = item.discountAmount ?? ((item.discount || 0) * item.quantity);
          discountAmount = Math.min(lineGross, Math.max(0, fixedTotal));
          discountPercent = lineGross > 0 ? (discountAmount / lineGross) * 100 : 0;
        }
      } else if (item.discountPercent !== undefined && item.discountPercent > 0) {
        discountPercent = item.discountPercent;
        discountAmount = (activePrice * discountPercent) / 100;
      } else if (item.discount > 0 && activePrice > 0) {
        discountPercent = (item.discount / activePrice) * 100;
      }

      return {
        productId: item.product.id,
        quantity: item.quantity,
        unitPrice: activePrice,
        discountType: item.discountType === 'FIXED_AMOUNT' ? 'FIXED' : (item.discountType || 'PERCENTAGE'),
        discountPercent: Number(discountPercent.toFixed(2)),
        discountAmount: Number(discountAmount.toFixed(2)),
        isWholesale: item.isWholesale ?? false
      };
    });

    try {
      const normalizedCartDiscountType = txn.cartDiscountType === 'FIXED_AMOUNT' ? 'FIXED' : (txn.cartDiscountType || 'NONE');
      const payload: any = {
        storeBranchId: branchId,
        cashierId,
        paymentMethod: pm,
        customerId: txn.customerId || undefined,
        cartDiscountType: normalizedCartDiscountType,
        cartDiscountRate: txn.cartDiscountRate || 0,
        discountReason: txn.discountReason || undefined,
        extraExpenseAmount: txn.extraExpenseAmount && txn.extraExpenseAmount > 0 ? txn.extraExpenseAmount : 0,
        extraExpenseNote: txn.extraExpenseAmount && txn.extraExpenseAmount > 0 ? txn.extraExpenseNote : undefined,
        extraExpenseAccountId: txn.extraExpenseAmount && txn.extraExpenseAmount > 0 && txn.extraExpenseAccountId ? txn.extraExpenseAccountId : undefined,
        items,
      };

      if (txn.supervisorAuth) {
        payload.supervisorAuth = txn.supervisorAuth;
      }

      const requiresOnlineVerification = Boolean(txn.supervisorAuth || txn.requiresSupervisorApproval);
      const createdSale = await api.post<any>('/api/sales', payload, {
        requireOnline: requiresOnlineVerification,
        suppressToast: requiresOnlineVerification
      });

      const applyLocalSaleStockDeduction = async (skipStorageUpdate: boolean) => {
        for (const item of txn.items) {
          const prodId = item.product?.id;
          if (!prodId) continue;
          const conv = Number(item.product.conversionFactor) > 1 ? Number(item.product.conversionFactor) : 1;
          const qtyToDeduct = (item.isWholesale && conv > 1) ? (item.quantity * conv) : item.quantity;

          const idx = products.value.findIndex(p => p.id === prodId);
          if (idx !== -1 && products.value[idx]) {
            const target = products.value[idx]!;
            const nextStock = Math.max(0, (Number(target.stock) || 0) - qtyToDeduct);
            target.stock = nextStock;
            if (target.totalStoreStock !== undefined) {
              target.totalStoreStock = Math.max(0, (Number(target.totalStoreStock) || 0) - qtyToDeduct);
            }
            if (target.status !== 'Expired' && target.status !== 'Soon to expire') {
              target.status = nextStock === 0
                ? 'Out of Stock'
                : (target.minStock > 0 && nextStock <= target.minStock ? 'Low Stock' : 'In Stock');
            }
          }

          if (!skipStorageUpdate) {
            updateCachedStock(branchId, prodId, qtyToDeduct).catch(() => {});
            if (loadedProductsCacheKey.value && loadedProductsCacheKey.value !== branchId) {
              updateCachedStock(loadedProductsCacheKey.value, prodId, qtyToDeduct).catch(() => {});
            }
          }
        }
      };

      // Check if parked for Maker-Checker approval
      if (createdSale && createdSale.status === 'PENDING_APPROVAL') {
        await applyLocalSaleStockDeduction(false);
        showToast(createdSale.message || `Sale parked for Store Manager approval (Req #${createdSale.requestNumber || createdSale.saleId?.slice(0, 8)}). Stock held.`, 'info');
        return { parked: true, ...createdSale };
      }

      // Deduct sold quantities locally in memory & cache instead of re-fetching GET /api/products
      await applyLocalSaleStockDeduction(Boolean(createdSale?.offlineSaved));

      // Non-blocking background refetches for sales/shift state
      fetchSalesHistory().catch(() => {});
      fetchCurrentShift().catch(() => {});

      const receiptTxn: Transaction = {
        id: createdSale.id,
        date: createdSale.createdAt
          ? new Date(createdSale.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })
          : txn.date,
        items: txn.items,
        subtotal: Number(createdSale.grossAmount || createdSale.totalAmount) || txn.subtotal,
        discount: Number(createdSale.totalDiscountAmount) || txn.discount,
        tax: createdSale.taxAmount != null ? Number(createdSale.taxAmount) : txn.tax,
        total: Number(createdSale.totalAmount) || txn.total,
        vatMode: createdSale.vatMode === 'EXCLUSIVE' ? 'EXCLUSIVE' : (txn.vatMode || settings.value.vatMode || 'INCLUSIVE'),
        extraExpenseAmount: createdSale.extraExpenseAmount != null ? Number(createdSale.extraExpenseAmount) : (txn.extraExpenseAmount || 0),
        extraExpenseNote: createdSale.extraExpenseNote || txn.extraExpenseNote,
        paymentMethod: txn.paymentMethod,
        amountReceived: txn.amountReceived,
        changeDue: txn.changeDue,
        refCode: txn.refCode || createdSale.id.slice(0, 8).toUpperCase(),
      };

      lastTransaction.value = receiptTxn;
      try {
        sessionStorage.setItem('jenga_last_receipt_txn', JSON.stringify(receiptTxn));
      } catch (_) {}
      router.push('/receipt');
      return { success: true, sale: createdSale };
    } catch (err: any) {
      const isOnlineAuthSale = Boolean(txn.supervisorAuth || txn.requiresSupervisorApproval);
      showToast(
        isOnlineAuthSale ? (err.message || 'Supervisor authorization failed') : ('Failed to save transaction to backend: ' + (err.message || err)),
        'error'
      );
      throw err;
    }
  };

  return {
    user,
    userRole,
    userId,
    activeStoreId,
    activeStoreName,
    activeBranchId,
    activeBranchName,
    userStores,
    userBranches,
    refreshUserStores,
    switchContext,
    mobileMenuOpen,
    sidebarCollapsed,
    products,
    isFetchingProducts,
    productsLastSyncedAt,
    isFetchingSales,
    isFetchingSuppliers,
    settings,
    transactionsHistory,
    lastTransaction,
    suppliers,
    searchQuery,
    lowStockCount,
    currentShift,
    setActiveBranch,
    handleLogin,
    handleLogout,
    lockScreen,
    updateSettings: handleUpdateSettings,
    updateBranchDetails,
    toggleCogs,
    handleTransactionCompleted,
    fetchSettings,
    fetchProducts,
    persistProductsCache,
    fetchSuppliers,
    fetchSalesHistory,
    fetchCurrentShift,
    openShift,
    closeShift,
    cashMovementAnalytics,
    fetchCashMovementAnalytics,
    createCashMovement,
    updateCashMovement,
    deleteCashMovement,
    shiftSales,
    fetchShiftSales,
    userPermissions,
    fetchCurrentUserPermissions,
    hasPermission,
    hasCategoryAccess,
    reverseTransaction,
    reverseSaleAsSupervisor,
    pendingCashierApprovals,
    isLoadingCashierApprovals,
    showCashierApprovalsModal,
    fetchPendingCashierApprovals,
    approveCashierApproval,
    rejectCashierApproval,
  };
}
