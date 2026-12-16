import { showToast } from './toastService';
import { isJwtExpired, handleSessionExpired, handleDeviceLockout } from './authSession';
import {
  isElectron,
  getCachedBranchProducts,
  getCachedPaginatedProducts,
  cacheBranchCustomers,
  getCachedBranchCustomers,
  processOfflineSale,
  processOfflineOpenShift,
  processOfflineCloseShift,
  processOfflineMoneyMovement,
  cacheAuthCredentials,
  getCachedAuth
} from './offlineSalesService';
import { generateSalt, hashPasswordWithSalt } from '@/utils/cryptoAuth';

export const BASE_URL = (import.meta.env.VITE_API_URL as string) || (import.meta.env.PROD ? 'https://jenga-api.sintax.tz' : 'http://localhost:9090');

export interface ApiOptions extends RequestInit {
  suppressToast?: boolean;
  requireOnline?: boolean;
}

// Sync Base URL & context configuration to Electron Main Process background sync worker
if (isElectron()) {
  try {
    const rawToken = localStorage.getItem('accessToken') || '';
    const token = !isJwtExpired(rawToken) ? rawToken : '';
    const branchId = localStorage.getItem('branchId') || '';
    const storeId = localStorage.getItem('storeId') || '';
    (window as any).ipcRenderer.invoke('sync:set-config', { apiBaseUrl: BASE_URL, token, branchId, storeId });
  } catch (err) {
    console.error('Failed to configure sync worker:', err);
  }
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const token = localStorage.getItem('accessToken');
  const headers = new Headers(options.headers);

  if (isElectron()) {
    headers.set('X-Client-Platform', 'desktop-electron');
  }

  // Pre-flight check: If token exists but is expired, intercept before network request
  const isAuthEndpoint = endpoint.includes('/api/auth/login') || endpoint.includes('/api/auth/2fa/verify-login');
  if (token && !isAuthEndpoint && isJwtExpired(token)) {
    handleSessionExpired();
    const expErr: any = new Error('Session expired');
    expErr.status = 401;
    throw expErr;
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
    if (isElectron()) {
      (window as any).ipcRenderer.invoke('sync:set-config', { token });
    }
  }

  // Set default Content-Type to application/json if there is a body and it is not already set
  if (options.body && !headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  let finalEndpoint = endpoint;
  const isAuthRoute = finalEndpoint.startsWith('/api/auth');
  const storeId = localStorage.getItem('storeId');
  const branchId = localStorage.getItem('branchId');

  if (!isAuthRoute) {
    if (storeId && storeId !== 'null' && storeId !== 'undefined' && storeId.trim() !== '') {
      if (!headers.has('X-Store-Id')) {
        headers.set('X-Store-Id', storeId);
      }
    }

    if (branchId && branchId !== 'null' && branchId !== 'undefined' && branchId.trim() !== '') {
      headers.set('X-Branch-Id', branchId);
      headers.set('X-Store-Branch-Id', branchId);
      if (!finalEndpoint.includes('storeBranchId=') && !finalEndpoint.includes('branchId=')) {
        // Exclude store-wide list endpoints (strip query string before checking path suffix)
        const endpointPath = finalEndpoint.split('?')[0] || '';
        if (!endpointPath.endsWith('/branches') && !endpointPath.startsWith('/api/devices')) {
          const separator = finalEndpoint.includes('?') ? '&' : '?';
          finalEndpoint += `${separator}storeBranchId=${encodeURIComponent(branchId)}&branchId=${encodeURIComponent(branchId)}`;
        }
      }
    }
  }

  const method = (options.method || 'GET').toUpperCase();
  const isSalePost = method === 'POST' && (endpoint === '/api/sales' || endpoint === '/api/v1/sales') && !endpoint.includes('/reverse');
  let parsedBodyObj: any = null;
  if (isSalePost && options.body && typeof options.body === 'string') {
    try {
      parsedBodyObj = JSON.parse(options.body);
    } catch (_) {}
  }
  const requiresOnlineSale = Boolean(options.requireOnline || (isSalePost && parsedBodyObj?.supervisorAuth));

  // ------------ 1MS LOCAL-FIRST DESKTOP INTERCEPTORS ------------ //
  if (isElectron() && branchId) {

    // A. Process normal POS Checkout Sales POST locally first in 0ms (Local-First Sync Architecture),
    //    but NEVER intercept sales that require supervisor PIN or remote approval.
    if (isSalePost && !requiresOnlineSale) {
      console.log('[Local-First API] Processing POS sale locally in 0ms...');
      const bodyObj = parsedBodyObj || (options.body ? JSON.parse(options.body as string) : {});
      const offlineRes = await processOfflineSale(bodyObj, branchId, token || '');
      return offlineRes as any;
    }

    // B. Instant 0ms Offline Shortcut for any endpoint if network is disconnected
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (requiresOnlineSale) {
        const msg = 'Internet connection is required to verify supervisor PIN or submit discount approval.';
        if (!options.suppressToast) showToast(msg, 'error');
        throw new Error(msg);
      }
      return handleOfflineFallback<T>(endpoint, options, branchId, token);
    }
  }

  // Network request timeout for Electron mode (60 seconds for large product catalogues on WAN internet APIs)
  const controller = new AbortController();
  const timeoutId = isElectron() ? setTimeout(() => controller.abort(), 60000) : null;


  const mergedSignal = options.signal || controller.signal;

  try {
    const response = await fetch(`${BASE_URL}${finalEndpoint}`, {
      ...options,
      headers,
      signal: mergedSignal
    });

    if (timeoutId) clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = errorText;
      let parsed: any = null;
      try {
        parsed = JSON.parse(errorText);
        if (parsed) {
          if (typeof parsed.error === 'string' && parsed.error.trim() !== '' && parsed.error !== 'Bad Request' && parsed.error !== 'Internal Server Error') {
            errorMessage = parsed.error;
          } else if (typeof parsed.message === 'string' && parsed.message.trim() !== '') {
            errorMessage = parsed.message;
          } else if (parsed.errors && Array.isArray(parsed.errors) && parsed.errors.length > 0) {
            const firstErr = parsed.errors[0];
            errorMessage = typeof firstErr === 'string' ? firstErr : (firstErr.defaultMessage || firstErr.message || JSON.stringify(firstErr));
          } else if (typeof parsed.error === 'string') {
            errorMessage = parsed.error;
          }
        }
      } catch {
        if (!errorMessage) {
          errorMessage = `Request failed with status ${response.status}`;
        }
      }
      // Intercept 401 Unauthorized (Expired or invalid token)
      if (response.status === 401 && !isAuthEndpoint) {
        handleSessionExpired();
        const apiErr: any = new Error('Session expired');
        apiErr.status = 401;
        apiErr.data = parsed;
        apiErr.response = parsed;
        throw apiErr;
      }

      // Intercept 403/423 Device Deactivated / Locked enforcement
      const errCode = String(parsed?.error || parsed?.code || '').toUpperCase();
      const isDeviceLockedResp =
        (response.status === 403 || response.status === 423) &&
        (errCode === 'DEVICE_LOCKED' ||
          errCode === 'DEVICE_DEACTIVATED' ||
          parsed?.deviceLocked === true ||
          parsed?.locked === true);
      if (isDeviceLockedResp && !isAuthEndpoint) {
        await handleDeviceLockout({
          reason: parsed?.reason || parsed?.deactivationReason,
          message: errorMessage,
          deactivatedByName: parsed?.deactivatedByName,
          lockedAt: parsed?.deactivatedAt || new Date().toISOString(),
          keepShiftOpen: true
        });
        const apiErr: any = new Error(errorMessage || 'Device is locked');
        apiErr.status = response.status;
        apiErr.data = parsed;
        apiErr.response = parsed;
        throw apiErr;
      }

      // Clear local SQLite active shift if server returns 404 on shift check
      if (response.status === 404 && (endpoint.includes('/shifts') || endpoint.includes('/cashier-shifts'))) {
        if (isElectron() && branchId) {
          const cashierId = localStorage.getItem('userId') || localStorage.getItem('cashierId') || '';
          if (cashierId) {
            try {
              (window as any).ipcRenderer?.invoke('db:clear-active-shifts', { branchId, cashierId });
            } catch (_) {}
          }
        }
      }

      if (!options.suppressToast) {
        showToast(errorMessage, 'error');
      }
      const apiErr: any = new Error(errorMessage);
      apiErr.status = response.status;
      apiErr.data = parsed;
      apiErr.response = parsed;
      throw apiErr;
    }

    if (response.status === 204) {
      return null as any;
    }

    const data = await response.json();

    // Cache customers / active shift in SQLite when online in Electron
    // (Products catalog caching is managed authoritatively by useAppViewModel)
    if (isElectron() && branchId) {
      const cashierId = localStorage.getItem('userId') || localStorage.getItem('cashierId') || '';
      if (method === 'GET') {
        if (endpoint.includes('/customers')) {
          const custs = Array.isArray(data) ? data : data?.content || [];
          if (custs.length > 0) cacheBranchCustomers(branchId, custs);
        } else if (endpoint.includes('/shifts') || endpoint.includes('/cashier-shifts')) {
          if (data && data.status === 'OPEN') {
            (window as any).ipcRenderer.invoke('db:save-shift', { shift: data });
          } else if (cashierId && typeof navigator !== 'undefined' && navigator.onLine) {
            (window as any).ipcRenderer.invoke('db:clear-active-shifts', { branchId, cashierId });
          }
        }
      } else if (method === 'POST') {
        if ((endpoint.includes('/shifts') || endpoint.includes('/cashier-shifts')) && endpoint.includes('open') && data && data.status === 'OPEN') {
          (window as any).ipcRenderer.invoke('db:save-shift', { shift: data });
        } else if ((endpoint.includes('/shifts') || endpoint.includes('/cashier-shifts')) && endpoint.includes('close') && cashierId) {
          (window as any).ipcRenderer.invoke('db:clear-active-shifts', { branchId, cashierId });
        }
      }
    }

    // Cache successful auth response with salted password hash (Cashiers only)
    if (isElectron() && endpoint.includes('/auth/login') && data?.user && data?.accessToken) {
      const userRole = (data.user.role || '').toUpperCase();
      if (userRole === 'CASHIER') {
        const effectiveBranchId = branchId || data.user.branchId || data.user.storeBranchId || data.branchId || '';
        try {
          const bodyObj = options.body ? JSON.parse(options.body as string) : {};
          if (bodyObj.password) {
            const salt = generateSalt();
            hashPasswordWithSalt(bodyObj.password, salt).then((hash) => {
              cacheAuthCredentials(data.user, data.accessToken, effectiveBranchId, hash, salt);
            }).catch((err) => {
              console.error('Failed to hash password for offline caching:', err);
            });
          }
        } catch (_) {}
      }
    }

    return data as T;
  } catch (err: any) {
    if (timeoutId) clearTimeout(timeoutId);

    // If Network Error or Abort occurs in Electron Desktop mode, handle offline fallback
    // (unless the sale requires online supervisor verification/approval)
    if (isElectron() && (err?.name === 'AbortError' || err instanceof TypeError || err.message?.includes('fetch') || err.message?.includes('NetworkError') || err.message?.includes('Failed to fetch') || err.message?.includes('aborted'))) {
      if (requiresOnlineSale) {
        const msg = 'Unable to reach server to verify supervisor authorization. Please check your connection and try again.';
        if (!options.suppressToast) showToast(msg, 'error');
        throw new Error(msg);
      }
      return handleOfflineFallback<T>(endpoint, options, branchId, token);
    }

    throw err;
  }
}

