import { ref, computed } from 'vue';
import { api } from '../services/api';

export type DashboardTab = 'summary' | 'collection' | 'stock';
export type WidgetCategory = 'financial' | 'sales' | 'operations' | 'collection' | 'inventory';
export type WidgetColSpan = 3 | 4 | 6 | 8 | 12;
export type WidgetHeight = 'compact' | 'standard' | 'tall';

export interface DashboardWidgetDefinition {
  id: string;
  tab: DashboardTab;
  titleKey: string;
  descKey: string;
  category: WidgetCategory;
  defaultVisible: boolean;
  defaultColSpan: WidgetColSpan;
  minColSpan: WidgetColSpan;
  maxColSpan: WidgetColSpan;
  defaultHeight: WidgetHeight;
  isNew?: boolean;
}

export interface WidgetUserState {
  id: string;
  visible: boolean;
  colSpan: WidgetColSpan;
  height: WidgetHeight;
  order: number;
}

export interface DashboardLayoutPayload {
  version: number;
  widgets: Record<string, WidgetUserState>;
}

const STORAGE_PREFIX = 'jenga_dashboard_layout_v1_';
const PREF_KEY = 'dashboard_layout';

export const WIDGET_REGISTRY: DashboardWidgetDefinition[] = [
  // ==========================================
  // TAB 1: SUMMARY
  // ==========================================
  {
    id: 'gross-profit',
    tab: 'summary',
    titleKey: 'dashboard2.grossProfit',
    descKey: 'dashboardCustom.descGrossProfit',
    category: 'financial',
    defaultVisible: true,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'sales-traffic',
    tab: 'summary',
    titleKey: 'dashboard2.salesTraffic',
    descKey: 'dashboardCustom.descSalesTraffic',
    category: 'sales',
    defaultVisible: true,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'net-cashflow',
    tab: 'summary',
    titleKey: 'dashboard2.netCashflow',
    descKey: 'dashboardCustom.descNetCashflow',
    category: 'financial',
    defaultVisible: true,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'cash-on-hand',
    tab: 'summary',
    titleKey: 'dashboard2.cashOnHand',
    descKey: 'dashboardCustom.descCashOnHand',
    category: 'operations',
    defaultVisible: true,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'net-operating-profit',
    tab: 'summary',
    titleKey: 'dashboardCustom.netOperatingProfit',
    descKey: 'dashboardCustom.descNetOperatingProfit',
    category: 'financial',
    defaultVisible: false,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
    isNew: true,
  },
  {
    id: 'pending-approvals',
    tab: 'summary',
    titleKey: 'dashboardCustom.pendingApprovals',
    descKey: 'dashboardCustom.descPendingApprovals',
    category: 'operations',
    defaultVisible: false,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
    isNew: true,
  },
  {
    id: 'credit-ratio',
    tab: 'summary',
    titleKey: 'dashboardCustom.creditRatio',
    descKey: 'dashboardCustom.descCreditRatio',
    category: 'sales',
    defaultVisible: false,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
    isNew: true,
  },
  {
    id: 'velocity-chart',
    tab: 'summary',
    titleKey: 'dashboard2.financialVelocity',
    descKey: 'dashboardCustom.descVelocityChart',
    category: 'financial',
    defaultVisible: true,
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'payment-channels',
    tab: 'summary',
    titleKey: 'dashboard2.paymentChannels',
    descKey: 'dashboardCustom.descPaymentChannels',
    category: 'sales',
    defaultVisible: true,
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'petty-cash-radar',
    tab: 'summary',
    titleKey: 'dashboard2.pettyCashRadar',
    descKey: 'dashboardCustom.descPettyCashRadar',
    category: 'operations',
    defaultVisible: true,
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'active-registers',
    tab: 'summary',
    titleKey: 'dashboardCustom.activeRegisters',
    descKey: 'dashboardCustom.descActiveRegisters',
    category: 'operations',
    defaultVisible: false,
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    defaultHeight: 'standard',
    isNew: true,
  },

  // ==========================================
  // TAB 2: COLLECTION
  // ==========================================
  {
    id: 'collection-rate',
    tab: 'collection',
    titleKey: 'dashboard2.collectionRate',
    descKey: 'dashboardCustom.descCollectionRate',
    category: 'collection',
    defaultVisible: true,
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'money-to-collect',
    tab: 'collection',
    titleKey: 'dashboard2.moneyToCollect',
    descKey: 'dashboardCustom.descMoneyToCollect',
    category: 'collection',
    defaultVisible: true,
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'money-owed',
    tab: 'collection',
    titleKey: 'dashboard2.moneyOwed',
    descKey: 'dashboardCustom.descMoneyOwed',
    category: 'collection',
    defaultVisible: true,
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'net-trade-gap',
    tab: 'collection',
    titleKey: 'dashboardCustom.netTradeGap',
    descKey: 'dashboardCustom.descNetTradeGap',
    category: 'collection',
    defaultVisible: false,
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
    isNew: true,
  },
  {
    id: 'risk-banner',
    tab: 'collection',
    titleKey: 'dashboard2.riskMoneyTitle',
    descKey: 'dashboardCustom.descRiskBanner',
    category: 'collection',
    defaultVisible: true,
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'debt-aging',
    tab: 'collection',
    titleKey: 'dashboard2.debtAging',
    descKey: 'dashboardCustom.descDebtAging',
    category: 'collection',
    defaultVisible: true,
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'debtors-spotlight',
    tab: 'collection',
    titleKey: 'dashboard2.debtorsSpotlight',
    descKey: 'dashboardCustom.descDebtorsSpotlight',
    category: 'collection',
    defaultVisible: true,
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'creditors-spotlight',
    tab: 'collection',
    titleKey: 'dashboard2.creditorsSpotlight',
    descKey: 'dashboardCustom.descCreditorsSpotlight',
    category: 'collection',
    defaultVisible: true,
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },

  // ==========================================
  // TAB 3: STOCK & INVENTORY
  // ==========================================
  {
    id: 'capital-inventory',
    tab: 'stock',
    titleKey: 'dashboard2.capitalInventory',
    descKey: 'dashboardCustom.descCapitalInventory',
    category: 'inventory',
    defaultVisible: true,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'potential-revenue',
    tab: 'stock',
    titleKey: 'dashboard2.potentialRevenue',
    descKey: 'dashboardCustom.descPotentialRevenue',
    category: 'inventory',
    defaultVisible: true,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'unrealized-profit',
    tab: 'stock',
    titleKey: 'dashboard2.unrealizedProfit',
    descKey: 'dashboardCustom.descUnrealizedProfit',
    category: 'inventory',
    defaultVisible: true,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'stock-runway',
    tab: 'stock',
    titleKey: 'dashboard2.stockRunway',
    descKey: 'dashboardCustom.descStockRunway',
    category: 'inventory',
    defaultVisible: true,
    defaultColSpan: 3,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'velocity-spectrum',
    tab: 'stock',
    titleKey: 'dashboardCustom.velocitySpectrum',
    descKey: 'dashboardCustom.descVelocitySpectrum',
    category: 'inventory',
    defaultVisible: true,
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'dead-stock-banner',
    tab: 'stock',
    titleKey: 'dashboard2.deadStockSpotlightTitle',
    descKey: 'dashboardCustom.descDeadStockBanner',
    category: 'inventory',
    defaultVisible: true,
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'inventory-advisory',
    tab: 'stock',
    titleKey: 'dashboard2.inventoryAdvisory',
    descKey: 'dashboardCustom.descInventoryAdvisory',
    category: 'inventory',
    defaultVisible: true,
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'top-selling-products',
    tab: 'stock',
    titleKey: 'dashboard2.topSellingProducts',
    descKey: 'dashboardCustom.descTopSelling',
    category: 'sales',
    defaultVisible: true,
    defaultColSpan: 8,
    minColSpan: 4,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
  {
    id: 'stock-safeguard',
    tab: 'stock',
    titleKey: 'dashboard2.stockSafeguard',
    descKey: 'dashboardCustom.descStockSafeguard',
    category: 'inventory',
    defaultVisible: true,
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    defaultHeight: 'standard',
  },
];

const buildDefaultState = (): Record<string, WidgetUserState> => {
  const map: Record<string, WidgetUserState> = {};
  WIDGET_REGISTRY.forEach((def, idx) => {
    map[def.id] = {
      id: def.id,
      visible: def.defaultVisible,
      colSpan: def.defaultColSpan,
      height: def.defaultHeight,
      order: idx,
    };
  });
  return map;
};

const getStorageKey = (): string => {
  const userId = localStorage.getItem('userId') || localStorage.getItem('cashierId') || 'default';
  return `${STORAGE_PREFIX}${userId}`;
};

const mergeWithDefaults = (saved?: Partial<DashboardLayoutPayload> | null): Record<string, WidgetUserState> => {
  const defaults = buildDefaultState();
  if (!saved || !saved.widgets) return defaults;

  const merged: Record<string, WidgetUserState> = { ...defaults };
  for (const def of WIDGET_REGISTRY) {
    const incoming = saved.widgets[def.id];
    if (incoming) {
      const clampedSpan = Math.max(
        def.minColSpan,
        Math.min(def.maxColSpan, Number(incoming.colSpan) || def.defaultColSpan)
      ) as WidgetColSpan;
      merged[def.id] = {
        id: def.id,
        visible: typeof incoming.visible === 'boolean' ? incoming.visible : def.defaultVisible,
        colSpan: clampedSpan,
        height: incoming.height === 'compact' || incoming.height === 'tall' ? incoming.height : def.defaultHeight,
        order: typeof incoming.order === 'number' ? incoming.order : merged[def.id]!.order,
      };
    }
  }
  return merged;
};

// Shared reactive layout state
const layoutState = ref<Record<string, WidgetUserState>>(buildDefaultState());
const isEditMode = ref(false);
const isCustomizeDrawerOpen = ref(false);
const isSyncingPreferences = ref(false);
const hasInitialized = ref(false);

let syncTimer: ReturnType<typeof setTimeout> | null = null;

export function useDashboardLayout() {
  const canCustomize = computed(() => {
    const role = (localStorage.getItem('cashierRole') || '').toUpperCase();
    return role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'MANAGER';
  });

  const persistLocal = () => {
    try {
      const payload: DashboardLayoutPayload = {
        version: 1,
        widgets: layoutState.value,
      };
      localStorage.setItem(getStorageKey(), JSON.stringify(payload));
    } catch (e) {
      console.warn('Failed to save dashboard layout to localStorage:', e);
    }
  };

  const syncToBackend = () => {
    if (!canCustomize.value) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      try {
        isSyncingPreferences.value = true;
        const payload: DashboardLayoutPayload = {
          version: 1,
          widgets: layoutState.value,
        };
        await api.put(
          '/api/users/me/preferences',
          { key: PREF_KEY, value: payload },
          { suppressToast: true }
        );
      } catch {
        // Backend preferences endpoint is optional / may not exist yet; localStorage remains active
      } finally {
        isSyncingPreferences.value = false;
      }
    }, 800);
  };

  const saveLayout = () => {
    persistLocal();
    syncToBackend();
  };

  const loadLayout = async () => {
    // 1. Instant local load
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw) as DashboardLayoutPayload;
        layoutState.value = mergeWithDefaults(parsed);
      } else {
        layoutState.value = buildDefaultState();
      }
    } catch {
      layoutState.value = buildDefaultState();
    }

    hasInitialized.value = true;

    // 2. Background sync from backend user-preferences endpoint (cross-device)
    if (!canCustomize.value) return;
    try {
      const res = await api.get<any>(`/api/users/me/preferences?key=${PREF_KEY}`, {
        suppressToast: true,
      });
      const remoteVal = res?.value ?? res?.data ?? res;
      if (remoteVal && typeof remoteVal === 'object' && remoteVal.widgets) {
        layoutState.value = mergeWithDefaults(remoteVal as DashboardLayoutPayload);
        persistLocal();
      }
    } catch {
      // Gracefully fall back to localStorage if endpoint is not available
    }
  };

  if (!hasInitialized.value) {
    // Synchronously hydrate from localStorage right away
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (raw) {
        layoutState.value = mergeWithDefaults(JSON.parse(raw));
      }
    } catch {
      layoutState.value = buildDefaultState();
    }
  }

  const getTabWidgets = (tab: DashboardTab, includeHidden = false) => {
    return WIDGET_REGISTRY.filter((def) => def.tab === tab)
      .map((def) => ({
        def,
        state: layoutState.value[def.id] || {
          id: def.id,
          visible: def.defaultVisible,
          colSpan: def.defaultColSpan,
          height: def.defaultHeight,
          order: 999,
        },
      }))
      .filter((item) => includeHidden || item.state.visible)
      .sort((a, b) => a.state.order - b.state.order);
  };

  const isWidgetVisible = (id: string): boolean => {
    return layoutState.value[id]?.visible ?? true;
  };

  const getWidgetState = (id: string): WidgetUserState | undefined => {
    return layoutState.value[id];
  };

  const toggleWidgetVisibility = (id: string) => {
    if (!canCustomize.value) return;
    const current = layoutState.value[id];
    if (!current) return;
    layoutState.value[id] = { ...current, visible: !current.visible };
    saveLayout();
  };

  const resizeWidget = (id: string, colSpan?: WidgetColSpan, height?: WidgetHeight) => {
    if (!canCustomize.value) return;
    const def = WIDGET_REGISTRY.find((w) => w.id === id);
    const current = layoutState.value[id];
    if (!def || !current) return;

    const nextSpan = colSpan
      ? (Math.max(def.minColSpan, Math.min(def.maxColSpan, colSpan)) as WidgetColSpan)
      : current.colSpan;

    layoutState.value[id] = {
      ...current,
      colSpan: nextSpan,
      height: height || current.height,
    };
    saveLayout();
  };

  const moveWidget = (fromId: string, toId: string) => {
    if (!canCustomize.value || fromId === toId) return;
    const fromDef = WIDGET_REGISTRY.find((w) => w.id === fromId);
    const toDef = WIDGET_REGISTRY.find((w) => w.id === toId);
    if (!fromDef || !toDef || fromDef.tab !== toDef.tab) return;

    const tabList = getTabWidgets(fromDef.tab, true);
    const fromIdx = tabList.findIndex((w) => w.def.id === fromId);
    const toIdx = tabList.findIndex((w) => w.def.id === toId);
    if (fromIdx === -1 || toIdx === -1) return;

    const [moved] = tabList.splice(fromIdx, 1);
    if (!moved) return;
    tabList.splice(toIdx, 0, moved);

    tabList.forEach((item, index) => {
      const existing = layoutState.value[item.def.id];
      if (existing) {
        layoutState.value[item.def.id] = { ...existing, order: index };
      }
    });
    saveLayout();
  };

  const nudgeWidget = (id: string, direction: -1 | 1) => {
    if (!canCustomize.value) return;
    const def = WIDGET_REGISTRY.find((w) => w.id === id);
    if (!def) return;

    const visibleList = getTabWidgets(def.tab, false);
    const idx = visibleList.findIndex((w) => w.def.id === id);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= visibleList.length) return;

    const target = visibleList[targetIdx];
    if (target) {
      moveWidget(id, target.def.id);
    }
  };

  const resetLayout = (tab?: DashboardTab) => {
    if (!canCustomize.value) return;
    const defaults = buildDefaultState();
    if (!tab) {
      layoutState.value = defaults;
    } else {
      for (const def of WIDGET_REGISTRY) {
        if (def.tab === tab && defaults[def.id]) {
          layoutState.value[def.id] = defaults[def.id]!;
        }
      }
    }
    saveLayout();
  };

  const newMetricsCount = computed(() => {
    return WIDGET_REGISTRY.filter((w) => w.isNew && !layoutState.value[w.id]?.visible).length;
  });

  return {
    layoutState,
    isEditMode,
    isCustomizeDrawerOpen,
    isSyncingPreferences,
    canCustomize,
    newMetricsCount,
    loadLayout,
    getTabWidgets,
    isWidgetVisible,
    getWidgetState,
    toggleWidgetVisibility,
    resizeWidget,
    moveWidget,
    nudgeWidget,
    resetLayout,
  };
}
