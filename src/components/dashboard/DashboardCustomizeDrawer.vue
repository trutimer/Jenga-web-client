<template>
  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-50 flex justify-end font-sans">
      <!-- Backdrop -->
      <div
        class="fixed inset-0 bg-black/40 backdrop-blur-[1px] transition-opacity"
        @click="$emit('close')"
      ></div>

      <!-- Drawer Panel -->
      <div class="relative z-10 w-full max-w-md bg-surface-container-lowest border-l border-outline-variant shadow-2xl flex flex-col h-full animate-fade-in">
        <!-- Header -->
        <div class="p-5 border-b border-outline-variant/60 flex items-center justify-between gap-3 bg-surface-container-low/60">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <SlidersHorizontal class="w-4 h-4" />
            </div>
            <div>
              <h3 class="text-base font-black text-on-surface tracking-tight">{{ $t('dashboardCustom.drawerTitle') }}</h3>
              <p class="text-[11px] text-on-surface-variant">{{ $t('dashboardCustom.drawerSubtitle') }}</p>
            </div>
          </div>

          <button
            type="button"
            @click="$emit('close')"
            class="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Tab Selector + Search -->
        <div class="p-4 border-b border-outline-variant/40 space-y-3 bg-surface-container-lowest">
          <div class="grid grid-cols-3 gap-1 bg-surface-container-high/60 p-1 rounded-xl border border-outline-variant/40 text-xs font-bold">
            <button
              v-for="t in tabOptions"
              :key="t.key"
              type="button"
              @click="selectedTab = t.key"
              class="py-1.5 px-2 rounded-lg transition-all cursor-pointer truncate"
              :class="selectedTab === t.key ? 'bg-surface text-primary shadow-xs font-black' : 'text-on-surface-variant hover:text-on-surface'"
            >
              {{ t.label }}
            </button>
          </div>

          <div class="relative">
            <Search class="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="searchQuery"
              type="text"
              :placeholder="$t('dashboardCustom.searchMetrics')"
              class="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs text-on-surface outline-none focus:border-primary"
            />
          </div>
        </div>

        <!-- Widget List -->
        <div class="flex-1 overflow-y-auto p-4 space-y-2.5">
          <div
            v-for="item in filteredWidgets"
            :key="item.def.id"
            class="p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3"
            :class="item.state.visible
              ? 'bg-surface border-primary/30 shadow-xs'
              : 'bg-surface-container-low/50 border-outline-variant/50 opacity-80'"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-xs font-black text-on-surface">{{ $t(item.def.titleKey) }}</span>
                <span
                  v-if="item.def.isNew"
                  class="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 text-[9px] font-mono font-black uppercase tracking-wider border border-emerald-500/20"
                >
                  NEW
                </span>
                <span class="px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface-variant text-[9px] font-mono font-bold">
                  {{ formatSpanLabel(item.state.colSpan) }}
                </span>
              </div>
              <p class="text-[11px] text-on-surface-variant mt-1 leading-relaxed">
                {{ $t(item.def.descKey) }}
              </p>
            </div>

            <!-- Toggle Switch -->
            <button
              type="button"
              role="switch"
              :aria-checked="item.state.visible"
              @click="toggleWidgetVisibility(item.def.id)"
              class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none mt-0.5"
              :class="item.state.visible ? 'bg-primary' : 'bg-surface-container-highest'"
            >
              <span
                class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
                :class="item.state.visible ? 'translate-x-5' : 'translate-x-0'"
              />
            </button>
          </div>

          <div v-if="filteredWidgets.length === 0" class="py-10 text-center text-xs font-mono text-on-surface-variant">
            {{ $t('dashboardCustom.noMetricsMatch') }}
          </div>
        </div>

        <!-- Footer -->
        <div class="p-4 border-t border-outline-variant/60 bg-surface-container-low/60 flex items-center justify-between gap-2">
          <button
            type="button"
            @click="handleResetTab"
            class="px-3 py-2 rounded-xl border border-outline-variant bg-surface hover:bg-surface-container text-xs font-bold text-on-surface-variant hover:text-rose-600 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw class="w-3.5 h-3.5" />
            <span>{{ $t('dashboardCustom.resetTab') }}</span>
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="toggleEditAndClose"
              class="px-3 py-2 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold cursor-pointer transition-colors"
            >
              {{ isEditMode ? $t('dashboardCustom.doneEditing') : $t('dashboardCustom.arrangeScale') }}
            </button>
            <button
              type="button"
              @click="$emit('close')"
              class="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold cursor-pointer shadow-xs hover:bg-primary/90 transition-colors"
            >
              {{ $t('common.done') || 'Done' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { t } from '../../i18n';
import { SlidersHorizontal, X, Search, RotateCcw } from 'lucide-vue-next';
import { useDashboardLayout, type DashboardTab, type WidgetColSpan } from '../../composables/useDashboardLayout';

const props = defineProps<{
  isOpen: boolean;
  activeTab: DashboardTab;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const { isEditMode, getTabWidgets, toggleWidgetVisibility, resetLayout } = useDashboardLayout();

const selectedTab = ref<DashboardTab>(props.activeTab);
const searchQuery = ref('');

watch(
  () => props.activeTab,
  (val) => {
    selectedTab.value = val;
  }
);

const tabOptions = computed<Array<{ key: DashboardTab; label: string }>>(() => [
  { key: 'summary', label: t('dashboard2.tabSummary') },
  { key: 'collection', label: t('dashboard2.tabCollection') },
  { key: 'stock', label: t('dashboard2.tabStockInventory') },
]);

const filteredWidgets = computed(() => {
  const list = getTabWidgets(selectedTab.value, true);
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return list;
  return list.filter((item) => {
    const title = t(item.def.titleKey).toLowerCase();
    const desc = t(item.def.descKey).toLowerCase();
    return title.includes(q) || desc.includes(q);
  });
});

const formatSpanLabel = (span: WidgetColSpan) => {
  if (span === 12) return 'Full';
  if (span === 8) return '2/3';
  if (span === 6) return '1/2';
  if (span === 4) return '1/3';
  return '1/4';
};

const handleResetTab = () => {
  resetLayout(selectedTab.value);
};

const toggleEditAndClose = () => {
  isEditMode.value = !isEditMode.value;
  if (isEditMode.value) {
    emit('close');
  }
};
</script>
