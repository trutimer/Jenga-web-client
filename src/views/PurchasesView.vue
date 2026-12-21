<template>
  <div class="w-full max-w-[1720px] mx-auto py-2 font-sans select-none animate-fade-up px-2 sm:px-4 md:px-6">
    
    <!-- HEADER SECTION -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 bg-surface">
      <div>
        <div class="flex items-center gap-3">
          <h1 class="text-[30px] font-bold text-on-surface tracking-tight leading-tight">{{ $t('purchases.title') }}</h1>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-primary/10 text-primary border border-primary/20">
            {{ $t('purchases.recordsCount', { count: totalPurchasesCount }) }}
          </span>
        </div>
        <p class="text-sm text-on-surface-variant mt-1">
          {{ $t('purchases.subtitle') }}
        </p>
      </div>

      <!-- ACTION BUTTONS -->
      <div class="flex items-center gap-3">
        <button 
          @click="router.push('/inventory')"
          class="h-10 px-4 rounded-lg border border-outline hover:bg-surface-container-low text-on-surface-variant font-medium text-sm flex items-center gap-2 transition-all cursor-pointer shadow-sm bg-surface-container-lowest"
        >
          <Package class="w-4 h-4 text-on-surface-variant" />
          <span>{{ $t('purchases.productCatalog') }}</span>
        </button>

        <!-- PO Cart button with counter badge -->
        <button 
          v-if="canCreatePo || canViewPo"
          @click="handleOpenCart"
          class="h-10 px-4 rounded-lg border border-outline hover:bg-surface-container-low text-on-surface font-semibold text-sm flex items-center gap-2 transition-all cursor-pointer shadow-sm bg-surface-container-lowest relative"
          :title="$t('poCart.cartTooltip', { count: cartCount })"
        >
          <ShoppingCart class="w-4 h-4 text-primary" />
          <span class="hidden sm:inline font-bold">{{ $t('poCart.emptyModalTitle') }}</span>
          <span 
            v-if="cartCount > 0" 
            class="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-primary text-on-primary ml-0.5 animate-pulse"
          >
            {{ cartCount }}
          </span>
        </button>
      </div>
    </div>

    <!-- NAVIGATION TABS: Invoices & Receipts vs Purchase Orders -->
    <div class="flex items-center gap-2 mb-5 border-b border-outline-variant/60 pb-3">
      <button
        type="button"
        @click="switchTab('invoices')"
        class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border-0"
        :class="activeTab === 'invoices' 
          ? 'bg-primary text-on-primary shadow-xs' 
          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'"
      >
        <Receipt class="w-4 h-4" />
        <span>{{ $t('purchaseOrders.tabInvoices') }}</span>
        <span class="px-2 py-0.2 rounded-full text-[10px] font-mono font-bold" :class="activeTab === 'invoices' ? 'bg-white/20 text-white' : 'bg-surface-container text-outline'">
          {{ totalPurchasesCount }}
        </span>
      </button>

      <button
        v-if="canViewPo || canCreatePo"
        type="button"
        @click="switchTab('orders')"
        class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border-0"
        :class="activeTab === 'orders' 
          ? 'bg-primary text-on-primary shadow-xs' 
          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'"
      >
        <ClipboardList class="w-4 h-4" />
        <span>{{ $t('purchaseOrders.tabOrders') }}</span>
        <span 
          v-if="purchaseOrders.length > 0"
          class="px-2 py-0.2 rounded-full text-[10px] font-mono font-bold" 
          :class="activeTab === 'orders' ? 'bg-white/20 text-white' : 'bg-surface-container text-outline'"
        >
          {{ purchaseOrders.length }}
        </span>
      </button>
    </div>

    <!-- TAB 1: INVOICES & RECEIPTS -->
    <div v-if="activeTab === 'invoices'">
    <!-- KPI SUMMARY CARDS -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <!-- Total Purchases -->
      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-xl bg-primary-container/25 text-primary flex items-center justify-center shrink-0">
          <ShoppingBag class="w-5 h-5" />
        </div>
        <div class="min-w-0 flex-1">
          <span class="text-[11px] font-bold uppercase tracking-wider text-outline block">{{ $t('purchases.totalPurchases') }}</span>
          <p class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black text-on-surface tracking-tight truncate mt-0.5 font-mono amount-kpi">
            {{ formatCurrency(summaryTotalCost, currency) }}
          </p>
          <span class="text-[11px] text-on-surface-variant/75 block mt-0.5">{{ $t('purchases.ordersLogged', { count: totalPurchasesCount }) }}</span>
        </div>
      </div>

      <!-- Cash Purchases -->
      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-700 flex items-center justify-center shrink-0">
          <Coins class="w-5 h-5" />
        </div>
        <div class="min-w-0 flex-1">
          <span class="text-[11px] font-bold uppercase tracking-wider text-outline block">{{ $t('purchases.cashSettled') }}</span>
          <p class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black text-emerald-700 tracking-tight truncate mt-0.5 font-mono amount-kpi">
            {{ formatCurrency(summaryCashCost, currency) }}
          </p>
          <span class="text-[11px] text-on-surface-variant/75 block mt-0.5">{{ $t('purchases.paidViaRegister') }}</span>
        </div>
      </div>

      <!-- Credit / Supplier Debt -->
      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
          <CreditCard class="w-5 h-5" />
        </div>
        <div class="min-w-0 flex-1">
          <span class="text-[11px] font-bold uppercase tracking-wider text-outline block">{{ $t('purchases.onCreditPurchases') }}</span>
          <p class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black text-amber-800 tracking-tight truncate mt-0.5 font-mono amount-kpi">
            {{ formatCurrency(summaryCreditCost, currency) }}
          </p>
          <span class="text-[11px] text-on-surface-variant/75 block mt-0.5">{{ $t('purchases.payableDebt') }}</span>
        </div>
      </div>

      <!-- Total Returns / Reversals -->
      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-xl bg-error/15 text-error flex items-center justify-center shrink-0">
          <Undo2 class="w-5 h-5" />
        </div>
        <div class="min-w-0 flex-1">
          <span class="text-[11px] font-bold uppercase tracking-wider text-outline block">{{ $t('purchases.returnedReversed') }}</span>
          <p class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black text-error tracking-tight truncate mt-0.5 font-mono amount-kpi">
            {{ formatCurrency(summaryReturnedAmount, currency) }}
          </p>
          <span class="text-[11px] text-on-surface-variant/75 block mt-0.5">{{ $t('purchases.unitsWrittenBack', { count: summaryReturnedQty }) }}</span>
        </div>
      </div>
    </div>

    <!-- FILTERS AND SEARCH ROW -->
    <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs mb-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
      <!-- Search Input -->
      <div class="relative flex-1 max-w-md">
        <Search class="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
        <input 
          type="text"
          v-model="searchQuery"
          @input="currentPage = 1"
          :placeholder="$t('purchases.searchPlaceholder')"
          class="w-full bg-surface-container-low pl-9 pr-8 py-2 border border-outline-variant rounded-lg text-xs outline-none focus:border-primary transition-all font-semibold placeholder:text-outline text-on-surface"
        />
        <button 
          v-if="searchQuery"
          type="button"
          @click="searchQuery = ''; currentPage = 1"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface cursor-pointer bg-transparent border-0"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- Filter Controls -->
      <div class="flex flex-wrap items-center gap-2.5">
        <!-- Date Preset Filter -->
        <div class="flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-lg border border-outline-variant">
          <Calendar class="w-3.5 h-3.5 text-outline shrink-0" />
          <span class="text-[11px] font-bold uppercase text-outline">{{ $t('purchases.dateLabel') }}</span>
          <select 
            v-model="datePreset" 
            @change="handleDatePresetChange"
            class="bg-transparent text-xs font-bold text-on-surface outline-none cursor-pointer border-0"
          >
            <option value="today">{{ $t('purchases.today') }}</option>
            <option value="yesterday">{{ $t('purchases.yesterday') }}</option>
            <option value="7days">{{ $t('purchases.last7Days') }}</option>
            <option value="month">{{ $t('purchases.thisMonth') }}</option>
            <option value="custom">{{ $t('purchases.customRange') }}</option>
          </select>
          <span v-if="datePreset !== 'custom' && startDate" class="text-[10px] font-mono text-primary font-bold hidden sm:inline-block border-l border-outline-variant/60 pl-1.5">
            {{ startDate === endDate ? startDate : $t('purchases.dateRangeTo', { start: startDate, end: endDate }) }}
          </span>
        </div>

        <!-- Custom Start & End Date Inputs -->
        <div v-if="datePreset === 'custom'" class="flex items-center gap-2">
          <div class="flex items-center gap-1.5 bg-surface-container-low px-2.5 py-1 rounded-lg border border-outline-variant">
            <span class="text-[10px] font-bold uppercase text-outline">{{ $t('purchases.fromLabel') }}</span>
            <input 
              type="date" 
              v-model="startDate" 
              :max="todayStr"
              @change="handleCustomDateChange"
              class="bg-transparent text-xs font-mono font-semibold text-on-surface outline-none border-0 cursor-pointer"
            />
          </div>
          <div class="flex items-center gap-1.5 bg-surface-container-low px-2.5 py-1 rounded-lg border border-outline-variant">
            <span class="text-[10px] font-bold uppercase text-outline">{{ $t('purchases.toLabel') }}</span>
            <input 
              type="date" 
              v-model="endDate" 
              :min="startDate || undefined"
              :max="todayStr"
              @change="handleCustomDateChange"
              class="bg-transparent text-xs font-mono font-semibold text-on-surface outline-none border-0 cursor-pointer"
            />
          </div>
        </div>

        <!-- Status Filter -->
        <div class="flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-lg border border-outline-variant">
          <span class="text-[11px] font-bold uppercase text-outline">{{ $t('purchases.statusLabel') }}</span>
          <select 
            v-model="statusFilter" 
            @change="() => { currentPage = 1; fetchPurchases(); }"
            class="bg-transparent text-xs font-bold text-on-surface outline-none cursor-pointer border-0"
          >
            <option value="ALL">{{ $t('purchases.allStatuses') }}</option>
            <option value="COMPLETED">{{ $t('purchases.completed') }}</option>
            <option value="PARTIALLY_RETURNED">{{ $t('purchases.partiallyReturned') }}</option>
            <option value="REVERSED">{{ $t('purchases.reversed') }}</option>
          </select>
        </div>

        <!-- Supplier Filter -->
        <div class="flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-lg border border-outline-variant">
          <span class="text-[11px] font-bold uppercase text-outline">{{ $t('purchases.supplierLabel') }}</span>
          <select 
            v-model="supplierFilter" 
            @change="() => { currentPage = 1; fetchPurchases(); }"
            class="bg-transparent text-xs font-bold text-on-surface outline-none cursor-pointer border-0 max-w-[140px] truncate"
          >
            <option value="">{{ $t('purchases.allSuppliers') }}</option>
            <option v-for="sup in suppliers" :key="sup.id" :value="sup.id">
              {{ sup.name }}
            </option>
          </select>
        </div>

        <!-- Reset Button -->
        <button 
          v-if="searchQuery || statusFilter !== 'ALL' || supplierFilter || datePreset !== 'today' || startDate !== todayStr || endDate !== todayStr"
          @click="resetFilters"
          class="px-2.5 py-1.5 rounded-lg text-xs font-bold text-primary hover:bg-primary/10 transition-colors cursor-pointer border-0 bg-transparent flex items-center gap-1"
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>{{ $t('common.reset') }}</span>
        </button>
      </div>
    </div>

    <!-- PURCHASES TABLE CARD -->
    <div class="border border-outline-variant rounded-xl overflow-hidden shadow-sm bg-surface-container-lowest relative min-h-[380px]">
      <JengaLoader 
        v-if="isLoading" 
        overlay 
        size="lg" 
        :label="$t('purchases.loaderTitle')" 
        :sublabel="$t('purchases.loaderSubtitle')" 
      />

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-[13px]">
          <thead class="bg-surface-container-lowest border-b border-outline-variant text-on-surface-variant font-mono text-[11px] uppercase select-none">
            <tr>
              <th class="px-4 py-3.5 font-bold">{{ $t('purchases.colInvoiceId') }}</th>
              <th class="px-3.5 py-3.5 font-bold">{{ $t('purchases.colDateTime') }}</th>
              <th class="px-3.5 py-3.5 font-bold min-w-[200px]">{{ $t('purchases.colProductQty') }}</th>
              <th class="px-3.5 py-3.5 font-bold">{{ $t('purchases.colSupplier') }}</th>
              <th class="px-3.5 py-3.5 text-center font-bold">{{ $t('purchases.colPayment') }}</th>
              <th class="px-3.5 py-3.5 text-center font-bold">{{ $t('purchases.colTotalCost', { currency }) }}</th>
              <th class="px-3.5 py-3.5 text-center font-bold">{{ $t('purchases.colStockOnHand') }}</th>
              <th class="px-3.5 py-3.5 text-center font-bold">{{ $t('purchases.colStatus') }}</th>
              <th class="px-3.5 py-3.5 text-center font-bold min-w-[120px]">{{ $t('purchases.colActions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr 
              v-for="p in paginatedPurchases" 
              :key="p.id" 
              class="hover:bg-surface-container-low transition-all font-sans"
              :class="p.status === 'REVERSED' ? 'bg-error/5 opacity-85' : ''"
            >
              <!-- Invoice / ID -->
              <td class="px-4 py-3 font-mono">
                <span class="font-bold text-primary block">#{{ p.id.slice(0, 8) }}</span>
                <span class="text-[10px] text-outline block truncate max-w-[110px]" :title="p.id">{{ p.id }}</span>
              </td>

              <!-- Date & Time -->
              <td class="px-3.5 py-3 text-on-surface-variant text-xs font-medium whitespace-nowrap">
                {{ formatDateTime(p.createdAt) }}
              </td>

              <!-- Product & Quantity -->
              <td class="px-3.5 py-3">
                <div v-if="getFirstItem(p)">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-bold text-on-surface">{{ getFirstItem(p)?.productName }}</span>
                    <span v-if="p.items.length > 1" class="px-1.5 py-0.2 rounded text-[10px] font-bold bg-surface-container text-on-surface-variant">
                      {{ $t('purchases.moreItems', { count: p.items.length - 1 }) }}
                    </span>
                  </div>
                  <div class="flex items-center gap-2 text-xs text-on-surface-variant mt-0.5">
                    <span class="font-semibold">{{ getFirstItem(p)?.quantity }} {{ $t('purchases.pcs') }}</span>
                    <span>•</span>
                    <span class="font-mono">@ {{ formatCurrencyWithoutSymbol(getFirstItem(p)?.unitCost || 0, currency) }}</span>
                  </div>
                </div>
                <span v-else class="text-outline italic text-xs">{{ $t('purchases.noItems') }}</span>
              </td>

              <!-- Supplier -->
              <td class="px-3.5 py-3 text-on-surface-variant text-xs font-semibold">
                {{ p.supplierName || $t('purchases.directPurchase') }}
              </td>

              <!-- Payment Method -->
              <td class="px-3.5 py-3 text-center">
                <span 
                  class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1"
                  :class="getPaymentBadgeClass(p.paymentType)"
                >
                  <Coins v-if="p.paymentType === 'CASH'" class="w-3 h-3" />
                  <CreditCard v-else-if="p.paymentType === 'CREDIT'" class="w-3 h-3" />
                  <Landmark v-else class="w-3 h-3" />
                  <span>{{ formatPaymentTypeLabel(p.paymentType) }}</span>
                </span>
              </td>

              <!-- Total Cost -->
              <td class="px-3.5 py-3 text-center font-mono select-all">
                <span class="text-[14px] font-bold text-on-surface block">
                  {{ formatCurrencyWithoutSymbol(p.totalCost, currency) }}
                </span>
                <span v-if="p.returnedAmount && p.returnedAmount > 0" class="text-[10px] text-error font-semibold block">
                  -{{ formatCurrencyWithoutSymbol(p.returnedAmount, currency) }} {{ $t('purchases.refundSuffix') }}
                </span>
              </td>

              <!-- Stock on Hand Status -->
              <td class="px-3.5 py-3 text-center font-mono">
                <template v-if="getFirstItem(p)">
                  <div class="flex flex-col items-center gap-0.5">
                    <span 
                      class="px-2 py-0.5 rounded text-xs font-bold"
                      :class="getStockBadgeClass(getFirstItem(p)!)"
                    >
                      {{ getFirstItem(p)?.currentStock }} {{ $t('purchases.units') }}
                    </span>
                    <span 
                      v-if="(getFirstItem(p)?.currentStock ?? 0) < (getFirstItem(p)?.quantity ?? 0)" 
                      class="text-[10px] text-amber-700 font-semibold"
                      :title="$t('purchases.soldTooltip')"
                    >
                      {{ $t('purchases.soldBadge', { count: (getFirstItem(p)?.quantity ?? 0) - (getFirstItem(p)?.currentStock ?? 0) }) }}
                    </span>
                  </div>
                </template>
                <span v-else class="text-outline text-xs">--</span>
              </td>

              <!-- Status -->
              <td class="px-3.5 py-3 text-center">
                <span 
                  class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase inline-block font-sans"
                  :class="getStatusBadgeClass(p.status)"
                >
                  {{ formatStatusLabel(p.status) }}
                </span>
              </td>

              <!-- Actions -->
              <td class="px-3.5 py-3 text-center select-none whitespace-nowrap">
                <div class="flex items-center justify-center gap-1.5">
                  <!-- View Details Button -->
                  <button 
                    @click="openDetailsModal(p)"
                    class="p-1.5 hover:bg-surface-container rounded-lg text-on-surface-variant hover:text-primary transition-colors cursor-pointer border-0 bg-transparent"
                    :title="$t('purchases.viewDetailsTooltip')"
                  >
                    <Eye class="w-4 h-4" />
                  </button>

                  <!-- Return / Reverse Button -->
                  <button 
                    @click="openReversalModal(p)"
                    :disabled="isReverseDisabled(p)"
                    class="px-2 py-1 rounded-lg text-xs font-bold transition-all border-0 flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                    :class="isReverseDisabled(p) 
                      ? 'bg-surface-container text-outline' 
                      : 'bg-error/10 text-error hover:bg-error/20 active:scale-95'"
                    :title="getReverseButtonTooltip(p)"
                  >
                    <Undo2 class="w-3.5 h-3.5" />
                    <span>{{ $t('purchases.reverseBtn') }}</span>
                  </button>
                </div>
              </td>
            </tr>

            <!-- Empty State -->
            <tr v-if="filteredPurchases.length === 0 && !isLoading">
              <td colspan="9" class="py-16 text-center select-none text-outline">
                <ShoppingBag class="w-10 h-10 mx-auto text-outline-variant mb-2 stroke-[1.5px]" />
                <p class="font-bold text-sm text-on-surface">{{ $t('purchases.noInvoicesFound') }}</p>
                <p class="text-xs text-on-surface-variant mt-0.5">{{ $t('purchases.noInvoicesDesc') }}</p>
                <button 
                  v-if="searchQuery || statusFilter !== 'ALL' || supplierFilter"
                  @click="resetFilters"
                  class="text-xs font-bold text-primary underline mt-2 cursor-pointer bg-transparent border-0"
                >
                  {{ $t('purchases.clearSearchFilters') }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- PAGINATION CONTROLLER -->
      <div class="p-4 bg-surface-container-lowest border-t border-outline-variant/50 flex flex-col sm:flex-row justify-between items-center gap-4 select-none">
        <div class="text-xs text-on-surface-variant font-medium">
          {{ $t('purchases.showingPurchases', { 
            from: filteredPurchases.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1, 
            to: Math.min(currentPage * itemsPerPage, filteredPurchases.length), 
            total: filteredPurchases.length 
          }) }}
        </div>

        <div class="flex items-center gap-1.5 font-sans">
          <button 
            :disabled="currentPage === 1"
            @click="currentPage = 1"
            class="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-surface-container-lowest"
            :title="$t('common.firstPage')"
          >
            <ChevronsLeft class="w-4 h-4 text-on-surface-variant" />
          </button>

          <button 
            :disabled="currentPage === 1"
            @click="currentPage = Math.max(1, currentPage - 1)"
            class="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-surface-container-lowest"
            :title="$t('common.prevPage')"
          >
            <ChevronLeft class="w-4 h-4 text-on-surface-variant" />
          </button>

          <span class="text-xs font-bold px-3 text-on-surface font-mono">
            {{ $t('common.pageOf', { current: currentPage, total: totalPages || 1 }) }}
          </span>

          <button 
            :disabled="currentPage === totalPages || totalPages === 0"
            @click="currentPage = Math.min(totalPages, currentPage + 1)"
            class="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-surface-container-lowest"
            :title="$t('common.nextPage')"
          >
            <ChevronRight class="w-4 h-4 text-on-surface-variant" />
          </button>

          <button 
            :disabled="currentPage === totalPages || totalPages === 0"
            @click="currentPage = totalPages"
            class="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-surface-container-lowest"
            :title="$t('common.lastPage')"
          >
            <ChevronsRight class="w-4 h-4 text-on-surface-variant" />
          </button>
        </div>
      </div>
    </div>
    </div> <!-- END TAB 1 -->

    <!-- TAB 2: PURCHASE ORDERS WORKBENCH -->
    <div v-else-if="activeTab === 'orders'" class="space-y-6">
      
      <!-- PO KPI SUMMARY CARDS -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Total POs -->
        <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-primary-container/25 text-primary flex items-center justify-center shrink-0">
            <ClipboardList class="w-5 h-5" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="text-[11px] font-bold uppercase tracking-wider text-outline block">Total Orders</span>
            <p class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black text-on-surface tracking-tight truncate mt-0.5 font-mono">
              {{ formatCurrency(poSummaryTotalCost, currency) }}
            </p>
            <span class="text-[11px] text-on-surface-variant/75 block mt-0.5">{{ purchaseOrders.length }} orders logged</span>
          </div>
        </div>

        <!-- Pending Approval -->
        <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
            <Clock class="w-5 h-5" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="text-[11px] font-bold uppercase tracking-wider text-outline block">Pending Approval</span>
            <p class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black text-amber-800 tracking-tight truncate mt-0.5 font-mono">
              {{ formatCurrency(poSummaryPendingCost, currency) }}
            </p>
            <span class="text-[11px] text-on-surface-variant/75 block mt-0.5">{{ poPendingCount }} orders awaiting checker</span>
          </div>
        </div>

        <!-- Approved / In Delivery -->
        <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-blue-500/15 text-blue-700 flex items-center justify-center shrink-0">
            <Truck class="w-5 h-5" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="text-[11px] font-bold uppercase tracking-wider text-outline block">Approved & Active</span>
            <p class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black text-blue-800 tracking-tight truncate mt-0.5 font-mono">
              {{ formatCurrency(poSummaryApprovedCost, currency) }}
            </p>
            <span class="text-[11px] text-on-surface-variant/75 block mt-0.5">{{ poApprovedCount }} ready to receive</span>
          </div>
        </div>

        <!-- Fully Received -->
        <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-700 flex items-center justify-center shrink-0">
            <PackageCheck class="w-5 h-5" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="text-[11px] font-bold uppercase tracking-wider text-outline block">Completed Orders</span>
            <p class="text-base sm:text-lg lg:text-base xl:text-lg 2xl:text-xl font-black text-emerald-700 tracking-tight truncate mt-0.5 font-mono">
              {{ formatCurrency(poSummaryReceivedCost, currency) }}
            </p>
            <span class="text-[11px] text-on-surface-variant/75 block mt-0.5">{{ poReceivedCount }} orders fulfilled</span>
          </div>
        </div>
      </div>

      <!-- PO FILTERS TOOLBAR -->
      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <!-- Search Input -->
        <div class="relative flex-1 max-w-md">
          <Search class="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text"
            v-model="poSearchQuery"
            @input="poCurrentPage = 1"
            placeholder="Search by PO number, supplier, or items..."
            class="w-full bg-surface-container-low pl-9 pr-8 py-2 border border-outline-variant rounded-lg text-xs outline-none focus:border-primary transition-all font-semibold placeholder:text-outline text-on-surface"
          />
          <button 
            v-if="poSearchQuery"
            type="button"
            @click="poSearchQuery = ''; poCurrentPage = 1"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface cursor-pointer bg-transparent border-0"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Filter Controls -->
        <div class="flex flex-wrap items-center gap-2.5">
          <!-- PO Date Preset Filter -->
          <div class="flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-lg border border-outline-variant">
            <Calendar class="w-3.5 h-3.5 text-outline shrink-0" />
            <span class="text-[11px] font-bold uppercase text-outline">{{ $t('purchases.dateLabel') }}</span>
            <select 
              v-model="poDatePreset" 
              @change="handlePoDatePresetChange"
              class="bg-transparent text-xs font-bold text-on-surface outline-none cursor-pointer border-0"
            >
              <option value="today">{{ $t('purchases.today') }}</option>
              <option value="yesterday">{{ $t('purchases.yesterday') }}</option>
              <option value="7days">{{ $t('purchases.last7Days') }}</option>
              <option value="month">{{ $t('purchases.thisMonth') }}</option>
              <option value="custom">{{ $t('purchases.customRange') }}</option>
            </select>
            <span v-if="poDatePreset !== 'custom' && poStartDate" class="text-[10px] font-mono text-primary font-bold hidden sm:inline-block border-l border-outline-variant/60 pl-1.5">
              {{ poStartDate === poEndDate ? poStartDate : $t('purchases.dateRangeTo', { start: poStartDate, end: poEndDate }) }}
            </span>
          </div>

          <!-- Custom Start & End Date Inputs for PO -->
          <div v-if="poDatePreset === 'custom'" class="flex items-center gap-2">
            <div class="flex items-center gap-1.5 bg-surface-container-low px-2.5 py-1 rounded-lg border border-outline-variant">
              <span class="text-[10px] font-bold uppercase text-outline">{{ $t('purchases.fromLabel') }}</span>
              <input 
                type="date" 
                v-model="poStartDate" 
                :max="todayStr"
                @change="handlePoCustomDateChange"
                class="bg-transparent text-xs font-mono font-semibold text-on-surface outline-none border-0 cursor-pointer"
              />
            </div>
            <div class="flex items-center gap-1.5 bg-surface-container-low px-2.5 py-1 rounded-lg border border-outline-variant">
              <span class="text-[10px] font-bold uppercase text-outline">{{ $t('purchases.toLabel') }}</span>
              <input 
                type="date" 
                v-model="poEndDate" 
                :min="poStartDate || undefined"
                :max="todayStr"
                @change="handlePoCustomDateChange"
                class="bg-transparent text-xs font-mono font-semibold text-on-surface outline-none border-0 cursor-pointer"
              />
            </div>
          </div>

          <!-- Status Filter -->
          <div class="flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-lg border border-outline-variant">
            <span class="text-[11px] font-bold uppercase text-outline">Status:</span>
            <select 
              v-model="poStatusFilter" 
              @change="() => { poCurrentPage = 1; fetchPurchaseOrders(); }"
              class="bg-transparent text-xs font-bold text-on-surface outline-none cursor-pointer border-0"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="PARTIALLY_RECEIVED">Partially Received</option>
              <option value="PENDING_CANCELLATION">Pending Cancellation</option>
              <option value="RECEIVED">Received</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <!-- Supplier Filter -->
          <div class="flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-lg border border-outline-variant">
            <span class="text-[11px] font-bold uppercase text-outline">Supplier:</span>
            <select 
              v-model="poSupplierFilter" 
              @change="() => { poCurrentPage = 1; fetchPurchaseOrders(); }"
              class="bg-transparent text-xs font-bold text-on-surface outline-none cursor-pointer border-0 max-w-[140px] truncate"
            >
              <option value="">All Suppliers</option>
              <option v-for="sup in suppliers" :key="sup.id" :value="sup.id">
                {{ sup.name }}
              </option>
            </select>
          </div>

          <!-- Reset Button -->
          <button 
            v-if="poSearchQuery || poStatusFilter !== 'ALL' || poSupplierFilter || poDatePreset !== 'today' || poStartDate !== todayStr || poEndDate !== todayStr"
            @click="resetPoFilters"
            class="px-2.5 py-1.5 rounded-lg text-xs font-bold text-primary hover:bg-primary/10 transition-colors cursor-pointer border-0 bg-transparent flex items-center gap-1"
          >
            <RotateCcw class="w-3.5 h-3.5" />
            <span>{{ $t('common.reset') }}</span>
          </button>
        </div>
      </div>

      <!-- PURCHASE ORDERS TABLE CARD -->
      <div class="border border-outline-variant rounded-xl overflow-hidden shadow-sm bg-surface-container-lowest relative min-h-[380px]">
        <JengaLoader 
          v-if="isLoadingOrders" 
          overlay 
          size="lg" 
          label="Loading Purchase Orders" 
          sublabel="Syncing procurement records with store server..." 
        />

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-[13px]">
            <thead class="bg-surface-container-lowest border-b border-outline-variant text-on-surface-variant font-mono text-[11px] uppercase select-none">
              <tr>
                <th class="px-4 py-3.5 font-bold">PO Number</th>
                <th class="px-3.5 py-3.5 font-bold">Created Date</th>
                <th class="px-3.5 py-3.5 font-bold">Supplier</th>
                <th class="px-3.5 py-3.5 text-center font-bold">Items Count</th>
                <th class="px-3.5 py-3.5 text-center font-bold">Payment</th>
                <th class="px-3.5 py-3.5 text-center font-bold">Estimated Cost</th>
                <th class="px-3.5 py-3.5 text-center font-bold">Status</th>
                <th class="px-3.5 py-3.5 text-center font-bold">Approver / Maker</th>
                <th class="px-3.5 py-3.5 text-center font-bold min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr 
                v-for="po in paginatedPurchaseOrders" 
                :key="po.id"
                class="hover:bg-surface-container-low transition-all font-sans cursor-pointer group"
                @click="openOrderDetails(po.id)"
              >
                <!-- PO Number -->
                <td class="px-4 py-3 font-mono">
                  <span class="font-bold text-primary group-hover:underline block">
                    {{ po.poNumber || ('#' + po.id.slice(0, 8)) }}
                  </span>
                  <span class="text-[10px] text-outline block truncate max-w-[110px]" :title="po.id">
                    {{ po.branchName || 'Branch' }}
                  </span>
                </td>

                <!-- Created Date -->
                <td class="px-3.5 py-3 text-on-surface-variant text-xs font-medium whitespace-nowrap">
                  {{ formatDateTime(po.createdAt) }}
                  <span v-if="po.expectedDeliveryDate" class="text-[10px] text-outline block font-mono">
                    Exp: {{ po.expectedDeliveryDate }}
                  </span>
                </td>

                <!-- Supplier -->
                <td class="px-3.5 py-3 text-on-surface-variant text-xs font-semibold">
                  {{ po.supplierName || 'Direct Purchase' }}
                </td>

                <!-- Items Count -->
                <td class="px-3.5 py-3 text-center font-mono">
                  <span class="px-2 py-0.5 rounded text-xs font-bold bg-surface-container text-on-surface">
                    {{ po.items?.length || 0 }} items
                  </span>
                </td>

                <!-- Payment Method -->
                <td class="px-3.5 py-3 text-center">
                  <span 
                    class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1"
                    :class="getPaymentBadgeClass(po.paymentType)"
                  >
                    <span>{{ formatPaymentTypeLabel(po.paymentType) }}</span>
                  </span>
                </td>

                <!-- Total Cost -->
                <td class="px-3.5 py-3 text-center font-mono select-all">
                  <span class="text-[14px] font-bold text-on-surface block">
                    {{ formatCurrencyWithoutSymbol(po.totalEstimatedCost, currency) }}
                  </span>
                </td>

                <!-- Status -->
                <td class="px-3.5 py-3 text-center">
                  <span 
                    class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase inline-block font-sans"
                    :class="getPoStatusBadgeClass(po.status)"
                  >
                    {{ formatPoStatusLabel(po.status) }}
                  </span>
                </td>

                <!-- Approver / Maker -->
                <td class="px-3.5 py-3 text-center text-xs text-on-surface-variant font-medium">
                  <span v-if="po.approvedByName" class="text-emerald-700 font-semibold block">
                    ✓ {{ po.approvedByName }}
                  </span>
                  <span v-else-if="po.status === 'PENDING_APPROVAL'" class="text-amber-700 font-semibold block">
                    Awaiting Checker
                  </span>
                  <span v-else class="text-outline block">
                    By {{ po.createdByName || 'Staff' }}
                  </span>
                </td>

                <!-- Actions -->
                <td class="px-3.5 py-3 text-center select-none whitespace-nowrap" @click.stop>
                  <div class="flex items-center justify-center gap-1.5">
                    <!-- View Details -->
                    <button 
                      @click="openOrderDetails(po.id)"
                      class="p-1.5 hover:bg-surface-container rounded-lg text-on-surface-variant hover:text-primary transition-colors cursor-pointer border-0 bg-transparent"
                      title="View Order Details"
                    >
                      <Eye class="w-4 h-4" />
                    </button>

                    <!-- Receive Goods (If Approved or Partial) -->
                    <button 
                      v-if="(po.status === 'APPROVED' || po.status === 'PARTIALLY_RECEIVED') && canReceivePo"
                      @click="openOrderDetails(po.id)"
                      class="px-2 py-1 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 transition-all border-0 flex items-center gap-1 cursor-pointer"
                      title="Receive Goods into Inventory"
                    >
                      <PackageCheck class="w-3.5 h-3.5" />
                      <span>Receive</span>
                    </button>

                    <!-- Submit Draft (If Draft) -->
                    <button 
                      v-if="po.status === 'DRAFT' && canSubmitPo"
                      @click="handleQuickSubmitPo(po)"
                      class="px-2 py-1 rounded-lg text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-all border-0 flex items-center gap-1 cursor-pointer"
                      title="Submit for Approval"
                    >
                      <Send class="w-3.5 h-3.5" />
                      <span>Submit</span>
                    </button>
                  </div>
                </td>
              </tr>

              <!-- Empty State -->
              <tr v-if="filteredPurchaseOrders.length === 0 && !isLoadingOrders">
                <td colspan="9" class="py-16 text-center select-none text-outline">
                  <ClipboardList class="w-10 h-10 mx-auto text-outline-variant mb-2 stroke-[1.5px]" />
                  <p class="font-bold text-sm text-on-surface">No Purchase Orders Found</p>
                  <p class="text-xs text-on-surface-variant mt-0.5">Add items to your PO cart from the catalog to generate purchase orders.</p>
                  <button 
                    @click="router.push('/inventory')"
                    class="text-xs font-bold text-primary underline mt-2.5 cursor-pointer bg-transparent border-0"
                  >
                    Browse Product Catalog
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- PO PAGINATION CONTROLLER -->
        <div class="p-4 bg-surface-container-lowest border-t border-outline-variant/50 flex flex-col sm:flex-row justify-between items-center gap-4 select-none">
          <div class="text-xs text-on-surface-variant font-medium">
            Showing {{ filteredPurchaseOrders.length === 0 ? 0 : (poCurrentPage - 1) * poItemsPerPage + 1 }} to {{ Math.min(poCurrentPage * poItemsPerPage, filteredPurchaseOrders.length) }} of {{ filteredPurchaseOrders.length }} orders
          </div>

          <div class="flex items-center gap-1.5 font-sans">
            <button 
              :disabled="poCurrentPage === 1"
              @click="poCurrentPage = 1"
              class="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low transition-colors disabled:opacity-40 cursor-pointer bg-surface-container-lowest"
            >
              <ChevronsLeft class="w-4 h-4 text-on-surface-variant" />
            </button>
            <button 
              :disabled="poCurrentPage === 1"
              @click="poCurrentPage = Math.max(1, poCurrentPage - 1)"
              class="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low transition-colors disabled:opacity-40 cursor-pointer bg-surface-container-lowest"
            >
              <ChevronLeft class="w-4 h-4 text-on-surface-variant" />
            </button>
            <span class="text-xs font-bold px-3 text-on-surface font-mono">
              Page {{ poCurrentPage }} of {{ poTotalPages || 1 }}
            </span>
            <button 
              :disabled="poCurrentPage === poTotalPages || poTotalPages === 0"
              @click="poCurrentPage = Math.min(poTotalPages, poCurrentPage + 1)"
              class="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low transition-colors disabled:opacity-40 cursor-pointer bg-surface-container-lowest"
            >
              <ChevronRight class="w-4 h-4 text-on-surface-variant" />
            </button>
            <button 
              :disabled="poCurrentPage === poTotalPages || poTotalPages === 0"
              @click="poCurrentPage = poTotalPages"
              class="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low transition-colors disabled:opacity-40 cursor-pointer bg-surface-container-lowest"
            >
              <ChevronsRight class="w-4 h-4 text-on-surface-variant" />
            </button>
          </div>
        </div>

      </div>

    </div> <!-- END TAB 2 -->

    <!-- 1. PURCHASE DETAILS / VIEW MODAL -->
    <Modal 
      :isOpen="showDetailsModal" 
      :onClose="() => showDetailsModal = false"
      :title="$t('purchases.detailsModalTitle')"
      :subtitle="$t('purchases.detailsModalSubtitle')"
      maxWidth="max-w-2xl"
    >
      <div v-if="selectedPurchase" class="space-y-5">
        <!-- Top Info Header Box -->
        <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 flex flex-wrap justify-between items-center gap-3 text-xs">
          <div>
            <span class="text-[10px] font-bold uppercase text-outline block">{{ $t('purchases.invoiceReference') }}</span>
            <span class="font-mono font-bold text-sm text-primary">#{{ selectedPurchase.id }}</span>
          </div>
          <div>
            <span class="text-[10px] font-bold uppercase text-outline block">{{ $t('purchases.colDateTime') }}</span>
            <span class="font-semibold text-on-surface">{{ formatDateTime(selectedPurchase.createdAt) }}</span>
          </div>
          <div>
            <span class="text-[10px] font-bold uppercase text-outline block">{{ $t('purchases.paymentMethod') }}</span>
            <span 
              class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-block"
              :class="getPaymentBadgeClass(selectedPurchase.paymentType)"
            >
              {{ formatPaymentTypeLabel(selectedPurchase.paymentType) }}
            </span>
          </div>
          <div>
            <span class="text-[10px] font-bold uppercase text-outline block">{{ $t('purchases.invoiceStatus') }}</span>
            <span 
              class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-block"
              :class="getStatusBadgeClass(selectedPurchase.status)"
            >
              {{ formatStatusLabel(selectedPurchase.status) }}
            </span>
          </div>
        </div>

        <!-- Supplier & Branch Info -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div class="p-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest">
            <span class="text-[10px] font-bold uppercase text-outline block mb-1">{{ $t('purchases.colSupplier') }}</span>
            <p class="font-bold text-on-surface text-sm">{{ selectedPurchase.supplierName || $t('purchases.directSupplier') }}</p>
          </div>
          <div class="p-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest">
            <span class="text-[10px] font-bold uppercase text-outline block mb-1">{{ $t('purchases.storeBranch') }}</span>
            <p class="font-bold text-on-surface text-sm">{{ selectedPurchase.branchName || $t('purchases.mainBranch') }}</p>
          </div>
        </div>

        <!-- Items Table -->
        <div>
          <span class="text-xs font-bold text-on-surface uppercase tracking-wider block mb-2">{{ $t('purchases.purchasedItemsBreakdown') }}</span>
          <div class="border border-outline-variant rounded-xl overflow-hidden">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="bg-surface-container-low text-on-surface-variant font-mono text-[10px] uppercase border-b border-outline-variant">
                <tr>
                  <th class="p-2.5 font-bold">{{ $t('purchases.colProduct') }}</th>
                  <th class="p-2.5 text-center font-bold">{{ $t('purchases.colQty') }}</th>
                  <th class="p-2.5 text-center font-bold">{{ $t('purchases.colUnitCost') }}</th>
                  <th class="p-2.5 text-center font-bold">{{ $t('purchases.colTotal') }}</th>
                  <th class="p-2.5 text-center font-bold">{{ $t('purchases.colStockOnShelf') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-for="item in selectedPurchase.items" :key="item.id" class="hover:bg-surface-container-low">
                  <td class="p-2.5 font-bold text-on-surface">{{ item.productName }}</td>
                  <td class="p-2.5 text-center font-mono font-bold">{{ item.quantity }}</td>
                  <td class="p-2.5 text-center font-mono">{{ formatCurrencyWithoutSymbol(item.unitCost, currency) }}</td>
                  <td class="p-2.5 text-center font-mono font-bold text-primary">{{ formatCurrencyWithoutSymbol(item.quantity * item.unitCost, currency) }}</td>
                  <td class="p-2.5 text-center font-mono">
                    <span 
                      class="px-2 py-0.5 rounded text-[11px] font-bold"
                      :class="getStockBadgeClass(item)"
                    >
                      {{ item.currentStock }} {{ $t('purchases.pcs') }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Reversal / Return History Banner (If previously returned) -->
        <div v-if="selectedPurchase.returnedQuantity && selectedPurchase.returnedQuantity > 0" class="p-3.5 rounded-xl bg-error/10 border border-error/20 text-xs">
          <div class="flex items-center gap-2 text-error font-bold mb-1.5">
            <Undo2 class="w-4 h-4" />
            <span>{{ $t('purchases.returnRecord') }}</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            <div>
              <span class="text-[10px] text-outline block">{{ $t('purchases.returnedQty') }}</span>
              <span class="font-bold text-error">{{ selectedPurchase.returnedQuantity }} {{ $t('purchases.units') }}</span>
            </div>
            <div>
              <span class="text-[10px] text-outline block">{{ $t('purchases.refundedAmount') }}</span>
              <span class="font-bold text-error">{{ formatCurrency(selectedPurchase.returnedAmount || 0, currency) }}</span>
            </div>
            <div>
              <span class="text-[10px] text-outline block">{{ $t('purchases.reversedDate') }}</span>
              <span class="text-on-surface">{{ formatDateTime(selectedPurchase.reversedAt) }}</span>
            </div>
            <div>
              <span class="text-[10px] text-outline block">{{ $t('purchases.authorizedBy') }}</span>
              <span class="text-on-surface font-sans font-semibold">{{ selectedPurchase.reversedByName || 'Admin' }}</span>
            </div>
          </div>
          <div v-if="selectedPurchase.reversalReason" class="mt-2 text-xs text-on-surface font-sans pt-2 border-t border-error/20">
            <strong>{{ $t('purchases.reason') }}</strong> {{ formatReversalReason(selectedPurchase.reversalReason) }}
          </div>
        </div>
      </div>

      <template #footer>
        <button 
          @click="showDetailsModal = false"
          class="px-4 py-2 rounded-lg border border-outline text-xs font-bold text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer bg-transparent"
        >
          {{ $t('common.close') }}
        </button>
        <button 
          v-if="selectedPurchase && !isReverseDisabled(selectedPurchase)"
          @click="showDetailsModal = false; openReversalModal(selectedPurchase)"
          class="px-4 py-2 rounded-lg bg-error text-white text-xs font-bold hover:bg-error/90 transition-colors flex items-center gap-1.5 cursor-pointer border-0 shadow-sm"
        >
          <Undo2 class="w-3.5 h-3.5" />
          <span>{{ $t('purchases.returnThisPurchaseBtn') }}</span>
        </button>
      </template>
    </Modal>

    <!-- 2. PURCHASE REVERSAL / RETURN MODAL -->
    <Modal 
      :isOpen="showReversalModal" 
      :onClose="() => showReversalModal = false"
      :title="$t('purchases.reversalModalTitle')"
      :subtitle="$t('purchases.reversalModalSubtitle')"
      maxWidth="max-w-xl"
    >
      <div v-if="selectedPurchase && activeItem" class="space-y-4">
        
        <!-- 1. Purchase Context Header -->
        <div class="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs">
          <span class="text-[10px] font-bold uppercase tracking-wider text-outline block mb-2">{{ $t('purchases.purchaseContext') }}</span>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span class="text-outline text-[10px] block">{{ $t('purchases.invoiceId') }}</span>
              <span class="font-mono font-bold text-primary">#{{ selectedPurchase.id.slice(0, 8) }}</span>
            </div>
            <div>
              <span class="text-outline text-[10px] block">{{ $t('purchases.colSupplier') }}</span>
              <span class="font-bold text-on-surface truncate block">{{ selectedPurchase.supplierName || $t('purchases.directPurchase') }}</span>
            </div>
            <div>
              <span class="text-outline text-[10px] block">{{ $t('purchases.paymentMethod') }}</span>
              <span class="font-bold" :class="selectedPurchase.paymentType === 'CREDIT' ? 'text-amber-700' : 'text-emerald-700'">
                {{ formatPaymentTypeLabel(selectedPurchase.paymentType) }}
              </span>
            </div>
            <div>
              <span class="text-outline text-[10px] block">{{ $t('purchases.colUnitCost') }}</span>
              <span class="font-mono font-bold text-on-surface">{{ formatCurrency(activeItem.unitCost, currency) }}</span>
            </div>
          </div>
          <div class="mt-2.5 pt-2 border-t border-outline-variant/40 flex items-center justify-between text-xs">
            <span class="text-on-surface-variant">{{ $t('purchases.product') }} <strong class="text-on-surface">{{ activeItem.productName }}</strong></span>
            <span class="font-mono text-outline">{{ $t('purchases.purchasedCount', { count: activeItem.quantity }) }}</span>
          </div>
        </div>

        <!-- 2. The Consumed Stock Protection Notice -->
        <!-- Scenario A: Full stock on hand -->
        <div 
          v-if="remainingPurchasedQty <= activeItem.currentStock && activeItem.currentStock > 0"
          class="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-xs text-emerald-900 font-medium flex items-center gap-2.5"
        >
          <CheckCircle2 class="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{{ $t('purchases.fullStockAvailable', { count: activeItem.currentStock }) }}</span>
        </div>

        <!-- Scenario B: Partial stock consumed / sold at POS -->
        <div 
          v-else-if="activeItem.currentStock > 0 && activeItem.currentStock < remainingPurchasedQty"
          class="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-xl text-xs text-amber-900 font-medium flex items-start gap-2.5"
        >
          <AlertTriangle class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p class="font-bold text-amber-950">⚠️ {{ $t('purchases.stockConsumptionNotice') }}</p>
            <p class="mt-0.5 text-amber-900 leading-relaxed">
              {{ $t('purchases.partialStockConsumedDesc', { 
                sold: remainingPurchasedQty - activeItem.currentStock, 
                onHand: activeItem.currentStock, 
                max: maxReturnable 
              }) }}
            </p>
          </div>
        </div>

        <!-- Scenario C: Zero stock on hand -->
        <div 
          v-else
          class="p-3.5 bg-error/10 border border-error/25 rounded-xl text-xs text-error font-medium flex items-start gap-2.5"
        >
          <AlertCircle class="w-5 h-5 text-error shrink-0 mt-0.5" />
          <div>
            <p class="font-bold">⛔ {{ $t('purchases.stockFullyDepleted') }}</p>
            <p class="mt-0.5 leading-relaxed">
              {{ $t('purchases.stockFullyDepletedDesc') }}
            </p>
          </div>
        </div>

        <!-- 3. Quantity Input & Slider -->
        <div class="space-y-2.5 pt-1">
          <div class="flex items-center justify-between">
            <label class="text-xs font-bold text-on-surface uppercase tracking-wide">
              {{ $t('purchases.unitsToReturn') }}
            </label>
            <button 
              type="button"
              @click="returnQuantity = maxReturnable"
              :disabled="maxReturnable <= 0"
              class="text-xs font-bold text-primary hover:underline cursor-pointer bg-transparent border-0 disabled:opacity-40"
            >
              {{ $t('purchases.returnMaxAvailable', { count: maxReturnable }) }}
            </button>
          </div>

          <div class="flex items-center gap-3">
            <input 
              type="number"
              v-model.number="returnQuantity"
              :min="1"
              :max="maxReturnable"
              :disabled="maxReturnable <= 0"
              class="w-32 bg-surface-container-low px-3.5 py-2.5 border border-outline-variant rounded-xl text-sm font-bold font-mono outline-none focus:border-primary transition-all text-on-surface"
              :placeholder="$t('purchases.qtyPlaceholder')"
            />
            <input 
              type="range"
              v-model.number="returnQuantity"
              :min="1"
              :max="maxReturnable || 1"
              :disabled="maxReturnable <= 0"
              class="flex-1 accent-primary cursor-pointer disabled:opacity-40"
            />
          </div>
          <span v-if="returnQuantity > maxReturnable" class="text-xs text-error font-bold block">
            {{ $t('purchases.qtyExceedsMax', { max: maxReturnable }) }}
          </span>
        </div>

        <!-- 4. Real-Time Settlement Preview -->
        <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-2.5 text-xs">
          <span class="text-[10px] font-bold uppercase tracking-wider text-outline block">{{ $t('purchases.settlementPreview') }}</span>
          
          <!-- Stock Deduction -->
          <div class="flex items-center justify-between">
            <span class="text-on-surface-variant font-medium">{{ $t('purchases.stockDeduction') }}</span>
            <span class="font-mono font-bold text-error">
              -{{ returnQuantity || 0 }} {{ $t('purchases.units') }} 
              <span class="text-on-surface-variant font-normal font-sans text-[11px]">
                {{ $t('purchases.newStockOnHand', { count: Math.max(0, activeItem.currentStock - (returnQuantity || 0)) }) }}
              </span>
            </span>
          </div>

          <!-- Refund Calculation -->
          <div class="flex items-center justify-between">
            <span class="text-on-surface-variant font-medium">{{ $t('purchases.refundCalculation') }}</span>
            <span class="font-mono font-bold text-on-surface">
              {{ returnQuantity || 0 }} {{ $t('purchases.pcs') }} × {{ formatCurrencyWithoutSymbol(activeItem.unitCost, currency) }} = 
              <strong class="text-primary font-black">{{ formatCurrency(calculatedRefundAmount, currency) }}</strong>
            </span>
          </div>

          <!-- Money Destination -->
          <div class="flex items-start justify-between gap-4 pt-1.5 border-t border-outline-variant/40">
            <span class="text-on-surface-variant font-medium shrink-0">{{ $t('purchases.moneyDestination') }}</span>
            <span class="text-right font-bold text-xs" :class="selectedPurchase.paymentType === 'CREDIT' ? 'text-amber-800' : 'text-emerald-800'">
              {{ moneyDestinationText }}
            </span>
          </div>
        </div>

        <!-- 5. Reason Dropdown -->
        <div class="space-y-1.5">
          <label class="text-xs font-bold text-on-surface uppercase tracking-wide">
            {{ $t('purchases.reasonForReturn') }}
          </label>
          <select 
            v-model="selectedReason"
            class="w-full bg-surface-container-low px-3.5 py-2.5 border border-outline-variant rounded-xl text-xs font-semibold outline-none focus:border-primary transition-all text-on-surface cursor-pointer"
          >
            <option value="Clerical entry mistake">{{ $t('purchases.reasonClericalError') }}</option>
            <option value="Defective goods returned to supplier">{{ $t('purchases.reasonDefectiveGoods') }}</option>
            <option value="Expired products delivered">{{ $t('purchases.reasonExpired') }}</option>
            <option value="Wrong items delivered">{{ $t('purchases.reasonWrongItems') }}</option>
            <option value="Supplier overcharge / pricing dispute">{{ $t('purchases.reasonOvercharge') }}</option>
            <option value="Customer cancelled order / overstock">{{ $t('purchases.reasonCustomerCancelled') }}</option>
            <option value="Other">{{ $t('purchases.reasonOther') }}</option>
          </select>

          <!-- Custom Reason Text Input -->
          <textarea 
            v-if="selectedReason === 'Other'"
            v-model="customReason"
            rows="2"
            :placeholder="$t('purchases.specifyReasonPlaceholder')"
            class="w-full mt-1.5 bg-surface-container-low p-2.5 border border-outline-variant rounded-xl text-xs outline-none focus:border-primary transition-all text-on-surface"
          />
        </div>

      </div>

      <template #footer>
        <button 
          @click="showReversalModal = false"
          :disabled="isSubmittingReturn"
          class="px-4 py-2.5 rounded-lg border border-outline text-xs font-bold text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer bg-transparent"
        >
          {{ $t('common.cancel') }}
        </button>
        <button 
          @click="handleConfirmReturn"
          :disabled="isSubmittingReturn || maxReturnable <= 0 || !returnQuantity || returnQuantity <= 0 || returnQuantity > maxReturnable"
          class="px-5 py-2.5 rounded-lg bg-error text-white text-xs font-bold hover:bg-error/90 transition-all flex items-center gap-2 cursor-pointer border-0 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RotateCw v-if="isSubmittingReturn" class="w-3.5 h-3.5 animate-spin" />
          <Undo2 v-else class="w-3.5 h-3.5" />
          <span>{{ isSubmittingReturn ? $t('purchases.processing') : $t('purchases.confirmReturnBtn', { amount: formatCurrency(calculatedRefundAmount, currency) }) }}</span>
        </button>
      </template>
    </Modal>

    <!-- 3. EMPTY PO CART GUIDANCE MODAL -->
    <EmptyPoCartModal 
      :isOpen="showEmptyCartModal" 
      :onClose="() => showEmptyCartModal = false" 
    />

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { useRoute, useRouter, type LocationQuery } from 'vue-router';
import { useAppViewModel } from '../viewmodels/useAppViewModel';
import { usePurchaseOrderCart } from '../composables/usePurchaseOrderCart';
import { purchaseOrderService } from '../services/purchaseOrderService';
import { showToast } from '../services/toastService';
import { api } from '../services/api';
import { t } from '../i18n';
import Modal from '../components/common/Modal.vue';
import JengaLoader from '../components/common/JengaLoader.vue';
import EmptyPoCartModal from '../components/common/EmptyPoCartModal.vue';
import type { Purchase, PurchaseItem, Supplier, PurchaseOrder, PurchaseOrderStatus } from '../models/types';
import { formatCurrency, formatCurrencyWithoutSymbol } from '../models/mockData';
import {
  ShoppingBag,
  RotateCw,
  Search,
  X,
  Package,
  Coins,
  CreditCard,
  Landmark,
  Undo2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Calendar,
  RotateCcw,
  ShoppingCart,
  Receipt,
  ClipboardList,
  Send,
  PackageCheck,
  Clock,
  Boxes,
  Truck
} from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const vm = useAppViewModel();

const currency = computed(() => vm.settings.value?.currency || 'TZS');

// Permission Controls
const isOwnerOrAdmin = computed(() => vm.userRole.value === 'ADMIN' || vm.userRole.value === 'SUPER_ADMIN');
const canViewPo = computed(() => isOwnerOrAdmin.value || vm.hasPermission('purchase_order:view'));
const canCreatePo = computed(() => isOwnerOrAdmin.value || vm.hasPermission('purchase_order:create'));
const canEditPo = computed(() => isOwnerOrAdmin.value || vm.hasPermission('purchase_order:edit'));
const canSubmitPo = computed(() => isOwnerOrAdmin.value || vm.hasPermission('purchase_order:submit') || vm.hasPermission('purchase_order:create'));
const canReceivePo = computed(() => isOwnerOrAdmin.value || vm.hasPermission('purchase_order:receive'));

// PO Procurement Cart Integration
const poCart = usePurchaseOrderCart();
const { cartCount, showEmptyCartModal } = poCart;

const handleOpenCart = () => {
  if (cartCount.value === 0) {
    showEmptyCartModal.value = true;
  } else {
    router.push('/purchases/cart');
  }
};

// Date Range Constraints (Default: Today, Maximum: This Month)
const getTodayStr = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getMonthStartStr = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
};

const todayStr = computed(() => getTodayStr());
const monthStartStr = computed(() => getMonthStartStr());

const VALID_PRESETS = new Set(['today', 'yesterday', '7days', 'month', 'custom']);
const VALID_PO_STATUSES = new Set(['ALL', 'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PARTIALLY_RECEIVED', 'PENDING_CANCELLATION', 'RECEIVED', 'REJECTED', 'CANCELLED']);
const VALID_INV_STATUSES = new Set(['ALL', 'COMPLETED', 'PARTIALLY_RETURNED', 'REVERSED']);

const resolveDateRangeForPreset = (preset: string, customStart?: string, customEnd?: string): { start: string; end: string } => {
  const today = getTodayStr();
  const monthStart = getMonthStartStr();
  const now = new Date();

  if (preset === 'yesterday') {
    const yest = new Date(now);
    yest.setDate(yest.getDate() - 1);
    const yestStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
    const clamped = yestStr < monthStart ? monthStart : yestStr;
    return { start: clamped, end: clamped };
  }
  if (preset === '7days') {
    const d7 = new Date(now);
    d7.setDate(d7.getDate() - 6);
    const d7Str = `${d7.getFullYear()}-${String(d7.getMonth() + 1).padStart(2, '0')}-${String(d7.getDate()).padStart(2, '0')}`;
    return { start: d7Str < monthStart ? monthStart : d7Str, end: today };
  }
  if (preset === 'month') {
    return { start: monthStart, end: today };
  }
  if (preset === 'custom') {
    let start = customStart || today;
    let end = customEnd || start || today;
    if (start > today) start = today;
    if (end > today) end = today;
    if (start > end) end = start;
    return { start, end };
  }
  return { start: today, end: today };
};

const getQueryParam = (q: LocationQuery, key: string): string => {
  const val = q[key];
  return typeof val === 'string' ? val : Array.isArray(val) && typeof val[0] === 'string' ? val[0] : '';
};

const parsePositivePage = (raw: string): number => {
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
};

// State (Invoices)
const purchases = ref<Purchase[]>([]);
const suppliers = ref<Supplier[]>([]);
const isLoading = ref(false);

// State (Purchase Orders)
const purchaseOrders = ref<PurchaseOrder[]>([]);
const isLoadingOrders = ref(false);
const poSearchQuery = ref('');
const poStatusFilter = ref('ALL');
const poSupplierFilter = ref('');
const poDatePreset = ref<string>('today');
const poStartDate = ref<string>(getTodayStr());
const poEndDate = ref<string>(getTodayStr());
const poCurrentPage = ref(1);
const poItemsPerPage = 15;

// Filters (Invoices)
const searchQuery = ref('');
const statusFilter = ref('ALL');
const supplierFilter = ref('');
const datePreset = ref<string>('today');
const startDate = ref<string>(getTodayStr());
const endDate = ref<string>(getTodayStr());
const currentPage = ref(1);
const itemsPerPage = 15;

// Tabs: Invoices & Receipts vs Purchase Orders
const activeTab = ref<'invoices' | 'orders'>('invoices');
let isApplyingRouteQuery = false;

const applyQueryToState = (q: LocationQuery): { invoicesChanged: boolean; ordersChanged: boolean } => {
  const prevInvKey = `${statusFilter.value}|${supplierFilter.value}|${startDate.value}|${endDate.value}`;
  const prevPoKey = `${poStatusFilter.value}|${poSupplierFilter.value}|${poStartDate.value}|${poEndDate.value}`;

  const rawTab = getQueryParam(q, 'tab');
  if (rawTab === 'orders' && (canViewPo.value || canCreatePo.value)) {
    activeTab.value = 'orders';
  } else {
    activeTab.value = 'invoices';
  }

  // PO tab state
  const rawPoPreset = getQueryParam(q, 'poPreset');
  poDatePreset.value = VALID_PRESETS.has(rawPoPreset) ? rawPoPreset : 'today';
  const poRange = resolveDateRangeForPreset(
    poDatePreset.value,
    getQueryParam(q, 'poStart') || undefined,
    getQueryParam(q, 'poEnd') || undefined
  );
  poStartDate.value = poRange.start;
  poEndDate.value = poRange.end;

  const rawPoStatus = getQueryParam(q, 'poStatus');
  poStatusFilter.value = VALID_PO_STATUSES.has(rawPoStatus) ? rawPoStatus : 'ALL';
  poSupplierFilter.value = getQueryParam(q, 'poSupplier');
  poSearchQuery.value = getQueryParam(q, 'poQ');
  poCurrentPage.value = parsePositivePage(getQueryParam(q, 'poPage'));

  // Invoices tab state
  const rawInvPreset = getQueryParam(q, 'invPreset');
  datePreset.value = VALID_PRESETS.has(rawInvPreset) ? rawInvPreset : 'today';
  const invRange = resolveDateRangeForPreset(
    datePreset.value,
    getQueryParam(q, 'invStart') || undefined,
    getQueryParam(q, 'invEnd') || undefined
  );
  startDate.value = invRange.start;
  endDate.value = invRange.end;

  const rawInvStatus = getQueryParam(q, 'invStatus');
  statusFilter.value = VALID_INV_STATUSES.has(rawInvStatus) ? rawInvStatus : 'ALL';
  supplierFilter.value = getQueryParam(q, 'invSupplier');
  searchQuery.value = getQueryParam(q, 'invQ');
  currentPage.value = parsePositivePage(getQueryParam(q, 'invPage'));

  const nextInvKey = `${statusFilter.value}|${supplierFilter.value}|${startDate.value}|${endDate.value}`;
  const nextPoKey = `${poStatusFilter.value}|${poSupplierFilter.value}|${poStartDate.value}|${poEndDate.value}`;
  return {
    invoicesChanged: prevInvKey !== nextInvKey,
    ordersChanged: prevPoKey !== nextPoKey
  };
};

// Initialize tab & filters synchronously from route query before first render & fetch
applyQueryToState(route.query);

const buildQueryFromState = (): Record<string, string> => {
  const q: Record<string, string> = {};
  if (activeTab.value === 'orders' && (canViewPo.value || canCreatePo.value)) {
    q.tab = 'orders';
  }

  if (poSearchQuery.value.trim()) q.poQ = poSearchQuery.value.trim();
  if (poStatusFilter.value && poStatusFilter.value !== 'ALL') q.poStatus = poStatusFilter.value;
  if (poSupplierFilter.value) q.poSupplier = poSupplierFilter.value;
  if (poDatePreset.value !== 'today') {
    q.poPreset = poDatePreset.value;
    if (poDatePreset.value === 'custom') {
      if (poStartDate.value) q.poStart = poStartDate.value;
      if (poEndDate.value) q.poEnd = poEndDate.value;
    }
  }
  if (poCurrentPage.value > 1) q.poPage = String(poCurrentPage.value);

  if (searchQuery.value.trim()) q.invQ = searchQuery.value.trim();
  if (statusFilter.value && statusFilter.value !== 'ALL') q.invStatus = statusFilter.value;
  if (supplierFilter.value) q.invSupplier = supplierFilter.value;
  if (datePreset.value !== 'today') {
    q.invPreset = datePreset.value;
    if (datePreset.value === 'custom') {
      if (startDate.value) q.invStart = startDate.value;
      if (endDate.value) q.invEnd = endDate.value;
    }
  }
  if (currentPage.value > 1) q.invPage = String(currentPage.value);

  return q;
};

const queriesMatch = (current: LocationQuery, next: Record<string, string>): boolean => {
  const normalizedCurrent: Record<string, string> = {};
  for (const [key, val] of Object.entries(current)) {
    if (typeof val === 'string' && val !== '') {
      normalizedCurrent[key] = val;
    }
  }
  const currentKeys = Object.keys(normalizedCurrent);
  const nextKeys = Object.keys(next);
  if (currentKeys.length !== nextKeys.length) return false;
  return nextKeys.every(k => normalizedCurrent[k] === next[k]);
};

const syncUrlQuery = async () => {
  const nextQuery = buildQueryFromState();
  if (!queriesMatch(route.query, nextQuery)) {
    await router.replace({ query: nextQuery });
  }
};

const switchTab = (tab: 'invoices' | 'orders') => {
  if (tab === 'orders' && !canViewPo.value && !canCreatePo.value) return;
  activeTab.value = tab;
};

const openOrderDetails = async (poId: string) => {
  await syncUrlQuery();
  await router.push('/purchases/orders/' + poId);
};

watch(
  [
    activeTab,
    poSearchQuery,
    poStatusFilter,
    poSupplierFilter,
    poDatePreset,
    poStartDate,
    poEndDate,
    poCurrentPage,
    searchQuery,
    statusFilter,
    supplierFilter,
    datePreset,
    startDate,
    endDate,
    currentPage
  ],
  () => {
    if (isApplyingRouteQuery) return;
    syncUrlQuery();
  }
);

watch([canViewPo, canCreatePo], ([viewPo, createPo]) => {
  if (!viewPo && !createPo && activeTab.value === 'orders') {
    activeTab.value = 'invoices';
  }
});

watch(() => route.query, async (newQuery) => {
  if (queriesMatch(newQuery, buildQueryFromState())) {
    return;
  }
  isApplyingRouteQuery = true;
  const changed = applyQueryToState(newQuery);
  await nextTick();
  isApplyingRouteQuery = false;

  if (changed.invoicesChanged) {
    fetchPurchases();
  }
  if (changed.ordersChanged && (canViewPo.value || canCreatePo.value)) {
    fetchPurchaseOrders();
  }
});

const handleDatePresetChange = () => {
  const range = resolveDateRangeForPreset(datePreset.value, startDate.value, endDate.value);
  startDate.value = range.start;
  endDate.value = range.end;
  currentPage.value = 1;
  fetchPurchases();
};

const handleCustomDateChange = () => {
  const range = resolveDateRangeForPreset('custom', startDate.value, endDate.value);
  startDate.value = range.start;
  endDate.value = range.end;
  currentPage.value = 1;
  fetchPurchases();
};

const handlePoDatePresetChange = () => {
  const range = resolveDateRangeForPreset(poDatePreset.value, poStartDate.value, poEndDate.value);
  poStartDate.value = range.start;
  poEndDate.value = range.end;
  poCurrentPage.value = 1;
  fetchPurchaseOrders();
};

const handlePoCustomDateChange = () => {
  const range = resolveDateRangeForPreset('custom', poStartDate.value, poEndDate.value);
  poStartDate.value = range.start;
  poEndDate.value = range.end;
  poCurrentPage.value = 1;
  fetchPurchaseOrders();
};

// Details Modal
const showDetailsModal = ref(false);
const selectedPurchase = ref<Purchase | null>(null);

// Reversal Modal
const showReversalModal = ref(false);
const returnQuantity = ref<number>(1);
const selectedReason = ref<string>('Clerical entry mistake');
const customReason = ref<string>('');
const isSubmittingReturn = ref<boolean>(false);

// Helper to safely get first item
const getFirstItem = (p: Purchase): PurchaseItem | null => {
  return p.items && p.items.length > 0 ? (p.items[0] ?? null) : null;
};

// Computed Active Item in selected purchase
const activeItem = computed<PurchaseItem | null>(() => {
  if (!selectedPurchase.value || !selectedPurchase.value.items || selectedPurchase.value.items.length === 0) {
    return null;
  }
  return selectedPurchase.value.items[0] ?? null;
});

// Remaining purchased units that haven't been returned yet
const remainingPurchasedQty = computed(() => {
  if (!activeItem.value || !selectedPurchase.value) return 0;
  const alreadyReturned = selectedPurchase.value.returnedQuantity || 0;
  return Math.max(0, activeItem.value.quantity - alreadyReturned);
});

// Maximum units available to return without causing negative inventory
const maxReturnable = computed(() => {
  if (!activeItem.value) return 0;
  const stockOnHand = activeItem.value.currentStock || 0;
  return Math.max(0, Math.min(remainingPurchasedQty.value, stockOnHand));
});

// Calculated refund amount based on current return quantity
const calculatedRefundAmount = computed(() => {
  if (!activeItem.value) return 0;
  const qty = Number(returnQuantity.value || 0);
  return qty * activeItem.value.unitCost;
});

// Description of financial destination
const moneyDestinationText = computed(() => {
  if (!selectedPurchase.value) return '';
  const refundStr = formatCurrency(calculatedRefundAmount.value, currency.value);
  if (selectedPurchase.value.paymentType === 'CREDIT') {
    return t('purchases.supplierDebtReduced', { amount: refundStr });
  }
  return t('purchases.registerPayIn', { amount: refundStr });
});

// Filtered Purchases list
const filteredPurchases = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();
  return purchases.value.filter(p => {
    // 1. Status Filter
    if (statusFilter.value !== 'ALL' && p.status !== statusFilter.value) {
      return false;
    }
    // 2. Supplier Filter
    if (supplierFilter.value && p.supplierId !== supplierFilter.value) {
      return false;
    }
    // 3. Date Range Filter (defense-in-depth & instant local filtering)
    if (startDate.value || endDate.value) {
      if (p.createdAt) {
        const itemDate = new Date(p.createdAt);
        if (startDate.value) {
          const start = new Date(startDate.value + 'T00:00:00');
          if (itemDate < start) return false;
        }
        if (endDate.value) {
          const end = new Date(endDate.value + 'T23:59:59.999');
          if (itemDate > end) return false;
        }
      }
    }
    // 4. Search Query
    if (query) {
      const matchId = p.id.toLowerCase().includes(query);
      const matchSupplier = (p.supplierName || '').toLowerCase().includes(query);
      const matchProduct = p.items?.some(i => i.productName.toLowerCase().includes(query));
      if (!matchId && !matchSupplier && !matchProduct) {
        return false;
      }
    }
    return true;
  });
});

// Pagination
const totalPages = computed(() => Math.ceil(filteredPurchases.value.length / itemsPerPage));
const paginatedPurchases = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage;
  return filteredPurchases.value.slice(start, start + itemsPerPage);
});

// KPI Aggregations
const totalPurchasesCount = computed(() => filteredPurchases.value.length);
const summaryTotalCost = computed(() => {
  return filteredPurchases.value.reduce((sum, p) => sum + (Number(p.totalCost) || 0), 0);
});
const summaryCashCost = computed(() => {
  return filteredPurchases.value
    .filter(p => p.paymentType === 'CASH' || p.paymentType === 'TRANSFER')
    .reduce((sum, p) => sum + (Number(p.totalCost) || 0), 0);
});
const summaryCreditCost = computed(() => {
  return filteredPurchases.value
    .filter(p => p.paymentType === 'CREDIT')
    .reduce((sum, p) => sum + (Number(p.totalCost) || 0), 0);
});
const summaryReturnedAmount = computed(() => {
  return filteredPurchases.value.reduce((sum, p) => sum + (Number(p.returnedAmount) || 0), 0);
});
const summaryReturnedQty = computed(() => {
  return filteredPurchases.value.reduce((sum, p) => sum + (Number(p.returnedQuantity) || 0), 0);
});

// Fetch Purchases from backend
const fetchPurchases = async () => {
  const branchId = vm.activeBranchId.value || localStorage.getItem('branchId');
  if (!branchId || branchId === 'null' || branchId === 'undefined') return;

  isLoading.value = true;
  try {
    let url = `/api/purchases?branchId=${branchId}&size=200`;
    if (statusFilter.value && statusFilter.value !== 'ALL') {
      url += `&status=${encodeURIComponent(statusFilter.value)}`;
    }
    if (supplierFilter.value) {
      url += `&supplierId=${encodeURIComponent(supplierFilter.value)}`;
    }
    if (startDate.value && endDate.value && startDate.value === endDate.value) {
      url += `&date=${encodeURIComponent(startDate.value)}`;
    } else {
      if (startDate.value) {
        url += `&startDate=${encodeURIComponent(startDate.value)}`;
      }
      if (endDate.value) {
        url += `&endDate=${encodeURIComponent(endDate.value)}`;
      }
    }

    const data = await api.get<any>(url);
    const rawList: any[] = Array.isArray(data) ? data : (data?.content || []);
    purchases.value = rawList.map(p => ({
      id: p.id,
      branchId: p.branchId,
      branchName: p.branchName || '',
      supplierId: p.supplierId,
      supplierName: p.supplierName || '',
      totalCost: Number(p.totalCost) || 0,
      paymentType: p.paymentType || 'CASH',
      status: p.status || 'COMPLETED',
      returnedQuantity: p.returnedQuantity != null ? Number(p.returnedQuantity) : 0,
      returnedAmount: p.returnedAmount != null ? Number(p.returnedAmount) : 0,
      reversedAt: p.reversedAt,
      reversedById: p.reversedById,
      reversedByName: p.reversedByName,
      reversalReason: p.reversalReason,
      createdAt: p.createdAt,
      items: (p.items || []).map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productName || 'Unknown Product',
        quantity: Number(item.quantity) || 0,
        unitCost: Number(item.unitCost) || 0,
        currentStock: Number(item.currentStock) || 0,
        maxReturnableQuantity: Number(item.maxReturnableQuantity) || 0,
        isWholesale: !!item.isWholesale
      }))
    }));
    if (totalPages.value > 0 && currentPage.value > totalPages.value) {
      currentPage.value = totalPages.value;
    }
  } catch (err: any) {
    console.error('Failed to load purchases:', err);
    showToast(t('purchases.toastLoadFailed') + ': ' + (err.message || err), 'error');
  } finally {
    isLoading.value = false;
  }
};

