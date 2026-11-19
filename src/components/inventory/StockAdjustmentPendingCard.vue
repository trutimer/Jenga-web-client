<template>
  <!-- MODAL CONFIRMATION STATE -->
  <div v-if="mode === 'modal'" class="space-y-4 font-sans">
    <div class="flex flex-col items-center text-center pt-1 pb-2 space-y-3">
      <div class="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 flex items-center justify-center shadow-xs">
        <Clock class="w-7 h-7" />
      </div>
      <div class="space-y-1">
        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-amber-500/15 text-amber-700 border border-amber-500/30">
          <ShieldCheck class="w-3.5 h-3.5" />
          {{ $t('inventory.pendingApprovalBadge') }}
        </span>
        <h4 class="text-lg font-black text-on-surface pt-1">{{ $t('inventory.pendingApprovalTitle') }}</h4>
        <p class="text-xs text-on-surface-variant max-w-sm mx-auto leading-relaxed">
          {{ pendingRequest.message }}
        </p>
      </div>
    </div>

    <div class="bg-surface-container-low rounded-xl border border-outline-variant/60 p-4 space-y-2.5 text-xs">
      <div v-if="pendingRequest.requestNumber" class="flex items-center justify-between gap-3">
        <span class="text-on-surface-variant font-medium">{{ $t('inventory.pendingApprovalReqNo') }}</span>
        <span class="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">#{{ pendingRequest.requestNumber }}</span>
      </div>
      <div class="flex items-center justify-between gap-3">
        <span class="text-on-surface-variant font-medium">{{ $t('inventory.pendingApprovalProduct') }}</span>
        <span class="font-bold text-on-surface text-right">{{ pendingRequest.productName }}</span>
      </div>
      <div class="flex items-center justify-between gap-3">
        <span class="text-on-surface-variant font-medium">{{ $t('inventory.pendingApprovalAction') }}</span>
        <span class="font-mono font-bold text-on-surface">{{ pendingRequest.movementType }}</span>
      </div>
      <div class="flex items-center justify-between gap-3">
        <span class="text-on-surface-variant font-medium">{{ $t('inventory.pendingApprovalQty') }}</span>
        <span
          class="font-mono font-bold px-2 py-0.5 rounded"
          :class="isDeduction ? 'bg-error/10 text-error' : 'bg-emerald-500/10 text-emerald-700'"
        >
          {{ isDeduction ? '-' : '+' }}{{ pendingRequest.quantity }} {{ $t('common.units') }}
        </span>
      </div>
      <div v-if="pendingRequest.amount !== null && pendingRequest.amount !== undefined" class="flex items-center justify-between gap-3 pt-1.5 border-t border-outline-variant/40">
        <span class="text-on-surface-variant font-medium">{{ $t('inventory.pendingApprovalValuation') }}</span>
        <span class="font-mono font-bold text-on-surface">{{ formatCurrency(pendingRequest.amount, currency) }}</span>
      </div>
    </div>

    <div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 text-[11.5px] flex items-start gap-2.5 leading-relaxed">
      <AlertTriangle class="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
      <span>{{ $t('inventory.pendingApprovalNote') }}</span>
    </div>

    <div class="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-outline-variant/50">
      <button
        v-if="canViewApprovals"
        type="button"
        @click="$emit('view-approvals')"
        class="px-4 py-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 font-bold text-xs cursor-pointer transition-all"
      >
        {{ $t('inventory.viewPendingApprovalsBtn') }}
      </button>
      <button
        type="button"
        @click="$emit('close')"
        class="px-5 py-2.5 rounded-lg bg-primary text-on-primary font-bold text-xs cursor-pointer border-0 shadow-xs hover:opacity-95 transition-all"
      >
        {{ $t('inventory.pendingApprovalDoneBtn') }}
      </button>
    </div>
  </div>

  <!-- IN-PAGE DISMISSIBLE ALERT BANNER -->
  <div
    v-else
    role="status"
    class="p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-sans shadow-xs"
  >
    <div class="flex items-start gap-3">
      <div class="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
        <Clock class="w-4.5 h-4.5" />
      </div>
      <div class="space-y-0.5 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-black text-amber-900">{{ $t('inventory.pendingApprovalTitle') }}</span>
          <span v-if="pendingRequest.requestNumber" class="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-800">
            #{{ pendingRequest.requestNumber }}
          </span>
          <span class="font-mono text-[11px] font-bold text-amber-800">
            {{ pendingRequest.productName }} ({{ isDeduction ? '-' : '+' }}{{ pendingRequest.quantity }} {{ $t('common.units') }})
          </span>
        </div>
        <p class="text-amber-800/90 leading-relaxed">{{ pendingRequest.message }}</p>
      </div>
    </div>

    <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
      <button
        v-if="canViewApprovals"
        type="button"
        @click="$emit('view-approvals')"
        class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer border-0 transition-colors"
      >
        {{ $t('inventory.viewPendingApprovalsBtn') }}
      </button>
      <button
        type="button"
        @click="$emit('close')"
        class="p-1.5 rounded-lg hover:bg-amber-500/20 text-amber-800 cursor-pointer border-0 bg-transparent transition-colors"
        :title="$t('common.close')"
      >
        <X class="w-4 h-4" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Clock, ShieldCheck, AlertTriangle, X } from 'lucide-vue-next';
import { formatCurrency } from '../../models/mockData';
import { isStockAdjustmentDeduction, type PendingStockAdjustmentInfo } from '../../utils/stockAdjustment';

const props = withDefaults(defineProps<{
  pendingRequest: PendingStockAdjustmentInfo;
  currency?: 'TZS' | 'USD' | 'EUR';
  canViewApprovals?: boolean;
  mode?: 'modal' | 'banner';
}>(), {
  currency: 'TZS',
  canViewApprovals: false,
  mode: 'modal'
});

defineEmits<{
  (e: 'close'): void;
  (e: 'view-approvals'): void;
}>();

const isDeduction = computed(() => isStockAdjustmentDeduction(props.pendingRequest.movementType));
</script>
