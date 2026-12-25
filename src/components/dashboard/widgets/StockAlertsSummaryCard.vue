<template>
  <div class="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/60 shadow-sm flex flex-col justify-between hover:border-amber-500/60 transition-all">
    <div class="flex items-center justify-between mb-3">
      <span class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5">
        <BellRing class="w-4 h-4 text-amber-600" />
        {{ $t('dashboardCustom.stockAlertsRadar') }}
      </span>
      <span class="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 text-[10px] font-mono font-black">
        {{ totalAlerts }} {{ $t('dashboardCustom.alertsLabel') }}
      </span>
    </div>

    <div class="grid grid-cols-3 gap-2 text-center font-mono">
      <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
        <span class="text-[10px] font-bold text-amber-800 block uppercase truncate">{{ $t('dashboard2.lowStock') }}</span>
        <span class="text-sm font-black text-amber-700 mt-1 block">{{ lowStock }}</span>
      </div>
      <div class="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
        <span class="text-[10px] font-bold text-rose-800 block uppercase truncate">{{ $t('dashboard2.outOfStock') }}</span>
        <span class="text-sm font-black text-rose-600 mt-1 block">{{ outOfStock }}</span>
      </div>
      <div class="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/20">
        <span class="text-[10px] font-bold text-orange-800 block uppercase truncate">{{ $t('dashboard2.soonToExpire') }}</span>
        <span class="text-sm font-black text-orange-600 mt-1 block">{{ soonToExpire }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { BellRing } from 'lucide-vue-next';

const props = defineProps<{
  lowStock: number;
  outOfStock: number;
  soonToExpire: number;
}>();

const totalAlerts = computed(
  () => (props.lowStock || 0) + (props.outOfStock || 0) + (props.soonToExpire || 0)
);
</script>