// Fetch Suppliers for dropdown
const fetchSuppliers = async () => {
  const storeId = localStorage.getItem('storeId');
  if (!storeId || storeId === 'null' || storeId === 'undefined') return;
  try {
    const data = await api.get<any>(`/api/suppliers?storeId=${storeId}&size=1000`);
    const list: any[] = Array.isArray(data) ? data : (data?.content || []);
    suppliers.value = list;
  } catch (err) {
    console.error('Failed to load suppliers:', err);
  }
};

// Actions
const resetFilters = () => {
  searchQuery.value = '';
  statusFilter.value = 'ALL';
  supplierFilter.value = '';
  datePreset.value = 'today';
  startDate.value = getTodayStr();
  endDate.value = getTodayStr();
  currentPage.value = 1;
  fetchPurchases();
};

const openDetailsModal = (purchase: Purchase) => {
  selectedPurchase.value = purchase;
  showDetailsModal.value = true;
};

const openReversalModal = (purchase: Purchase) => {
  selectedPurchase.value = purchase;
  selectedReason.value = 'Clerical entry mistake';
  customReason.value = '';

  const item = getFirstItem(purchase);
  if (item) {
    const stockOnHand = item.currentStock || 0;
    const remainingPurchased = Math.max(0, item.quantity - (purchase.returnedQuantity || 0));
    const available = Math.max(0, Math.min(remainingPurchased, stockOnHand));
    returnQuantity.value = available > 0 ? available : 1;
  } else {
    returnQuantity.value = 1;
  }

  showReversalModal.value = true;
};

