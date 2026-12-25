import type { Product, StoreSettings, Supplier } from './types';

export const INITIAL_SUPPLIERS: Supplier[] = [];

export const INITIAL_PRODUCTS: Product[] = [];

export const INITIAL_STORE_SETTINGS: StoreSettings = {
  name: '',
  tin: '',
  physicalAddress: '',
  phone: '',
  email: '',
  currency: 'TZS',
  timezone: 'Africa/Dar_es_Salaam',
  vatMode: 'INCLUSIVE'
};

export const INITIAL_EXCHANGE_RATES = {
  TZS: 1,
  USD: 2600, // 1 USD = 2600 TZS
  EUR: 2800, // 1 EUR = 2800 TZS
};

const formatNumberWithCommas = (val: number): string => {
  const safeVal = Number.isFinite(Number(val)) ? Number(val) : 0;
  return safeVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const formatCurrency = (amount: number, currency: 'TZS' | 'USD' | 'EUR' = 'TZS'): string => {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  if (currency === 'USD') {
    return `$${formatNumberWithCommas(safeAmount / 2600)}`;
  }
  if (currency === 'EUR') {
    return `€${formatNumberWithCommas(safeAmount / 2800)}`;
  }
  return `TZS ${formatNumberWithCommas(safeAmount)}`;
};

export const formatCurrencyWithoutSymbol = (amount: number, currency: 'TZS' | 'USD' | 'EUR' = 'TZS'): string => {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  if (currency === 'USD') {
    return formatNumberWithCommas(safeAmount / 2600);
  }
  if (currency === 'EUR') {
    return formatNumberWithCommas(safeAmount / 2800);
  }
  return formatNumberWithCommas(safeAmount);
};

export interface ResolvedBranchContact {
  branchName: string;
  location: string;
  phone: string;
  email: string;
}

export const resolveBranchContact = (
  settings?: StoreSettings | null,
  branchId?: string | null,
  branchName?: string | null
): ResolvedBranchContact => {
  let storedBranches: any[] = [];
  try {
    const raw = localStorage.getItem('userBranches');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) storedBranches = parsed;
    }
  } catch (_) {}

  const settingsBranches = Array.isArray(settings?.branches) ? settings!.branches : [];
  const allBranches = [...settingsBranches];
  for (const sb of storedBranches) {
    if (sb?.id && !allBranches.some(b => b.id === sb.id)) {
      allBranches.push(sb);
    }
  }

  const effectiveBranchId = branchId || localStorage.getItem('branchId') || '';
  const effectiveBranchName = branchName || localStorage.getItem('branchName') || '';

  const matched =
    (effectiveBranchId ? allBranches.find(b => b.id === effectiveBranchId) : null) ||
    (effectiveBranchName ? allBranches.find(b => String(b.name || '').toLowerCase() === effectiveBranchName.toLowerCase()) : null) ||
    allBranches[0] ||
    null;

  return {
    branchName: branchName || matched?.name || localStorage.getItem('branchName') || '',
    location: matched?.location || settings?.physicalAddress || '',
    phone: matched?.phone || settings?.phone || '',
    email: matched?.email || settings?.email || '',
  };
};
