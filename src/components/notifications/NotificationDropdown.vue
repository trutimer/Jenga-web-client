<template>
  <div class="relative font-sans" ref="dropdownRef">
    <!-- Bell Trigger Button -->
    <button
      @click="toggleDropdown"
      class="relative p-2.5 hover:bg-surface-container rounded-full transition-colors flex items-center justify-center cursor-pointer text-on-surface-variant hover:text-on-surface"
      :class="isOpen ? 'bg-surface-container text-primary' : ''"
      :title="$t('notifications.title')"
      type="button"
    >
      <Bell class="w-5 h-5 stroke-[2px]" :class="hasUnread ? 'text-on-surface' : ''" />

      <!-- Unread Counter Badge -->
      <span
        v-if="badgeText"
        class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-error text-white font-mono text-[10px] font-black rounded-full flex items-center justify-center border-2 border-surface shadow-xs animate-scale-in select-none"
      >
        {{ badgeText }}
      </span>
    </button>

    <!-- Backdrop for click outside -->
    <div
      v-if="isOpen"
      @click="isOpen = false"
      class="fixed inset-0 z-40"
    ></div>

    <!-- Dropdown Panel -->
    <div
      v-if="isOpen"
      class="fixed inset-x-3 top-[4.5rem] sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2.5 w-auto sm:w-96 sm:max-w-[calc(100vw-2rem)] bg-surface rounded-2xl border border-outline-variant shadow-2xl z-50 flex flex-col overflow-hidden animate-fade-down max-h-[calc(100dvh-5.5rem)] sm:max-h-[85vh]"
    >
      <!-- Header -->
      <div class="p-4 border-b border-outline-variant/60 bg-surface-container-lowest/80 backdrop-blur-sm flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <div class="w-8 h-8 rounded-lg bg-primary-container/30 text-primary flex items-center justify-center shrink-0">
            <BellRing class="w-4 h-4" />
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-sm font-black text-on-surface tracking-tight">{{ $t('notifications.title') }}</h3>
              <span
                v-if="unreadCount > 0"
                class="px-2 py-0.2 bg-primary/10 text-primary border border-primary/20 text-[10px] font-mono font-bold rounded-full shrink-0"
              >
                {{ $t('notifications.newBadge', { count: unreadCount }) }}
              </span>
            </div>
            <p class="text-[11px] text-on-surface-variant font-medium truncate">
              {{ appVm.activeBranchName.value ? `${appVm.activeBranchName.value} • ` : '' }}{{ $t('notifications.subtitle') }}
            </p>
          </div>
        </div>

        <!-- Mark All as Read Button -->
        <button
          v-if="unreadCount > 0"
          @click="handleMarkAllAsRead"
          :disabled="isActionLoading"
          class="text-[11px] font-bold text-primary hover:text-primary/80 hover:underline flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50 shrink-0"
          :title="$t('notifications.markAllRead')"
        >
          <CheckCheck class="w-3.5 h-3.5" />
          <span>{{ $t('notifications.markAllRead') }}</span>
        </button>
      </div>

      <!-- Web Desktop Notification Permission Prompt Banner -->
      <div
        v-if="!isElectronApp && permissionState === 'default' && !hasDismissedPrompt"
        class="px-4 py-2.5 bg-primary/10 border-b border-primary/20 flex items-center justify-between gap-3 text-xs animate-fade-in"
      >
        <div class="flex items-center gap-2 text-on-surface">
          <Laptop class="w-4 h-4 text-primary shrink-0" />
          <span class="leading-tight text-[11px] font-medium">
            Enable desktop notifications & badge on your computer.
          </span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            @click="handleRequestPermission"
            class="px-2.5 py-1 bg-primary text-on-primary font-bold text-[10px] rounded-lg hover:bg-primary/90 transition-all cursor-pointer shadow-xs"
          >
            Enable
          </button>
          <button
            type="button"
            @click="hasDismissedPrompt = true"
            class="p-1 text-on-surface-variant hover:text-on-surface rounded transition-colors cursor-pointer"
            title="Dismiss"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <!-- Filter Tabs -->
      <div class="px-4 pt-2.5 pb-2 bg-surface-container-lowest border-b border-outline-variant/40 flex items-center gap-2 text-xs">
        <button
          @click="setFilter(false)"
          class="px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5"
          :class="!unreadOnlyFilter ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface-variant hover:bg-surface-container'"
        >
          <span>{{ $t('notifications.all') }}</span>
          <span class="text-[10px] font-mono opacity-80" v-if="notifications.length">({{ notifications.length }})</span>
        </button>

        <button
          @click="setFilter(true)"
          class="px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5"
          :class="unreadOnlyFilter ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface-variant hover:bg-surface-container'"
        >
          <span>{{ $t('notifications.unread') }}</span>
          <span
            v-if="unreadCount > 0"
            class="text-[10px] font-mono px-1.5 py-0.2 rounded-full"
            :class="unreadOnlyFilter ? 'bg-white/20 text-white' : 'bg-error text-white'"
          >
            {{ unreadCount }}
          </span>
        </button>

        <button
          @click="refreshInbox"
          class="ml-auto p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
          :title="$t('notifications.refresh')"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="isLoading ? 'animate-spin text-primary' : ''" />
        </button>
      </div>

      <!-- Notifications List Area -->
      <div class="flex-1 min-h-0 overflow-y-auto sm:max-h-[55vh] divide-y divide-outline-variant/40 bg-surface">
        <!-- Loading State -->
        <div v-if="isLoading && notifications.length === 0" class="py-12 flex flex-col items-center justify-center gap-2 text-on-surface-variant">
          <Loader2 class="w-6 h-6 animate-spin text-primary" />
          <span class="text-xs font-semibold">{{ $t('notifications.loading') }}</span>
        </div>

        <!-- Empty State -->
        <div
          v-else-if="filteredNotifications.length === 0"
          class="py-12 px-6 flex flex-col items-center justify-center text-center gap-3"
        >
          <div class="w-12 h-12 rounded-2xl bg-surface-container-high flex items-center justify-center text-on-surface-variant">
            <Inbox class="w-6 h-6 stroke-[1.5px]" />
          </div>
          <div>
            <h4 class="text-xs font-bold text-on-surface">
              {{ unreadOnlyFilter ? $t('notifications.noUnread') : $t('notifications.inboxClean') }}
            </h4>
            <p class="text-[11px] text-on-surface-variant mt-0.5 max-w-[220px]">
              {{ unreadOnlyFilter ? $t('notifications.allCaughtUp') : $t('notifications.noAlerts') }}
            </p>
          </div>
        </div>

        <!-- Notification Item Card -->
        <div
          v-for="item in filteredNotifications"
          :key="item.recipientId"
          @click="handleCardClick(item, $event)"
          class="p-3.5 hover:bg-surface-container-low/70 transition-colors flex flex-col gap-2 relative group cursor-pointer"
          :class="isItemUnread(item) ? 'bg-primary/5' : 'bg-surface'"
        >
          <!-- Top Row: Icon, Priority Chip, Branch, Time, Unread Dot -->
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <!-- Type Icon -->
              <div
                class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                :class="getTypeIconClass(item.type, item.priority)"
              >
                <component :is="getTypeIcon(item.type)" class="w-4 h-4" />
              </div>

              <!-- Priority Badge -->
              <span
                class="px-2 py-0.5 rounded text-[9px] font-mono font-extrabold uppercase tracking-wider shrink-0"
                :class="getPriorityBadgeClass(item.priority)"
              >
                {{ getPriorityText(item.priority) }}
              </span>

              <!-- Branch Tag -->
              <span
                v-if="item.branchName"
                class="text-[10px] text-on-surface-variant/80 font-semibold truncate max-w-[100px]"
                :title="item.branchName"
              >
                • {{ item.branchName }}
              </span>
            </div>

            <!-- Time & Unread Status -->
            <div class="flex items-center gap-1.5 shrink-0">
              <span class="text-[10px] font-medium text-on-surface-variant">
                {{ formatRelativeTime(item.createdAt) }}
              </span>
              <span
                v-if="isItemUnread(item)"
                class="w-2 h-2 rounded-full bg-primary ring-2 ring-primary/20 shrink-0"
                :title="$t('notifications.unread')"
              ></span>
            </div>
          </div>

          <!-- Middle Row: Title & Message -->
          <div class="pl-9 pr-1">
            <h4
              class="text-xs tracking-tight"
              :class="isItemUnread(item) ? 'font-bold text-on-surface' : 'font-semibold text-on-surface/80'"
            >
              {{ item.title }}
            </h4>
            <p 
              class="text-[11px] font-normal mt-0.5 leading-relaxed"
              :class="isItemUnread(item) ? 'text-on-surface-variant' : 'text-on-surface-variant/70'"
            >
              {{ item.message }}
            </p>
          </div>

          <!-- Bottom Row Actions -->
          <div class="pl-9 pr-1 pt-1 flex items-center justify-between text-[11px]">
            <!-- Action URL (if present) OR Maker-Checker Notification -->
            <div>
              <button
                v-if="item.actionUrl || isMakerCheckerNotification(item)"
                @click.stop="handleActionNavigate(item)"
                class="view-details-btn text-primary font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>{{ $t('common.viewDetails') }}</span>
                <ArrowRight class="w-3 h-3" />
              </button>
            </div>

            <!-- Item Controls: Mark Read & Dismiss -->
            <div class="flex items-center gap-3 ml-auto opacity-80 group-hover:opacity-100 transition-opacity">
              <button
                v-if="isItemUnread(item)"
                @click.stop="handleMarkRead(item.recipientId)"
                class="text-on-surface-variant hover:text-primary flex items-center gap-1 cursor-pointer font-medium"
                :title="$t('notifications.markReadTooltip')"
              >
                <Check class="w-3 h-3" />
                <span>{{ $t('common.read') || 'Soma' }}</span>
              </button>

              <button
                @click.stop="handleArchive(item.recipientId)"
                class="text-on-surface-variant hover:text-error flex items-center gap-1 cursor-pointer font-medium"
                :title="$t('common.delete')"
              >
                <Trash2 class="w-3 h-3" />
                <span>{{ $t('common.delete') }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="p-3 bg-surface-container-lowest border-t border-outline-variant/60 flex items-center justify-between text-xs text-on-surface-variant font-medium">
        <div class="flex items-center gap-2">
          <span class="text-[11px] font-mono">
            {{ $t('common.total') }}: <strong class="text-on-surface">{{ notifications.length }}</strong>
          </span>
          <span class="text-outline-variant/80">•</span>
          <!-- Desktop / System badge status -->
          <div class="flex items-center gap-1.5 text-[10px] font-medium">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span v-if="isElectronApp">Desktop App</span>
            <span v-else-if="permissionState === 'granted'">Desktop Alerts On</span>
            <button
              v-else
              type="button"
              @click="handleRequestPermission"
              class="text-primary hover:underline font-bold cursor-pointer"
            >
              Turn on alerts
            </button>
          </div>
        </div>
        <button
          @click="isOpen = false"
          class="font-bold text-primary hover:underline cursor-pointer text-[11px]"
        >
          {{ $t('common.close') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useNotificationViewModel } from '../../viewmodels/useNotificationViewModel';
import { useAppViewModel } from '../../viewmodels/useAppViewModel';
import type { NotificationType, NotificationPriority, NotificationInboxItem } from '../../models/types';
import { t } from '../../i18n';
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  Trash2,
  Inbox,
  RefreshCw,
  Loader2,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  Clock,
  UserCheck,
  Sparkles,
  Megaphone,
  Info,
  Laptop,
  X
} from 'lucide-vue-next';
import { isElectron } from '../../services/offlineSalesService';
import { desktopNotificationService } from '../../services/desktopNotificationService';

const router = useRouter();
const vm = useNotificationViewModel();
const appVm = useAppViewModel();

const isElectronApp = computed(() => isElectron());
const permissionState = ref(desktopNotificationService.getPermissionState());
const hasDismissedPrompt = ref(false);

const handleRequestPermission = async () => {
  await desktopNotificationService.requestPermission();
  permissionState.value = desktopNotificationService.getPermissionState();
};

const {
  unreadCount,
  badgeText,
  hasUnread,
  notifications,
  isLoading,
  isActionLoading,
  unreadOnlyFilter,
  fetchNotifications,
  markAsRead,
  markAllAsRead,
  archiveNotification,
  startPolling,
  stopPolling,
  formatRelativeTime
} = vm;

const isOpen = ref(false);
const dropdownRef = ref<HTMLElement | null>(null);

const isItemUnread = (item: NotificationInboxItem): boolean => {
  if (item.isRead !== undefined) return !item.isRead;
  if ((item as any).read !== undefined) return !(item as any).read;
  return !item.readAt;
};

const isMakerCheckerNotification = (item?: NotificationInboxItem | null): boolean => {
  if (!item) return false;

  const typeStr = String(item.type || '').toUpperCase();
  if (
    typeStr.includes('MAKER') ||
    typeStr.includes('CHECKER') ||
    typeStr.includes('APPROVAL')
  ) {
    return true;
  }

  if (item.metadata && typeof item.metadata === 'object') {
    const metaStr = JSON.stringify(item.metadata).toUpperCase();
    if (
      metaStr.includes('MAKER') ||
      metaStr.includes('CHECKER') ||
      metaStr.includes('APPROVAL')
    ) {
      return true;
    }
  }

  const text = `${item.title || ''} ${item.message || ''}`.toLowerCase();
  if (
    text.includes('approval') ||
    text.includes('maker-checker') ||
    text.includes('maker checker') ||
    text.includes('dual-authorization') ||
    text.includes('dual authorization') ||
    text.includes('checker decision') ||
    text.includes('pending authorization')
  ) {
    return true;
  }

  if (item.actionUrl) {
    const urlLower = item.actionUrl.toLowerCase();
    if (
      urlLower.includes('maker-checker') ||
      urlLower.includes('pending-approvals') ||
      urlLower.includes('approvals')
    ) {
      return true;
    }
  }

  return false;
};

const filteredNotifications = computed(() => {
  if (unreadOnlyFilter.value) {
    return notifications.value.filter((n) => isItemUnread(n));
  }
  return notifications.value;
});

const toggleDropdown = async () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    await fetchNotifications(true);
  }
};