const handleConfirmReturn = async () => {
  if (!selectedPurchase.value || !activeItem.value) return;
  const qty = Number(returnQuantity.value || 0);
  if (qty <= 0) {
    showToast(t('purchases.toastSpecifyQty'), 'error');
    return;
  }
  if (qty > maxReturnable.value) {
    showToast(t('purchases.toastQtyExceeds', { max: maxReturnable.value }), 'error');
    return;
  }

  const reason = selectedReason.value === 'Other'
    ? (customReason.value.trim() || t('purchases.reasonOther'))
    : selectedReason.value;

  isSubmittingReturn.value = true;
  try {
    const res = await api.post(`/api/purchases/${selectedPurchase.value.id}/return`, {
      returnQuantity: qty,
      reason
    });
    showToast(res.message || t('purchases.toastReturnSuccess'), 'success');
    showReversalModal.value = false;
    await fetchPurchases();
    vm.fetchProducts(undefined, { force: true }).catch(() => {});
  } catch (err: any) {
    console.error('Failed to reverse purchase:', err);
    showToast(err.message || t('purchases.toastReturnFailed'), 'error');
  } finally {
    isSubmittingReturn.value = false;
  }
};

// Check if reverse button should be disabled on a row
const isReverseDisabled = (p: Purchase): boolean => {
  if (p.status === 'REVERSED') return true;
  const item = getFirstItem(p);
  if (!item) return true;
  const stockOnHand = item.currentStock || 0;
  const remainingPurchased = item.quantity - (p.returnedQuantity || 0);
  return Math.min(remainingPurchased, stockOnHand) <= 0;
};

