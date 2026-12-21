<template>
  <header class="bg-surface border-b border-outline-variant flex justify-between items-center w-full px-6 md:px-8 h-16 z-30 sticky top-0 shrink-0 font-sans">
    <div class="flex items-center gap-4">
      <button 
        v-if="userRole !== 'CASHIER'"
        @click="$emit('mobileMenuToggle')"
        class="md:hidden text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-colors cursor-pointer"
      >
        <Menu class="w-5 h-5" />
      </button>

      <!-- Modules & Access Menu for CASHIER -->
      <div v-if="userRole === 'CASHIER'" class="relative ml-2">
        <button 
          @click="modulesMenuOpen = !modulesMenuOpen"
          class="flex items-center gap-2 px-3.5 py-1.5 bg-primary-container/30 border border-primary/30 text-primary rounded-xl font-bold text-xs hover:bg-primary-container/50 transition-all cursor-pointer shadow-xs"
        >
          <LayoutGrid class="w-4 h-4" />
          <span>{{ $t('topNav.modulesAndAccess') }}</span>
          <ChevronDown class="w-3.5 h-3.5 transition-transform" :class="modulesMenuOpen ? 'rotate-180' : ''" />
        </button>

        <!-- Dropdown Backdrop -->
        <div v-if="modulesMenuOpen" @click="modulesMenuOpen = false" class="fixed inset-0 z-40"></div>

        <!-- Expanded Modules Mega Dropdown -->
        <div 
          v-if="modulesMenuOpen"
          class="absolute left-0 top-full mt-2 w-80 sm:w-96 bg-surface rounded-2xl border border-outline-variant shadow-2xl p-4 z-50 flex flex-col gap-3 animate-fade-down"
        >
          <div class="flex items-center justify-between border-b border-outline-variant/60 pb-2.5">
            <div class="flex items-center gap-2">
              <Shield class="w-4 h-4 text-primary" />
              <span class="text-xs font-black uppercase tracking-wider text-on-surface font-mono">{{ $t('topNav.assignedModules') }}</span>
            </div>
            <button 
              @click="navigateToModule('/checkout')"
              class="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <ShoppingCart class="w-3.5 h-3.5" />
              <span>{{ $t('topNav.checkoutPos') }}</span>
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
            <!-- POS Checkout (Always active for cashier) -->
            <button 
              @click="navigateToModule('/checkout')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'checkout' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <ShoppingCart class="w-3.5 h-3.5 text-primary" />
                  {{ $t('topNav.checkoutPos') }}
                </span>
                <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">POS</span>
              </div>
              <span class="text-[11px] text-on-surface-variant/70 line-clamp-1">{{ $t('topNav.processSalesTerminal') }}</span>
            </button>

            <!-- Inventory Module -->
            <button 
              v-if="vm.hasPermission('inventory:view')"
              @click="navigateToModule('/inventory')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'inventory' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <Package class="w-3.5 h-3.5 text-primary" />
                  {{ $t('sidebar.inventory') }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1 mt-1">
                <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-surface-container-high text-on-surface-variant">{{ $t('common.view').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('inventory:create')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-primary-container/40 text-primary">{{ $t('common.add').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('inventory:edit')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">{{ $t('common.edit').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('inventory:delete')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-error/10 text-error">{{ $t('common.delete').toUpperCase() }}</span>
              </div>
            </button>

            <!-- Purchases Module -->
            <button 
              v-if="vm.hasPermission('inventory:view')"
              @click="navigateToModule('/purchases')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'purchases' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <ShoppingBag class="w-3.5 h-3.5 text-primary" />
                  {{ $t('topNav.purchases') }}
                </span>
                <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-primary-container/30 text-primary">{{ $t('topNav.invoicesBadge') }}</span>
              </div>
              <span class="text-[11px] text-on-surface-variant/70 line-clamp-1">{{ $t('topNav.managePurchasesDesc') }}</span>
            </button>

            <!-- Customers Module -->
            <button 
              v-if="vm.hasPermission('customers:view')"
              @click="navigateToModule('/customers')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'customers' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <Users class="w-3.5 h-3.5 text-primary" />
                  {{ $t('sidebar.customers') }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1 mt-1">
                <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-surface-container-high text-on-surface-variant">{{ $t('common.view').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('customers:create')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-primary-container/40 text-primary">{{ $t('common.add').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('customers:edit')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">{{ $t('common.edit').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('customers:delete')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-error/10 text-error">{{ $t('common.delete').toUpperCase() }}</span>
              </div>
            </button>

            <!-- Suppliers Module -->
            <button 
              v-if="vm.hasPermission('suppliers:view')"
              @click="navigateToModule('/suppliers')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'suppliers' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <Truck class="w-3.5 h-3.5 text-primary" />
                  {{ $t('sidebar.suppliers') }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1 mt-1">
                <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-surface-container-high text-on-surface-variant">{{ $t('common.view').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('suppliers:create')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-primary-container/40 text-primary">{{ $t('common.add').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('suppliers:edit')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">{{ $t('common.edit').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('suppliers:delete')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-error/10 text-error">{{ $t('common.delete').toUpperCase() }}</span>
              </div>
            </button>

            <!-- Reports Module -->
            <button 
              v-if="vm.hasPermission('reports:view')"
              @click="navigateToModule('/reports')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'reports' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <BarChart3 class="w-3.5 h-3.5 text-primary" />
                  {{ $t('sidebar.reports') }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1 mt-1">
                <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-surface-container-high text-on-surface-variant">{{ $t('common.view').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('reports:export')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">{{ $t('common.export').toUpperCase() }}</span>
              </div>
            </button>

            <!-- Users Module -->
            <button 
              v-if="vm.hasPermission('users:view')"
              @click="navigateToModule('/users')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'users' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <UserCog class="w-3.5 h-3.5 text-primary" />
                  {{ $t('sidebar.users') }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1 mt-1">
                <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-surface-container-high text-on-surface-variant">{{ $t('common.view').toUpperCase() }}</span>
              </div>
            </button>

            <!-- Device Management Module -->
            <button 
              v-if="canAccessDevicesModule"
              @click="navigateToModule('/devices')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'devices' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <MonitorSmartphone class="w-3.5 h-3.5 text-primary" />
                  {{ $t('sidebar.devices') }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1 mt-1">
                <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-surface-container-high text-on-surface-variant">{{ $t('common.view').toUpperCase() }}</span>
              </div>
            </button>

            <!-- Warehouses & Logistics Module -->
            <button 
              v-if="canAccessWarehousesModule"
              @click="navigateToModule('/warehouses')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView.startsWith('warehouses') ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <Warehouse class="w-3.5 h-3.5 text-primary" />
                  {{ $t('sidebar.warehouses') }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1 mt-1">
                <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-surface-container-high text-on-surface-variant">{{ $t('common.view').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('location:create')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-primary-container/40 text-primary">{{ $t('common.add').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('stock_transfer:create')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">TRANSFER</span>
                <span v-if="vm.hasPermission('stock_transfer:confirm')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">RECEIVE</span>
                <span v-if="vm.hasPermission('inventory:consume')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-800">CONSUME</span>
              </div>
            </button>

            <!-- Finance Module -->
            <button 
              v-if="vm.hasPermission('finance:view')"
              @click="navigateToModule('/finance')"
              class="flex flex-col gap-1 p-3 rounded-xl border transition-colors text-left group cursor-pointer"
              :class="currentView === 'finance' ? 'border-primary bg-primary-container/20' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary'"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-1.5">
                  <Landmark class="w-3.5 h-3.5 text-primary" />
                  {{ $t('sidebar.finance') }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1 mt-1">
                <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-surface-container-high text-on-surface-variant">{{ $t('common.view').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('finance:add_account')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-primary-container/40 text-primary">{{ $t('topNav.addAccount').toUpperCase() }}</span>
                <span v-if="vm.hasPermission('finance:new_journal_entry')" class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">{{ $t('topNav.newJournal').toUpperCase() }}</span>
              </div>
            </button>
          </div>

          <!-- Footer Shortcut -->
          <div class="pt-2 border-t border-outline-variant/60 flex justify-between items-center text-xs">
            <span class="text-on-surface-variant/70 text-[11px]">{{ $t('topNav.desktopPosTerminal') }}</span>
            <button 
              @click="navigateToModule('/checkout')"
              class="font-bold text-primary hover:underline cursor-pointer flex items-center gap-1"
            >
              <span>{{ $t('topNav.returnToCheckout') }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Trailing Actions -->
    <div class="flex items-center gap-3 ml-auto">
      <!-- Notifications (Admins, Managers & Cashiers) -->
      <NotificationDropdown v-if="isStoreAdminOrManager || userRole === 'CASHIER'" />

      <!-- License Expiry Display Button (Web only - hidden on Desktop/Electron) -->
      <button 
        v-if="!isElectron"
        @click="handleExpiryClick"
        class="hidden lg:flex items-center px-4 h-10 rounded-full border text-xs font-semibold transition-all cursor-pointer gap-2 shadow-xs"
        :class="isWithin3Months 
          ? 'border-error text-error bg-error-container/20 hover:bg-error-container/30 animate-zoom-pulse shadow-error/10' 
          : 'border-outline-variant text-on-surface hover:bg-surface-container'"
        :title="isWithin1Month ? $t('topNav.licenseUrgentTooltip') : $t('topNav.licenseDetailsTooltip')"
      >
        <Clock class="w-4 h-4" :class="isWithin3Months ? 'text-error' : 'text-primary'" />
        <span>
          {{ daysUntilExpiry !== null && daysUntilExpiry <= 30 ? $t('topNav.licenseExpiresIn', { days: daysUntilExpiry }) : $t('topNav.licenseExpiresOn', { date: formattedExpiryDate }) }}
        </span>
      </button>

      <!-- Cashier Drawer & Reversal Approvals Button -->
      <button
        v-if="userRole === 'CASHIER'"
        @click="vm.showCashierApprovalsModal.value = true"
        class="hidden sm:flex items-center px-3.5 h-10 rounded-full font-semibold text-xs transition-all cursor-pointer gap-2 border shadow-xs"
        :class="vm.pendingCashierApprovals.value.length > 0
          ? 'bg-amber-500/15 text-amber-800 border-amber-500/40 hover:bg-amber-500/25'
          : 'bg-surface-container text-on-surface border-outline-variant hover:bg-surface-variant'"
        :title="$t('cashierApprovals.modalTitle') || 'Cashier Drawer Approvals'"
      >
        <ShieldCheck class="w-4 h-4 text-primary" />
        <span>{{ $t('cashierApprovals.navBtn') || 'Approvals' }}</span>
        <span
          v-if="vm.pendingCashierApprovals.value.length > 0"
          class="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black bg-amber-600 text-white animate-pulse leading-none"
        >
          {{ vm.pendingCashierApprovals.value.length }}
        </span>
      </button>

      <!-- Shift Sales Button -->
      <button 
        v-if="userRole === 'CASHIER'"
        @click="router.push('/shift-sales')"
        class="hidden sm:flex items-center px-4 h-10 rounded-full bg-primary text-on-primary font-semibold text-xs hover:bg-opacity-90 active:scale-95 transition-all cursor-pointer gap-2 shadow-sm"
      >
        <List class="w-4 h-4" />
        <span>{{ $t('topNav.shiftSales') }}</span>
      </button>

      <!-- Store & Branch Context Switcher (Dynamic for multi-store or multi-branch users) -->
      <div v-if="canSwitchContext" class="relative">
        <button 
          @click="contextMenuOpen = !contextMenuOpen"
          class="flex items-center gap-2 px-3 sm:px-3.5 h-10 rounded-full bg-primary-container/25 border border-primary/30 text-primary font-bold text-xs hover:bg-primary-container/45 active:scale-95 transition-all cursor-pointer shadow-xs max-w-[220px] sm:max-w-[280px]"
          :title="$t('topNav.switchBranchTooltip')"
        >
          <Building2 class="w-4 h-4 shrink-0 text-primary" />
          <div class="flex items-center gap-1.5 truncate text-left">
            <span v-if="vm.userStores.value.length > 1 && currentStoreName" class="font-extrabold text-on-surface truncate hidden sm:inline">
              {{ currentStoreName }}
            </span>
            <span v-if="vm.userStores.value.length > 1 && currentStoreName" class="text-outline shrink-0 hidden sm:inline">•</span>
            <span class="truncate text-primary">
              {{ currentBranchName }}
            </span>
          </div>
          <ChevronDown class="w-3.5 h-3.5 shrink-0 transition-transform duration-200" :class="contextMenuOpen ? 'rotate-180' : ''" />
        </button>

        <!-- Dropdown Backdrop -->
        <div v-if="contextMenuOpen" @click="contextMenuOpen = false" class="fixed inset-0 z-40"></div>

        <!-- Expanded Context Dropdown Panel -->
        <div 
          v-if="contextMenuOpen"
          class="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-surface rounded-2xl border border-outline-variant shadow-2xl p-4 z-50 flex flex-col gap-3 animate-fade-down"
        >
          <!-- Header -->
          <div class="flex items-center justify-between border-b border-outline-variant/60 pb-2.5">
            <div class="flex items-center gap-2">
              <Building2 class="w-4 h-4 text-primary" />
              <span class="text-xs font-black uppercase tracking-wider text-on-surface font-mono">
                {{ vm.userStores.value.length > 1 ? $t('selectBranch.title') : $t('topNav.switchBranch') }}
              </span>
            </div>
            <button 
              @click="openFullScreenBranchSelector"
              class="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{{ $t('common.viewAll') || 'Full View' }}</span>
              <ArrowRight class="w-3 h-3" />
            </button>
          </div>

          <!-- Multi-Store Selector (Chips) -->
          <div v-if="vm.userStores.value.length > 1" class="flex flex-col gap-1.5 pb-2 border-b border-outline-variant/60">
            <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-outline">
              {{ $t('selectBranch.selectStore') }}
            </span>
            <div class="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                v-for="st in vm.userStores.value"
                :key="st.id"
                type="button"
                @click="onNavSelectStore(st.id)"
                class="px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border"
                :class="dropdownSelectedStoreId === st.id 
                  ? 'bg-primary text-on-primary border-primary shadow-xs' 
                  : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'"
              >
                {{ st.name }}
              </button>
            </div>
          </div>

          <!-- Branches List for current/selected store -->
          <div class="flex flex-col gap-1 max-h-60 overflow-y-auto pr-1">
            <button
              v-for="b in dropdownBranches"
              :key="b.id"
              type="button"
              @click="onSwitchBranch(b)"
              class="flex items-center justify-between p-2.5 rounded-xl border transition-all text-left group cursor-pointer"
              :class="activeBranchId === b.id && dropdownSelectedStoreId === vm.activeStoreId.value
                ? 'border-primary bg-primary-container/20 ring-1 ring-primary'
                : 'border-outline-variant/60 bg-surface-container-lowest hover:border-primary/50 hover:bg-surface-container'"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <div 
                  class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  :class="activeBranchId === b.id && dropdownSelectedStoreId === vm.activeStoreId.value 
                    ? 'bg-primary text-on-primary' 
                    : 'bg-primary/10 text-primary'"
                >
                  <Store class="w-3.5 h-3.5" />
                </div>
                <div class="min-w-0 flex-1">
                  <h5 class="text-xs font-bold text-on-surface truncate group-hover:text-primary transition-colors">
                    {{ b.name }}
                  </h5>
                  <span class="text-[10px] text-on-surface-variant truncate block font-medium">
                    {{ b.location || $t('selectBranch.mainPremises') }}
                  </span>
                </div>
              </div>

              <!-- Active Badge or Switch Arrow -->
              <div class="shrink-0 ml-2">
                <Loader2 v-if="switchingBranchId === b.id" class="w-4 h-4 animate-spin text-primary" />
                <span 
                  v-else-if="activeBranchId === b.id && dropdownSelectedStoreId === vm.activeStoreId.value" 
                  class="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary text-on-primary"
                >
                  Active
                </span>
                <ArrowRight v-else class="w-3.5 h-3.5 text-on-surface-variant/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
              </div>
            </button>
          </div>

          <!-- Footer Shortcut -->
          <div class="pt-2 border-t border-outline-variant/60 flex items-center justify-between text-xs">
            <button 
              @click="openFullScreenBranchSelector"
              class="font-bold text-primary hover:underline cursor-pointer flex items-center gap-1"
            >
              <Building2 class="w-3.5 h-3.5" />
              <span>{{ $t('selectBranch.title') }}</span>
            </button>
            <span class="text-[11px] text-outline font-mono">
              {{ dropdownBranches.length }} {{ $t('selectBranch.storeBranchesCount', { count: dropdownBranches.length }) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Download Desktop App (Web only) -->
      <button 
        v-if="!isElectron"
        @click="showDownloadModal = true"
        class="hidden sm:flex items-center px-4 h-10 rounded-full bg-surface-container border border-outline-variant/60 text-on-surface font-bold text-xs hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer gap-2 shadow-xs"
        :title="$t('topNav.downloadDesktopTooltip')"
      >
        <Download class="w-4 h-4 text-primary" />
        <span>{{ $t('topNav.desktopApp') }}</span>
      </button>

      <!-- Cash Movements Button -->
      <button 
        v-if="userRole === 'CASHIER' && currentView === 'checkout'"
        @click="router.push('/cash-movements')"
        class="hidden sm:flex items-center px-4 h-10 rounded-full bg-surface-container text-on-surface font-semibold text-xs hover:bg-surface-variant active:scale-95 transition-all cursor-pointer gap-2 border border-outline-variant"
      >
        <Coins class="w-4 h-4 text-primary" />
        <span>{{ $t('topNav.cashMovements') }}</span>
      </button>

      <!-- Status Actions -->
      <div class="flex items-center gap-1 text-on-surface-variant">
        <!-- Desktop Auto-Update Status & Restart Button -->
        <AppUpdateBadge />

        <!-- Cloud Sync & Offline Status -->
        <SyncStatusBadge />

        <!-- User Profile Avatar & Dropdown -->
        <div class="relative ml-1.5">
          <button 
            type="button"
            @click="userMenuOpen = !userMenuOpen"
            class="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-primary text-white font-black text-xs sm:text-sm flex items-center justify-center shadow-xs hover:opacity-95 active:scale-95 transition-all cursor-pointer select-none shrink-0"
            :class="userMenuOpen ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface' : ''"
            :title="userFullName"
            aria-label="User Profile Menu"
          >
            <span>{{ userInitials }}</span>
          </button>

          <!-- Dropdown Backdrop -->
          <div v-if="userMenuOpen" @click="userMenuOpen = false" class="fixed inset-0 z-40"></div>

          <!-- Expanded User Profile Dropdown Menu -->
          <div 
            v-if="userMenuOpen"
            class="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-surface rounded-2xl border border-outline-variant shadow-2xl p-2.5 z-50 flex flex-col gap-1.5 animate-fade-down font-sans"
          >
            <!-- User Header Card -->
            <div 
              @click="navigateToProfile"
              class="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer border border-outline-variant/50 flex items-center gap-3 group"
              :title="$t('sidebar.profile') || 'View Profile'"
            >
              <div class="w-10 h-10 rounded-full bg-primary text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                {{ userInitials }}
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-1">
                  <h4 class="text-xs font-bold text-on-surface truncate group-hover:text-primary transition-colors">
                    {{ userFullName }}
                  </h4>
                  <span class="text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-primary-container/30 text-primary shrink-0">
                    {{ userRole || 'USER' }}
                  </span>
                </div>
                <p class="text-[11px] text-on-surface-variant truncate mt-0.5 font-medium">
                  {{ currentBranchName }}
                </p>
              </div>
            </div>

            <!-- Language Switcher Section -->
            <div class="px-3 py-2 flex items-center justify-between gap-2 border-b border-outline-variant/50 text-xs">
              <div class="flex items-center gap-2 text-on-surface-variant font-medium">
                <Globe class="w-4 h-4 text-primary shrink-0" />
                <span>{{ $t('language.selectLanguage') || 'Language' }}</span>
              </div>
              <LanguageSelector variant="buttons" />
            </div>

            <!-- Action Menu Links -->
            <div class="flex flex-col gap-0.5 py-0.5">
              <!-- Help & Documentation -->
              <button 
                type="button"
                @click="handleHelpClick"
                class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-on-surface hover:bg-surface-container-high transition-colors text-left cursor-pointer"
              >
                <HelpCircle class="w-4 h-4 text-primary shrink-0" />
                <span class="flex-1 truncate">{{ $t('sidebar.help') || 'Help & Support' }}</span>
              </button>

              <!-- Lock Screen -->
              <button 
                type="button"
                @click="handleLockClick"
                class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-on-surface hover:bg-surface-container-high transition-colors text-left cursor-pointer"
              >
                <Lock class="w-4 h-4 text-primary shrink-0" />
                <div class="flex-1 min-w-0">
                  <span class="block truncate">{{ $t('auth.lockScreen') || 'Lock Screen' }}</span>
                  <span class="text-[10px] text-on-surface-variant/70 block truncate">{{ $t('auth.lockScreenDesc') || 'Keep shift active' }}</span>
                </div>
              </button>
            </div>

            <div class="h-px bg-outline-variant/60 my-0.5"></div>

            <!-- Logout Button -->
            <button 
              type="button"
              @click="handleLogoutClick"
              class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-error hover:bg-error-container/30 transition-colors text-left cursor-pointer"
            >
              <LogOut class="w-4 h-4 text-error shrink-0" />
              <span class="flex-1 truncate">{{ $t('sidebar.logout') || 'Logout' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Download Desktop App Modal -->
    <DownloadDesktopModal 
      :isOpen="showDownloadModal" 
      :onClose="() => showDownloadModal = false"
    />

    <!-- License Information Modal -->
    <LicenseModal 
      :isOpen="showLicenseModal" 
      :onClose="() => showLicenseModal = false"
    />

    <!-- License Expiry Renewal Alert Modal Popup -->
    <LicenseExpiryAlertModal 
      :isOpen="showExpiryAlertModal" 
      :daysLeft="daysUntilExpiry || 0" 
      :expiresAt="licenseData?.expiresAt" 
      :onClose="closeExpiryAlertModal" 
      :onViewDetails="openFullLicenseFromAlert" 
    />
  </header>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import DownloadDesktopModal from '../common/DownloadDesktopModal.vue';
import LicenseModal from '../common/LicenseModal.vue';
import LicenseExpiryAlertModal from '../common/LicenseExpiryAlertModal.vue';
import SyncStatusBadge from '../SyncStatusBadge.vue';
import AppUpdateBadge from '../AppUpdateBadge.vue';
import NotificationDropdown from '../notifications/NotificationDropdown.vue';
import LanguageSelector from '../common/LanguageSelector.vue';
import { t } from '../../i18n';

import { api } from '../../services/api';
import { showToast } from '../../services/toastService';
import { useAppViewModel } from '../../viewmodels/useAppViewModel';
import { 
  Menu,
  LogOut,
  Lock,
  Coins,
  List,
  Download,
  Building2,
  Clock,
  LayoutGrid,
  ChevronDown,
  Shield,
  ShoppingCart,
  Package,
  Users,
  Truck,
  BarChart3,
  UserCog,
  MonitorSmartphone,
  Landmark,
  ShoppingBag,
  Store,
  ArrowRight,
  Loader2,
  HelpCircle,
  Globe,
  ShieldCheck,
  Warehouse
} from 'lucide-vue-next';

defineProps<{
  brandName?: string;
  lowStockCount: number;
  searchQuery: string;
  userRole?: string | null;
}>();

const emit = defineEmits<{
  (e: 'update:searchQuery', val: string): void;
  (e: 'mobileMenuToggle'): void;
  (e: 'logout'): void;
  (e: 'lock'): void;
}>();

const router = useRouter();
const route = useRoute();
const vm = useAppViewModel();
const { activeBranchId } = vm;

const userMenuOpen = ref(false);

const userFullName = computed(() => {
  return (vm.user.value || localStorage.getItem('cashierName') || 'User').trim();
});

const userInitials = computed(() => {
  const name = userFullName.value;
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0];
  const second = parts[1];
  if (first && second) {
    return (first.charAt(0) + second.charAt(0)).toUpperCase();
  }
  if (first && first.length >= 2) {
    return first.substring(0, 2).toUpperCase();
  }
  if (first && first.length === 1) {
    return first.toUpperCase();
  }
  return 'U';
});

const navigateToProfile = () => {
  userMenuOpen.value = false;
  router.push('/profile');
};

const handleHelpClick = () => {
  userMenuOpen.value = false;
  router.push('/help');
};

const handleLockClick = () => {
  userMenuOpen.value = false;
  emit('lock');
};

const handleLogoutClick = () => {
  userMenuOpen.value = false;
  emit('logout');
};

const modulesMenuOpen = ref(false);
const showDownloadModal = ref(false);
const showLicenseModal = ref(false);
const showExpiryAlertModal = ref(false);

const navigateToModule = (path: string) => {
  modulesMenuOpen.value = false;
  router.push(path);
};

const licenseData = ref<any>(null);

const fetchLicenseInfo = async () => {
  const branchId = activeBranchId.value || localStorage.getItem('branchId');
  if (!branchId || branchId === 'null' || branchId === 'undefined') return;

  try {
    const res = await api.get(`/api/stores/branches/${branchId}/license`, { suppressToast: true });
    if (res) {
      licenseData.value = res;
      if (daysUntilExpiry.value !== null && daysUntilExpiry.value <= 30 && !sessionStorage.getItem('license_alert_dismissed')) {
        showExpiryAlertModal.value = true;
      }
    }
  } catch (err) {
    console.warn('License info fetch in TopNav failed:', err);
  }
};

onMounted(() => {
  fetchLicenseInfo();
  if (vm.userRole.value === 'CASHIER') {
    vm.fetchPendingCashierApprovals({ suppressToast: true });
  }
});

watch(() => activeBranchId.value, () => {
  fetchLicenseInfo();
});

const daysUntilExpiry = computed(() => {
  if (!licenseData.value?.expiresAt) return null;
  const exp = new Date(licenseData.value.expiresAt).getTime();
  const now = new Date().getTime();
  return Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
});

const isWithin3Months = computed(() => {
  if (daysUntilExpiry.value === null) return false;
  return daysUntilExpiry.value <= 90;
});

const isWithin1Month = computed(() => {
  if (daysUntilExpiry.value === null) return false;
  return daysUntilExpiry.value <= 30;
});

const formattedExpiryDate = computed(() => {
  if (!licenseData.value?.expiresAt) return t('topNav.licenseExpiresActive');
  try {
    const d = new Date(licenseData.value.expiresAt);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return licenseData.value.expiresAt;
  }
});

const handleExpiryClick = () => {
  if (isWithin1Month.value) {
    showExpiryAlertModal.value = true;
  } else {
    showLicenseModal.value = true;
  }
};

const closeExpiryAlertModal = () => {
  showExpiryAlertModal.value = false;
  sessionStorage.setItem('license_alert_dismissed', 'true');
};

const openFullLicenseFromAlert = () => {
  showExpiryAlertModal.value = false;
  sessionStorage.setItem('license_alert_dismissed', 'true');
  showLicenseModal.value = true;
};

const isElectron = computed(() => {
  return (typeof window !== 'undefined' && (window as any).ipcRenderer !== undefined) ||
         (typeof navigator !== 'undefined' && navigator.userAgent.toLowerCase().includes(' electron/'));
});

const isAdmin = computed(() => {
  const role = vm.userRole.value || localStorage.getItem('cashierRole');
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
});

const isStoreAdminOrManager = computed(() => {
  const role = vm.userRole.value || localStorage.getItem('cashierRole');
  return role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'MANAGER';
});

const canAccessDevicesModule = computed(() => {
  const role = vm.userRole.value || localStorage.getItem('cashierRole');
  return (
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN' ||
    vm.hasPermission('devices:view') ||
    vm.hasPermission('devices:manage') ||
    vm.hasPermission('devices:deactivate') ||
    vm.hasPermission('device:view') ||
    vm.hasPermission('device:manage')
  );
});

const canAccessWarehousesModule = computed(() => {
  const role = vm.userRole.value || localStorage.getItem('cashierRole');
  return (
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN' ||
    vm.hasPermission('warehouses:view') ||
    vm.hasPermission('location:view') ||
    vm.hasPermission('location:create') ||
    vm.hasPermission('location:edit') ||
    vm.hasPermission('location:delete') ||
    vm.hasPermission('stock_transfer:view') ||
    vm.hasPermission('stock_transfer:create') ||
    vm.hasPermission('stock_transfer:confirm') ||
    vm.hasPermission('stock_transfer:cancel') ||
    vm.hasPermission('inventory:consume')
  );
});

const currentView = computed(() => {
  return route.path.substring(1) || 'dashboard';
});

// Context Switcher State & Handlers
const contextMenuOpen = ref(false);
const switchingBranchId = ref<string | null>(null);
const dropdownSelectedStoreId = ref<string>(vm.activeStoreId.value || localStorage.getItem('storeId') || '');

watch(() => vm.activeStoreId.value, (newStoreId) => {
  if (newStoreId) {
    dropdownSelectedStoreId.value = newStoreId;
  }
}, { immediate: true });

const currentStoreName = computed(() => {
  return vm.activeStoreName.value 
    || vm.userStores.value.find(s => s.id === vm.activeStoreId.value)?.name 
    || vm.settings.value?.name 
    || localStorage.getItem('storeName') 
    || '';
});

const currentBranchName = computed(() => {
  return vm.activeBranchName.value 
    || localStorage.getItem('branchName') 
    || 'Main Branch';
});

const canSwitchContext = computed(() => {
  if (isAdmin.value) return true;
  if (vm.userStores.value && vm.userStores.value.length > 1) return true;
  if (vm.userBranches.value && vm.userBranches.value.length > 1) return true;
  const currentStore = vm.userStores.value?.find(s => s.id === vm.activeStoreId.value);
  if (currentStore && currentStore.branches && currentStore.branches.length > 1) return true;
  return false;
});

const dropdownBranches = computed(() => {
  const targetId = dropdownSelectedStoreId.value || vm.activeStoreId.value;
  const store = vm.userStores.value.find(s => s.id === targetId);
  if (store && store.branches && store.branches.length > 0) {
    return store.branches;
  }
  return vm.userBranches.value || [];
});

const onNavSelectStore = (storeId: string) => {
  dropdownSelectedStoreId.value = storeId;
};

const onSwitchBranch = async (b: any) => {
  if (switchingBranchId.value) return;
  switchingBranchId.value = b.id;

  try {
    const targetStoreId = dropdownSelectedStoreId.value || b.storeId || vm.activeStoreId.value || '';
    await vm.switchContext(targetStoreId, b.id);
    showToast(t('selectBranch.switchContextSuccess', { 
      branch: b.name, 
      store: currentStoreName.value || 'Store' 
    }), 'success');
    contextMenuOpen.value = false;

    // If role changed to CASHIER and user is not on checkout/shift-sales, navigate to checkout
    const updatedRole = (vm.userRole.value || localStorage.getItem('cashierRole') || '').toUpperCase();
    if (updatedRole === 'CASHIER' && !route.path.startsWith('/checkout') && !route.path.startsWith('/shift-sales')) {
      router.push('/checkout');
    }
  } catch (err: any) {
    showToast(err.message || 'Failed to switch context', 'error');
  } finally {
    switchingBranchId.value = null;
  }
};

const openFullScreenBranchSelector = () => {
  contextMenuOpen.value = false;
  router.push('/select-branch');
};
</script>
