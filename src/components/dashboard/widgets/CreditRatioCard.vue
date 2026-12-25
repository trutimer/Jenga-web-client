<template>
  <div class="bg-surface-container-lowest rounded-xl p-3.5 sm:p-4 border border-outline-variant/60 shadow-sm relative overflow-hidden flex flex-col justify-between group hover:border-amber-500 transition-all duration-300">
    <div class="flex justify-between items-center mb-1.5 gap-2">
      <span class="text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5 truncate">
        <Percent class="w-3.5 h-3.5 text-amber-600 shrink-0" />
        {{ $t('dashboardCustom.creditRatio') }}
      </span>
      <span
        class="px-2 py-0.5 rounded-full text-[9px] font-mono font-black uppercase tracking-wider shadow-xs shrink-0"
        :class="creditPct > 35 ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' : creditPct > 15 ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'"
      >
        {{ creditPct > 35 ? $t('dashboardCustom.highExposure') : $t('dashboardCustom.healthyMix') }}
      </span>
    </div>
    <div>
      <div
        class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black font-mono tracking-tight amount-kpi truncate"
        :class="creditPct > 35 ? 'text-rose-600' : 'text-on-surface'"
      >
        {{ creditPct }}%
      </div>
      <div class="flex items-center text-[11px] text-on-surface-variant font-medium mt-1 gap-1">
        <span class="font-mono text-[10px] text-outline truncate">
          {{ $t('dashboardCustom.creditVsSettled', { credit: formattedCredit, settled: formattedSettled }) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Percent } from 'lucide-vue-next';
import { formatCurrency } from '../../../models/mockData';

const props = defineProps<{
  creditAmount: number;
  settledAmount: number;
  currency: 'TZS' | 'USD' | 'EUR';
}>();

const total = computed(() => (props.creditAmount || 0) + (props.settledAmount || 0));
const creditPct = computed(() => (total.value > 0 ? Math.round(((props.creditAmount || 0) / total.value) * 100) : 0));

const formattedCredit = computed(() => formatCurrency(props.creditAmount || 0, props.currency));
const formattedSettled = computed(() => formatCurrency(props.settledAmount || 0, props.currency));
</script>