const getReverseButtonTooltip = (p: Purchase): string => {
  if (p.status === 'REVERSED') return t('purchases.reverseTooltipDisabledReversed');
  const item = getFirstItem(p);
  if (!item) return t('purchases.reverseTooltipNoItems');
  if ((item.currentStock || 0) <= 0) return t('purchases.reverseTooltipNoStock');
  return t('purchases.reverseTooltipActive');
};

// Styling helpers
const formatDateTime = (dateStr?: string | null) => {
  if (!dateStr) return 'N/A';
  try {
    return new Date(dateStr).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
};

const formatStatusLabel = (status: string) => {
  switch (status) {
    case 'COMPLETED': return t('purchases.completed');
    case 'PARTIALLY_RETURNED': return t('purchases.partiallyReturned');
    case 'REVERSED': return t('purchases.reversed');
    default: return status;
  }
};

const formatPaymentTypeLabel = (type?: string) => {
  switch (type) {
    case 'CREDIT': return t('purchases.paymentCredit');
    case 'TRANSFER': return t('purchases.paymentTransfer');
    case 'CASH': default: return t('purchases.paymentCash');
  }
};

const formatReversalReason = (reason?: string | null) => {
  if (!reason) return '';
  switch (reason) {
    case 'Clerical entry mistake': return t('purchases.reasonClericalError');
    case 'Defective goods returned to supplier': return t('purchases.reasonDefectiveGoods');
    case 'Expired products delivered': return t('purchases.reasonExpired');
    case 'Wrong items delivered': return t('purchases.reasonWrongItems');
    case 'Supplier overcharge / pricing dispute': return t('purchases.reasonOvercharge');
    case 'Customer cancelled order / overstock': return t('purchases.reasonCustomerCancelled');
    default: return reason;
  }
};

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-100 text-emerald-800 border border-emerald-300';
    case 'PARTIALLY_RETURNED':
      return 'bg-amber-100 text-amber-800 border border-amber-300';
    case 'REVERSED':
      return 'bg-error/15 text-error border border-error/30';
    default:
      return 'bg-surface-container text-on-surface-variant';
  }
};

