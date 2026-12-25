<template>
  <div class="bg-surface-container-lowest rounded-xl p-3.5 sm:p-4 border border-outline-variant/60 shadow-sm relative overflow-hidden flex flex-col justify-between group hover:border-emerald-500 transition-all duration-300">
    <div class="flex justify-between items-center mb-1.5 relative z-10 gap-2">
      <span class="text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5 truncate">
        <span class="w-2 h-2 rounded-full shrink-0" :class="netProfit >= 0 ? 'bg-emerald-500' : 'bg-rose-500'"></span>
        {{ $t('dashboardCustom.netOperatingProfit') }}
      </span>
      <span
        class="px-2 py-0.5 rounded-full text-[9px] font-mono font-black uppercase tracking-wider shadow-xs shrink-0"
        :class="netProfit >= 0 ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'"
      >
        {{ netMarginPct }}% Net
      </span>
    </div>
    <div class="relative z-10">
      <div
        class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black font-mono tracking-tight amount-kpi truncate"
        :class="netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'"
      >
        {{ (netProfit < 0 ? '-' : '') + formattedNetProfit }}
      </div>
      <div class="flex items-center text-[11px] text-on-surface-variant font-medium mt-1 gap-1">
        <span class="font-mono text-[10px] text-outline truncate">
          {{ $t('dashboardCustom.afterExpenses', { amount: formattedExpenses }) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatCurrency } from '../../../models/mockData';

const props = defineProps<{
  grossProfit: number;
  payOut: number;
  totalSales: number;
  currency: 'TZS' | 'USD' | 'EUR';
}>();

const netProfit = computed(() => (props.grossProfit || 0) - (props.payOut || 0));
const netMarginPct = computed(() => {
  if (!props.totalSales || props.totalSales <= 0) return 0;
  return Math.round((netProfit.value / props.totalSales) * 100);
});

const formattedNetProfit = computed(() => formatCurrency(Math.abs(netProfit.value), props.currency));
const formattedExpenses = computed(() => formatCurrency(props.payOut || 0, props.currency));
</script>
