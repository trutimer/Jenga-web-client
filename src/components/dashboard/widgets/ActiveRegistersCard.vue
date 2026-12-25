<template>
  <div class="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 shadow-sm p-5 flex flex-col justify-between hover:border-primary/60 transition-all">
    <div>
      <div class="flex items-center justify-between pb-3 border-b border-outline-variant/40 mb-3">
        <div>
          <h3 class="text-base font-black text-on-surface tracking-tight flex items-center gap-2">
            <Monitor class="w-4 h-4 text-primary" />
            <span>{{ $t('dashboardCustom.activeRegisters') }}</span>
          </h3>
          <p class="text-xs text-on-surface-variant">{{ $t('dashboardCustom.descActiveRegisters') }}</p>
        </div>
        <span class="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 font-mono font-black text-[10px] border border-emerald-500/20">
          {{ registers.length }} {{ $t('dashboardCustom.liveBadge') }}
        </span>
      </div>

      <div v-if="registers.length > 0" class="space-y-2.5 max-h-56 overflow-y-auto pr-1">
        <div
          v-for="reg in registers"
          :key="reg.shiftId"
          class="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between gap-3"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
              <span class="text-xs font-black text-on-surface truncate">{{ reg.cashierName || 'Cashier' }}</span>
              <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface-variant">
                {{ reg.terminalId || 'POS' }}
              </span>
            </div>
            <p class="text-[10px] font-mono text-on-surface-variant mt-1">
              {{ $t('dashboardCustom.openedAt', { time: formatTime(reg.openedAt) }) }}
            </p>
          </div>
          <div class="text-right shrink-0">
            <span class="text-[10px] font-mono text-on-surface-variant block uppercase">{{ $t('dashboardCustom.expectedTill') }}</span>
            <span class="text-xs font-mono font-black text-emerald-600">{{ formatCurrency(reg.expectedCash || 0, currency) }}</span>
          </div>
        </div>
      </div>

      <div v-else class="py-8 text-center text-xs font-mono text-on-surface-variant">
        {{ $t('dashboardCustom.noActiveRegisters') }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Monitor } from 'lucide-vue-next';
import { formatCurrency } from '../../../models/mockData';

defineProps<{
  registers: Array<{
    shiftId: string;
    terminalId: string;
    cashierName: string;
    openedAt: string;
    expectedCash: number;
  }>;
  currency: 'TZS' | 'USD' | 'EUR';
}>();

const formatTime = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};
</script>