const getPaymentBadgeClass = (type?: string) => {
  switch (type) {
    case 'CREDIT':
      return 'bg-amber-500/15 text-amber-800 border border-amber-500/30';
    case 'TRANSFER':
      return 'bg-blue-500/15 text-blue-800 border border-blue-500/30';
    case 'CASH':
    default:
      return 'bg-emerald-500/15 text-emerald-800 border border-emerald-500/30';
  }
};

const getStockBadgeClass = (item: PurchaseItem) => {
  if (item.currentStock <= 0) {
    return 'bg-error-container text-error font-mono';
  }
  if (item.currentStock < item.quantity) {
    return 'bg-amber-100 text-amber-900 font-mono';
  }
  return 'bg-primary-container/40 text-primary font-mono';
};

// ==========================================
// PURCHASE ORDERS TAB COMPUTED & METHODS
// ==========================================

const resetPoFilters = () => {
  poSearchQuery.value = '';
  poStatusFilter.value = 'ALL';
  poSupplierFilter.value = '';
  poDatePreset.value = 'today';
  poStartDate.value = getTodayStr();
  poEndDate.value = getTodayStr();
  poCurrentPage.value = 1;
  fetchPurchaseOrders();
};

const poSummaryTotalCost = computed(() => {
  return purchaseOrders.value.reduce((sum, p) => sum + (Number(p.totalEstimatedCost) || 0), 0);
});

