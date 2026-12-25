<template>
  <div class="bg-surface-container-lowest rounded-xl p-3.5 sm:p-4 border border-outline-variant/60 shadow-sm relative overflow-hidden flex flex-col justify-between group hover:border-amber-500 transition-all duration-300">
    <div class="flex justify-between items-center mb-1.5 gap-2">
      <span class="text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5 truncate">
        <ShieldAlert class="w-3.5 h-3.5 text-amber-600 shrink-0" />
        {{ $t('dashboardCustom.pendingApprovals') }}
      </span>
      <span
        class="px-2 py-0.5 rounded-full text-[9px] font-mono font-black uppercase tracking-wider shadow-xs shrink-0"
        :class="totalPending > 0 ? 'bg-amber-500/15 text-amber-700 border border-amber-500/30' : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'"
      >
        {{ totalPending > 0 ? $t('dashboardCustom.actionNeeded') : $t('dashboardCustom.allClear') }}
      </span>
    </div>
    <div>
      <div
        class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black font-mono tracking-tight amount-kpi truncate"
        :class="totalPending > 0 ? 'text-amber-600' : 'text-emerald-600'"
      >
        {{ totalPending }}
      </div>
      <div class="flex items-center text-[11px] text-on-surface-variant font-medium mt-1 gap-1">
        <span class="font-mono text-[10px] text-outline truncate">
          {{ $t('dashboardCustom.pendingBreakdown', { approvals: makerCheckerCount, reversals: reversalCount, pos: heldPoCount }) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { ShieldAlert } from 'lucide-vue-next';

const props = defineProps<{
  makerCheckerCount: number;
  reversalCount: number;
  heldPoCount: number;
}>();

const totalPending = computed(
  () => (props.makerCheckerCount || 0) + (props.reversalCount || 0) + (props.heldPoCount || 0)
);
</script>
