<template>
  <Modal
    :isOpen="isOpen"
    :title="$t('cashierApprovals.modalTitle') || 'Cashier Drawer Approvals'"
    :subtitle="$t('cashierApprovals.modalSubtitle') || 'Confirm or reject supervisor requests that affect shift cash or closed-shift reconciliation'"
    :onClose="onClose"
    maxWidth="max-w-xl"
  >
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between gap-3">
        <span class="text-xs font-medium text-on-surface-variant">
          {{ $t('cashierApprovals.pendingCount', { count: pendingApprovals.length }) || `${pendingApprovals.length} pending request(s)` }}
        </span>
        <button
          type="button"
          @click="handleRefresh"
          :disabled="isLoading"
          class="px-3 py-1.5 rounded-lg text-xs font-bold bg-surface-container hover:bg-surface-container-high text-on-surface transition-all flex items-center gap-1.5 cursor-pointer border border-outline-variant/60 disabled:opacity-50"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
          <span>{{ $t('common.refresh') || 'Refresh' }}</span>
        </button>
      </div>

      <div v-if="isLoading && pendingApprovals.length === 0" class="py-10 flex flex-col items-center justify-center gap-2">
        <Loader2 class="w-7 h-7 animate-spin text-primary" />
        <span class="text-xs text-on-surface-variant font-medium">{{ $t('common.loading') || 'Loading...' }}</span>
      </div>

      <div
        v-else-if="pendingApprovals.length === 0"
        class="py-10 px-4 rounded-2xl border border-dashed border-outline-variant bg-surface-container-low text-center flex flex-col items-center gap-2.5"
      >
        <div class="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 class="w-6 h-6" />
        </div>
        <h4 class="text-sm font-bold text-on-surface">{{ $t('cashierApprovals.noPendingTitle') || 'No Pending Approvals' }}</h4>
        <p class="text-xs text-on-surface-variant max-w-sm">
          {{ $t('cashierApprovals.noPendingDesc') || 'You have no pending cash drawer or sale reversal confirmation requests.' }}
        </p>
      </div>

      <div v-else class="flex flex-col gap-3 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
        <div
          v-for="item in pendingApprovals"
          :key="item.id"
          class="p-4 rounded-2xl border bg-surface-container-lowest flex flex-col gap-3 transition-all"
          :class="item.approvalType === 'SALE_REVERSAL' ? 'border-amber-500/40 ring-1 ring-amber-500/15' : 'border-outline-variant'"
        >
          <!-- Header row -->
          <div class="flex items-start justify-between gap-3">
            <div class="flex flex-wrap items-center gap-1.5">
              <span
                class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border"
                :class="getTypeBadgeClass(item.approvalType)"
              >
                {{ getTypeLabel(item.approvalType) }}
              </span>
              <span
                v-if="item.shiftStatus"
                class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border"
                :class="item.shiftStatus === 'CLOSED' ? 'bg-slate-500/10 text-slate-700 border-slate-500/30' : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'"
              >
                {{ item.shiftStatus === 'CLOSED' ? ($t('cashierApprovals.closedShiftBadge') || 'Closed Shift') : ($t('cashierApprovals.openShiftBadge') || 'Open Shift') }}
              </span>
            </div>
            <span class="text-base font-black font-mono text-primary shrink-0">
              {{ formatCurrency(item.amount, currency) }}
            </span>
          </div>

          <!-- Details -->
          <div class="space-y-1 text-xs">
            <div class="flex items-center justify-between text-on-surface-variant">
              <span>{{ $t('cashierApprovals.requestedBy') || 'Requested by' }}: <strong class="text-on-surface">{{ item.requestedByName || 'Supervisor' }}</strong></span>
              <span class="font-mono text-[11px]">{{ formatDateTime(item.createdAt) }}</span>
            </div>
            <p v-if="extractReason(item) || item.notes" class="text-on-surface bg-surface-container-low p-2.5 rounded-xl border border-outline-variant/50 leading-relaxed">
              {{ extractReason(item) || item.notes }}
            </p>
          </div>

          <!-- Context notice for SALE_REVERSAL -->
          <div
            v-if="item.approvalType === 'SALE_REVERSAL'"
            class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-start gap-2"
          >
            <AlertTriangle class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {{ item.shiftStatus === 'CLOSED'
                ? ($t('cashierApprovals.closedShiftReversalHint') || 'Approving confirms this cash sale reversal. Inventory will be restored and the closed shift\'s expected cash and discrepancy will be recalculated.')
                : ($t('cashierApprovals.openShiftReversalHint') || 'Approving confirms this cash sale reversal and deducts the amount from your current open cash drawer.') }}
            </span>
          </div>

          <!-- Inline reject reason input -->
          <div v-if="rejectingId === item.id" class="space-y-2 pt-1 animate-fade-in">
            <input
              type="text"
              v-model="rejectReasonInput"
              :placeholder="$t('cashierApprovals.rejectReasonPlaceholder') || 'Enter reason for rejecting (optional)...'"
              class="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-outline-variant focus:border-error outline-none text-on-surface"
            />
            <div class="flex justify-end gap-2">
              <button
                type="button"
                @click="cancelReject"
                class="px-3 py-1.5 rounded-lg text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer border border-outline-variant bg-transparent"
              >
                {{ $t('common.cancel') || 'Cancel' }}
              </button>
              <button
                type="button"
                @click="confirmReject(item.id)"
                :disabled="actioningId === item.id"
                class="px-3 py-1.5 rounded-lg text-xs font-bold bg-error text-white hover:bg-opacity-90 cursor-pointer border-0 disabled:opacity-50"
              >
                {{ actioningId === item.id ? ($t('common.processing') || 'Processing...') : ($t('cashierApprovals.confirmReject') || 'Confirm Reject') }}
              </button>
            </div>
          </div>

          <!-- Actions -->
          <div v-else class="flex items-center justify-end gap-2 pt-1 border-t border-outline-variant/40">
            <button
              type="button"
              @click="startReject(item.id)"
              :disabled="actioningId === item.id"
              class="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 border border-rose-500/20 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <X class="w-3.5 h-3.5" />
              <span>{{ $t('cashierApprovals.rejectBtn') || 'Reject' }}</span>
            </button>
            <button
              type="button"
              @click="handleApprove(item.id)"
              :disabled="actioningId === item.id"
              class="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer border-0 shadow-xs disabled:opacity-50"
            >
              <Loader2 v-if="actioningId === item.id" class="w-3.5 h-3.5 animate-spin" />
              <CheckCircle2 v-else class="w-3.5 h-3.5" />
              <span>{{ $t('cashierApprovals.approveBtn') || 'Approve & Confirm' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { RefreshCw, Loader2, CheckCircle2, X, AlertTriangle } from 'lucide-vue-next';
import Modal from '../common/Modal.vue';
import { useAppViewModel } from '../../viewmodels/useAppViewModel';
import { formatCurrency } from '../../models/mockData';
import type { CashierApprovalType, CashierPendingApproval } from '../../models/types';
import { t } from '../../i18n';

const props = defineProps<{
  isOpen: boolean;
  onClose: () => void;
}>();

const vm = useAppViewModel();
const pendingApprovals = computed(() => vm.pendingCashierApprovals.value);
const isLoading = computed(() => vm.isLoadingCashierApprovals.value);
const currency = computed(() => vm.settings.value.currency || 'TZS');

const actioningId = ref<string | null>(null);
const rejectingId = ref<string | null>(null);
const rejectReasonInput = ref('');

watch(() => props.isOpen, (open) => {
  if (open) {
    rejectingId.value = null;
    rejectReasonInput.value = '';
    vm.fetchPendingCashierApprovals({ suppressToast: false });
  }
});

const handleRefresh = async () => {
  await vm.fetchPendingCashierApprovals({ suppressToast: false });
};

const handleApprove = async (id: string) => {
  actioningId.value = id;
  try {
    await vm.approveCashierApproval(id);
  } finally {
    actioningId.value = null;
  }
};

const startReject = (id: string) => {
  rejectingId.value = id;
  rejectReasonInput.value = '';
};

const cancelReject = () => {
  rejectingId.value = null;
  rejectReasonInput.value = '';
};

const confirmReject = async (id: string) => {
  actioningId.value = id;
  try {
    const ok = await vm.rejectCashierApproval(id, rejectReasonInput.value.trim() || undefined);
    if (ok) {
      rejectingId.value = null;
      rejectReasonInput.value = '';
    }
  } finally {
    actioningId.value = null;
  }
};

const extractReason = (item: CashierPendingApproval): string => {
  if (item.payloadSnapshot) {
    try {
      const parsed = JSON.parse(item.payloadSnapshot);
      if (parsed?.reason) return String(parsed.reason);
    } catch {
      // fallback to notes
    }
  }
  return item.notes || '';
};

const getTypeLabel = (type: CashierApprovalType): string => {
  switch (type) {
    case 'SALE_REVERSAL': return t('cashierApprovals.typeSaleReversal') || 'Cash Sale Reversal';
    case 'SUPPLIER_PAYMENT': return t('cashierApprovals.typeSupplierPayment') || 'Supplier Cash Payment';
    case 'CASH_PURCHASE': return t('cashierApprovals.typeCashPurchase') || 'Cash Purchase';
    case 'EXPENSE_PAYOUT': return t('cashierApprovals.typeExpensePayout') || 'Expense Payout';
    default: return type;
  }
};

const getTypeBadgeClass = (type: CashierApprovalType): string => {
  switch (type) {
    case 'SALE_REVERSAL': return 'bg-amber-500/15 text-amber-800 border-amber-500/30';
    case 'SUPPLIER_PAYMENT': return 'bg-blue-500/15 text-blue-800 border-blue-500/30';
    case 'CASH_PURCHASE': return 'bg-purple-500/15 text-purple-800 border-purple-500/30';
    default: return 'bg-surface-container text-on-surface border-outline-variant';
  }
};

const formatDateTime = (iso?: string): string => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
};
</script>