const poSummaryPendingCost = computed(() => {
  return purchaseOrders.value
    .filter(p => p.status === 'PENDING_APPROVAL')
    .reduce((sum, p) => sum + (Number(p.totalEstimatedCost) || 0), 0);
});

const poSummaryApprovedCost = computed(() => {
  return purchaseOrders.value
    .filter(p => p.status === 'APPROVED' || p.status === 'PARTIALLY_RECEIVED')
    .reduce((sum, p) => sum + (Number(p.totalEstimatedCost) || 0), 0);
});

const poSummaryReceivedCost = computed(() => {
  return purchaseOrders.value
    .filter(p => p.status === 'RECEIVED')
    .reduce((sum, p) => sum + (Number(p.totalActualCost || p.totalEstimatedCost) || 0), 0);
});

const poPendingCount = computed(() => {
  return purchaseOrders.value.filter(p => p.status === 'PENDING_APPROVAL').length;
});

const poApprovedCount = computed(() => {
  return purchaseOrders.value.filter(p => p.status === 'APPROVED' || p.status === 'PARTIALLY_RECEIVED').length;
});

const poReceivedCount = computed(() => {
  return purchaseOrders.value.filter(p => p.status === 'RECEIVED').length;
});

const filteredPurchaseOrders = computed(() => {
  const query = poSearchQuery.value.trim().toLowerCase();
  return purchaseOrders.value.filter(po => {
    if (poStatusFilter.value !== 'ALL' && po.status !== poStatusFilter.value) {
      return false;
    }
    if (poSupplierFilter.value && po.supplierId !== poSupplierFilter.value) {
      return false;
    }
    // Date Range Filter (defense-in-depth & instant local filtering)
    if (poStartDate.value || poEndDate.value) {
      const dateToCheck = po.createdAt || po.expectedDeliveryDate;
      if (dateToCheck) {
        const itemDate = new Date(dateToCheck);
        if (poStartDate.value) {
          const start = new Date(poStartDate.value + 'T00:00:00');
          if (itemDate < start) return false;
        }
        if (poEndDate.value) {
          const end = new Date(poEndDate.value + 'T23:59:59.999');
          if (itemDate > end) return false;
        }
      }
    }
    if (query) {
      const matchPoNumber = (po.poNumber || '').toLowerCase().includes(query);
      const matchSupplier = (po.supplierName || '').toLowerCase().includes(query);
      const matchItem = po.items?.some(i => i.productName.toLowerCase().includes(query));
      if (!matchPoNumber && !matchSupplier && !matchItem) {
        return false;
      }
    }
    return true;
  });
});