const setFilter = async (unreadOnly: boolean) => {
  unreadOnlyFilter.value = unreadOnly;
  await fetchNotifications(true);
};

const refreshInbox = async () => {
  await fetchNotifications(true);
};

const handleMarkRead = async (recipientId: string) => {
  await markAsRead(recipientId);
};

const handleMarkAllAsRead = async () => {
  await markAllAsRead();
};

const handleArchive = async (recipientId: string) => {
  await archiveNotification(recipientId);
};

const handleActionNavigate = async (item: NotificationInboxItem) => {
  if (isItemUnread(item)) {
    await markAsRead(item.recipientId);
  }
  isOpen.value = false;

  // If user is CASHIER, open Cashier Approvals modal for drawer/reversal requests rather than Maker-Checker settings
  const isCashierUser = String(appVm.userRole.value || '').toUpperCase() === 'CASHIER';
  const typeUpper = String(item.type || '').toUpperCase();
  if (isCashierUser && (typeUpper === 'REVERSAL_TRANSACTION' || typeUpper === 'CASH_MOVEMENT' || isMakerCheckerNotification(item))) {
    appVm.fetchPendingCashierApprovals({ suppressToast: true });
    appVm.showCashierApprovalsModal.value = true;
    return;
  }

  // If notification is of type maker-checker (approval), redirect user to "Pending Approvals Queue"
  if (isMakerCheckerNotification(item)) {
    const currentRoute = router.currentRoute.value;
    const isAlreadyOnPendingQueue =
      currentRoute.path === '/settings' &&
      currentRoute.query.section === 'maker-checker' &&
      currentRoute.query.tab === 'pending';

    if (isAlreadyOnPendingQueue) {
      window.dispatchEvent(new CustomEvent('refresh-pending-approvals'));
    } else {
      router.push({
        path: '/settings',
        query: { section: 'maker-checker', tab: 'pending' }
      });
    }
    return;
  }

  if (item.actionUrl) {
    if (item.actionUrl.startsWith('http://') || item.actionUrl.startsWith('https://')) {
      window.open(item.actionUrl, '_blank');
    } else {
      router.push(item.actionUrl);
    }
  }
};