async function handleOfflineFallback<T>(
  endpoint: string,
  options: ApiOptions,
  branchId: string | null,
  token: string | null
): Promise<T> {
  const isGet = !options.method || options.method === 'GET';
  const isPost = options.method === 'POST';
  const bodyObj = options.body ? (typeof options.body === 'string' ? JSON.parse(options.body) : options.body) : {};

  // =========================================================================
  // 1. OFFLINE AUTHENTICATION FALLBACK (STRICTLY CASHIERS ONLY)
  // Handled BEFORE any branchId requirement because offline login resolves branchId!
  // =========================================================================
  if (isPost && endpoint.includes('/auth/login') && (bodyObj.username || bodyObj.phone)) {
    // Strictly block offline cashier authentication if this device has been deactivated/locked
    let isLockedLocally = localStorage.getItem('deviceLocked') === 'true';
    if (!isLockedLocally && isElectron()) {
      try {
        const lockState = await (window as any).ipcRenderer?.invoke('device:get-lock-state');
        if (lockState?.locked) {
          isLockedLocally = true;
          localStorage.setItem('deviceLocked', 'true');
          if (lockState.info) {
            localStorage.setItem('deviceLockInfo', JSON.stringify(lockState.info));
          }
        }
      } catch (_) {}
    }
    if (isLockedLocally) {
      const lockMsg = 'This terminal has been deactivated and locked by an administrator. Cashiers cannot sign in until it is reactivated.';
      showToast(lockMsg, 'error');
      throw new Error(lockMsg);
    }

    console.log('[Offline API] Attempting offline authentication fallback for cashier...');
    const identifier = bodyObj.phone || bodyObj.username || '';
    const inputPassword = bodyObj.password || '';

    if (!inputPassword) {
      showToast('Password is required for offline sign in', 'error');
      throw new Error('Password is required for offline sign in');
    }

    // Query cached auth credentials from local SQLite
    const cached = await getCachedAuth(identifier, branchId);
    if (!cached || !cached.user || !cached.passwordHash || !cached.passwordSalt) {
      showToast('No cached credentials found on this device. Please connect to the internet to sign in first.', 'error');
      throw new Error('No cached credentials found for offline login');
    }

    // Strict Role Restriction: Cashiers Only!
    const role = (cached.user.role || '').toUpperCase();
    if (role !== 'CASHIER') {
      showToast('Offline login is only permitted for Cashiers. Store Admins and Managers must connect to the internet.', 'error');
      throw new Error('Offline login is only permitted for Cashiers. Store Admins and Managers must connect to the internet.');
    }

    // Verify salted password hash
    const computedHash = await hashPasswordWithSalt(inputPassword, cached.passwordSalt);
    if (computedHash !== cached.passwordHash) {
      showToast('Invalid phone number or password', 'error');
      throw new Error('Invalid phone number or password');
    }

    // Resolve branch ID from cached auth or user model
    const resolvedBranchId = branchId || cached.branchId || cached.user.branchId || cached.user.storeBranchId || '';

    // Check if cashier has an open shift cached in local SQLite
    const cachedShift = await (window as any).ipcRenderer.invoke('db:get-active-shift', {
      branchId: resolvedBranchId,
      cashierId: cached.user.id
    });

    if (!cachedShift || cachedShift.status !== 'OPEN') {
      showToast('Internet connection is required to open a register shift. Offline login requires an existing open shift.', 'error');
      throw new Error('No active open shift found for this cashier. Internet connection is required to open a register shift.');
    }

    // Ensure effective branchId is persisted in localStorage for subsequent offline requests
    const effectiveBranchId = resolvedBranchId || cachedShift.branchId || '';
    if (effectiveBranchId) {
      localStorage.setItem('branchId', effectiveBranchId);
      if (cached.user) {
        cached.user.branchId = effectiveBranchId;
      }
    }
    if (cached.user && !cached.user.storeId && cachedShift.storeId) {
      cached.user.storeId = cachedShift.storeId;
    }

    showToast('Offline Mode: Cashier authenticated successfully', 'success');
    return {
      user: cached.user,
      accessToken: cached.token,
      tokenType: 'Bearer',
      offline: true,
      branchId: effectiveBranchId
    } as any;
  }

  // =========================================================================
  // For all subsequent offline operations (sales, catalog, shifts), branchId IS required
  // =========================================================================
  const activeBranchId = branchId || localStorage.getItem('branchId');
  if (!activeBranchId || activeBranchId === 'null' || activeBranchId === 'undefined') {
    throw new Error('No active store branch ID selected for offline operation');
  }

  // 2. Offline GET Fallbacks
  if (isGet) {
    if (endpoint.includes('/products')) {
      console.log('[Offline API] Querying products from local SQLite...');
      const urlObj = new URL(endpoint.startsWith('http') ? endpoint : `http://dummy.local${endpoint}`);
      if (!endpoint.includes('page=') && !endpoint.includes('size=')) {
        const allProds = await getCachedBranchProducts(activeBranchId);
        return allProds as any;
      }
      const page = parseInt(urlObj.searchParams.get('page') || '0', 10);
      const size = parseInt(urlObj.searchParams.get('size') || '50', 10);
      const search = urlObj.searchParams.get('search') || urlObj.searchParams.get('query') || '';

      const paginatedRes = await getCachedPaginatedProducts(activeBranchId, page, size, search);
      return paginatedRes as any;
    }

    if (endpoint.includes('/customers')) {
      console.log('[Offline API] Fetching customers from local SQLite...');
      const cachedCusts = await getCachedBranchCustomers(activeBranchId);
      if (cachedCusts.length > 0) {
        return (endpoint.includes('page=') || endpoint.includes('size='))
          ? { content: cachedCusts, totalElements: cachedCusts.length, totalPages: 1 } as any
          : cachedCusts as any;
      }
      return (endpoint.includes('page=') || endpoint.includes('size='))
        ? { content: [], totalElements: 0, totalPages: 0 } as any
        : [] as any;
    }

    // Active Cashier Shift GET Fallback (Prevents forcing cashier to re-open open shift)
    if (endpoint.includes('/shifts') || endpoint.includes('/cashier-shifts')) {
      console.log('[Offline API] Fetching active cashier shift from local SQLite...');
      const cashierId = localStorage.getItem('userId') || localStorage.getItem('cashierId') || '';
      const cachedShift = await (window as any).ipcRenderer.invoke('db:get-active-shift', { branchId: activeBranchId, cashierId });
      if (cachedShift) {
        return cachedShift as T;
      }
      return null as any;
    }

    // User Permissions GET Fallback
    if (endpoint.includes('/permissions')) {
      const stored = localStorage.getItem('userPermissions');
      const perms = stored ? JSON.parse(stored) : [];
      return { permissions: perms } as any;
    }
  }

  // 3. Offline Sales / Shifts / Money Movements POST Handlers
  if (isPost) {
    if ((endpoint === '/api/sales' || endpoint === '/api/v1/sales') && !endpoint.includes('/reverse')) {
      if (options.requireOnline || bodyObj?.supervisorAuth) {
        const msg = 'Internet connection is required to verify supervisor PIN or submit discount approval.';
        if (!options.suppressToast) showToast(msg, 'error');
        throw new Error(msg);
      }
      console.log('[Offline API] Saving sale to local SQLite outbox...');
      const offlineRes = await processOfflineSale(bodyObj, activeBranchId, token || '');
      return offlineRes as any;
    }

    if (endpoint.includes('/shifts/open') || endpoint.includes('/cashier-shifts/open')) {
      showToast('Internet connection is required to open a new register shift. Please connect to the internet.', 'error');
      throw new Error('Internet connection is required to open a new register shift.');
    }

    if (endpoint.includes('/shifts/close') || endpoint.includes('/close')) {
      showToast('Internet connection is required to close register shift and log out. Please connect to the internet.', 'error');
      throw new Error('Internet connection is required to close register shift.');
    }

    if (endpoint.includes('/cash-movements')) {
      console.log('[Offline API] Recording money movement in SQLite outbox...');
      const res = await processOfflineMoneyMovement(bodyObj, activeBranchId, token || '');
      showToast('Offline Mode: Cash movement saved locally and queued for sync', 'success');
      return res as any;
    }
  }

  // 4. Online-Only Admin Actions (Product adding/editing, user management)
  if (!isGet) {
    showToast('Internet connection is required to create or modify products, users, or store settings.', 'error');
  }

  throw new Error('Offline operation not supported for this route');
}

export const api = {
  get: <T = any>(endpoint: string, options?: ApiOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'GET' }),
  post: <T = any>(endpoint: string, body?: any, options?: ApiOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),
  postRaw: <T = any>(endpoint: string, body: string, contentType: string = 'text/plain', options?: ApiOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'POST',
      body,
      headers: {
        'Content-Type': contentType,
        ...(options?.headers || {})
      }
    }),
  put: <T = any>(endpoint: string, body?: any, options?: ApiOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    }),
  patch: <T = any>(endpoint: string, body?: any, options?: ApiOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: <T = any>(endpoint: string, options?: ApiOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'DELETE' }),
};