const poTotalPages = computed(() => Math.ceil(filteredPurchaseOrders.value.length / poItemsPerPage));

const paginatedPurchaseOrders = computed(() => {
  const start = (poCurrentPage.value - 1) * poItemsPerPage;
  return filteredPurchaseOrders.value.slice(start, start + poItemsPerPage);
});

const fetchPurchaseOrders = async () => {
  if (!canViewPo.value && !canCreatePo.value) return;
  const branchId = vm.activeBranchId.value || localStorage.getItem('branchId');
  if (!branchId) return;

  isLoadingOrders.value = true;
  try {
    const params: any = {
      branchId,
      size: 100
    };
    if (poStatusFilter.value && poStatusFilter.value !== 'ALL') {
      params.status = poStatusFilter.value;
    }
    if (poSupplierFilter.value) {
      params.supplierId = poSupplierFilter.value;
    }
    if (poStartDate.value && poEndDate.value && poStartDate.value === poEndDate.value) {
      params.date = poStartDate.value;
    } else {
      if (poStartDate.value) params.startDate = poStartDate.value;
      if (poEndDate.value) params.endDate = poEndDate.value;
    }

    const res = await purchaseOrderService.searchPurchaseOrders(params);
    purchaseOrders.value = res.content || [];
    if (poTotalPages.value > 0 && poCurrentPage.value > poTotalPages.value) {
      poCurrentPage.value = poTotalPages.value;
    }
  } catch (err: any) {
    showToast(err.message || 'Failed to load purchase orders', 'error');
  } finally {
    isLoadingOrders.value = false;
  }
};