const handleCardClick = async (item: NotificationInboxItem, event: MouseEvent) => {
  const target = event.target as HTMLElement;
  if (target.closest('button:not(.view-details-btn)')) {
    return;
  }
  await handleActionNavigate(item);
};

const getTypeIcon = (type: NotificationType) => {
  const typeStr = String(type || '').toUpperCase();
  if (typeStr.includes('MAKER') || typeStr.includes('CHECKER') || typeStr.includes('APPROVAL')) {
    return ShieldCheck;
  }
  switch (type) {
    case 'FRAUD_ALERT':
      return ShieldAlert;
    case 'LICENSE_EXPIRATION':
      return Clock;
    case 'CASHIER_ACTIVITY':
      return UserCheck;
    case 'SYSTEM_UPDATE':
      return Sparkles;
    case 'GENERAL_ANNOUNCEMENT':
      return Megaphone;
    default:
      return Info;
  }
};

const getTypeIconClass = (type: NotificationType, priority: NotificationPriority) => {
  const typeStr = String(type || '').toUpperCase();
  if (typeStr.includes('MAKER') || typeStr.includes('CHECKER') || typeStr.includes('APPROVAL')) {
    return 'bg-amber-100 text-amber-800 border border-amber-200/50';
  }
  if (priority === 'CRITICAL' || type === 'FRAUD_ALERT') {
    return 'bg-error-container/40 text-error';
  }
  if (priority === 'HIGH' || type === 'LICENSE_EXPIRATION') {
    return 'bg-amber-100 text-amber-800';
  }
  if (type === 'CASHIER_ACTIVITY') {
    return 'bg-emerald-100 text-emerald-800';
  }
  return 'bg-primary-container/40 text-primary';
};

