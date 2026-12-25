<template>
  <div class="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/60 shadow-sm relative overflow-hidden flex flex-col justify-between group hover:border-primary transition-all">
    <div class="flex justify-between items-center mb-2 gap-2">
      <span class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5 truncate">
        <Scale class="w-4 h-4 text-primary shrink-0" />
        {{ $t('dashboardCustom.netTradeGap') }}
      </span>
      <span
        class="px-2 py-0.5 rounded-full text-[10px] font-mono font-black uppercase shrink-0"
        :class="gap >= 0 ? 'bg-emerald-500/10 text-emerald-700' : 'bg-rose-500/10 text-rose-700'"
      >
        {{ gap >= 0 ? $t('dashboardCustom.netReceivable') : $t('dashboardCustom.netPayable') }}
      </span>
    </div>
    <div>
      <div
        class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black font-mono tracking-tight amount-kpi truncate"
        :class="gap >= 0 ? 'text-emerald-600' : 'text-rose-600'"
      >
        {{ (gap < 0 ? '-' : '+') + formattedGap }}
      </div>
      <p class="text-xs text-on-surface-variant mt-1">
        {{ $t('dashboardCustom.tradeGapFormula', { receivables: formattedReceivables, payables: formattedPayables }) }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Scale } from 'lucide-vue-next';
import { formatCurrency } from '../../../models/mockData';

const props = defineProps<{
  netTradeGap: number;
  receivables: number;
  payables: number;
  currency: 'TZS' | 'USD' | 'EUR';
}>();

const gap = computed(() => {
  if (props.netTradeGap !== undefined && props.netTradeGap !== null && props.netTradeGap !== 0) {
    return props.netTradeGap;
  }
  return (props.receivables || 0) - (props.payables || 0);
});

const formattedGap = computed(() => formatCurrency(Math.abs(gap.value), props.currency));
const formattedReceivables = computed(() => formatCurrency(props.receivables || 0, props.currency));
const formattedPayables = computed(() => formatCurrency(props.payables || 0, props.currency));
</script>