const handleQuickSubmitPo = async (po: PurchaseOrder) => {
  if (!canSubmitPo.value) {
    showToast('Permission denied: You cannot submit purchase orders for approval', 'error');
    return;
  }
  try {
    const updated = await purchaseOrderService.submitForApproval(po.id);
    const index = purchaseOrders.value.findIndex(p => p.id === po.id);
    if (index > -1) {
      purchaseOrders.value[index] = updated;
    }
    showToast(`Purchase order ${updated.poNumber} submitted for approval!`, 'success');
  } catch (err: any) {
    showToast(err.message || 'Failed to submit purchase order', 'error');
  }
};

const getPoStatusBadgeClass = (status: PurchaseOrderStatus) => {
  switch (status) {
    case 'DRAFT': return 'bg-surface-container text-outline border border-outline-variant';
    case 'PENDING_APPROVAL': return 'bg-amber-500/15 text-amber-700 border border-amber-500/30';
    case 'APPROVED': return 'bg-blue-500/15 text-blue-700 border border-blue-500/30';
    case 'PARTIALLY_RECEIVED': return 'bg-purple-500/15 text-purple-700 border border-purple-500/30';
    case 'PENDING_CANCELLATION': return 'bg-orange-500/15 text-orange-700 border border-orange-500/30';
    case 'RECEIVED': return 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/30';
    case 'REJECTED':
    case 'CANCELLED': return 'bg-error/15 text-error border border-error/30';
    default: return 'bg-surface-container text-on-surface-variant';
  }
};

const formatPoStatusLabel = (status: PurchaseOrderStatus) => {
  switch (status) {
    case 'DRAFT': return 'Draft';
    case 'PENDING_APPROVAL': return 'Pending Approval';
    case 'APPROVED': return 'Approved';
    case 'PARTIALLY_RECEIVED': return 'Partially Received';
    case 'PENDING_CANCELLATION': return 'Pending Cancellation';
    case 'RECEIVED': return 'Received';
    case 'REJECTED': return 'Rejected';
    case 'CANCELLED': return 'Cancelled';
    default: return status;
  }
};

watch(() => vm.activeBranchId.value, (newBranchId, oldBranchId) => {
  if (newBranchId !== oldBranchId) {
    purchases.value = [];
    purchaseOrders.value = [];
    fetchPurchases();
    fetchSuppliers();
    if (canViewPo.value || canCreatePo.value) {
      fetchPurchaseOrders();
    }
  }
});

onMounted(() => {
  fetchPurchases();
  fetchSuppliers();
  if (canViewPo.value || canCreatePo.value) {
    fetchPurchaseOrders();
  }
});
</script>