const getPriorityBadgeClass = (priority: NotificationPriority) => {
  switch (priority) {
    case 'CRITICAL':
      return 'bg-error/15 text-error border border-error/30';
    case 'HIGH':
      return 'bg-amber-500/15 text-amber-800 border border-amber-500/30';
    case 'LOW':
      return 'bg-surface-container-high text-on-surface-variant border border-outline-variant';
    case 'NORMAL':
    default:
      return 'bg-primary-container/50 text-primary border border-primary/20';
  }
};

const getPriorityText = (priority?: string) => {
  switch (priority?.toUpperCase()) {
    case 'CRITICAL': return t('notifications.critical');
    case 'HIGH': return t('notifications.high');
    case 'LOW': return t('notifications.low');
    case 'NORMAL':
    default:
      return t('notifications.normal');
  }
};

onMounted(() => {
  startPolling(30000);
});

watch(
  () => [appVm.activeBranchId.value, appVm.activeStoreId.value],
  ([newBranch, newStore], [oldBranch, oldStore]) => {
    if (newBranch !== oldBranch || newStore !== oldStore) {
      vm.refreshForBranchChange();
      if (isOpen.value) {
        fetchNotifications(true);
      }
    }
  }
);

onUnmounted(() => {
  stopPolling();
});
</script>
