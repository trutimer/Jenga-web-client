<template>
  <div class="max-w-7xl mx-auto space-y-6 pb-20 animate-fade-up font-sans select-none">
    
    <!-- Header element -->
    <div class="flex flex-col sm:flex-row justify-between sm:items-end mb-2">
      <div>
        <h2 class="text-3xl font-black text-on-background tracking-tight">{{ $t('reports.title') }}</h2>
        <p class="text-sm font-semibold text-on-surface-variant mt-1">{{ $t('reports.subtitle') }}</p>
      </div>

      <div class="flex gap-2.5 mt-4 sm:mt-0">
        <button
          v-if="vm.hasPermission('reports:export')"
          @click="handleExportReport"
          data-telemetry="REPORTS_EXPORT"
          data-telemetry-name="Export Report"
          class="px-4 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-opacity-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow shadow-primary/10 border-0"
        >
          <Download class="w-4 h-4" />
          <span>{{ $t('reports.exportReport') }}</span>
        </button>
      </div>
    </div>

    <!-- Filters Panel -->
    <div class="bg-surface-container-lowest border border-outline-variant shadow-sm rounded-xl p-5 select-none">
      <span class="block text-[11px] font-mono font-bold text-on-surface-variant uppercase tracking-wider mb-3 px-1">{{ $t('reports.reportFilters') }}</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4">
        <!-- 1. Report Category -->
        <div class="flex flex-col gap-1.5">
          <label class="text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">{{ $t('reports.reportCategory') }}</label>
          <select 
            v-model="reportCategory"
            class="w-full bg-surface-container-low border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container-high transition-colors rounded-lg px-3 py-2.5 outline-none cursor-pointer"
          >
            <option value="sales">{{ $t('reports.salesOperations') }}</option>
            <option value="inventory">{{ $t('reports.inventoryStatus') }}</option>
            <option value="suppliers">{{ $t('reports.suppliersOverview') }}</option>
            <option value="expenses">{{ $t('reports.expenseOperations') }}</option>
          </select>
        </div>

        <!-- 2. Export Format -->
        <div class="flex flex-col gap-1.5">
          <label class="text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">{{ $t('reports.exportFormat') }}</label>
          <select 
            v-model="exportFormat"
            class="w-full bg-surface-container-low border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container-high transition-colors rounded-lg px-3 py-2.5 outline-none cursor-pointer"
          >
            <option value="PDF">{{ $t('reports.pdfDocument') }}</option>
            <option value="EXCEL">{{ $t('reports.excelSpreadsheet') }}</option>
            <option value="CSV">{{ $t('reports.csvDataFile') }}</option>
          </select>
        </div>

        <!-- 3. Transaction Dates (From) -->
        <div class="flex flex-col gap-1.5">
          <label class="text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">{{ $t('reports.fromDate') }}</label>
          <input 
            type="date"
            v-model="fromDate"
            :disabled="reportCategory !== 'sales' && reportCategory !== 'expenses' && !(reportCategory === 'inventory' && inventoryReportType === 'restock')"
            class="w-full bg-surface-container-low border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container-high disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-lg px-3 py-2 outline-none"
          />
        </div>

        <!-- 4. Transaction Dates (To) -->
        <div class="flex flex-col gap-1.5">
          <label class="text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">{{ $t('reports.toDate') }}</label>
          <input 
            type="date"
            v-model="toDate"
            :disabled="reportCategory !== 'sales' && reportCategory !== 'expenses' && !(reportCategory === 'inventory' && inventoryReportType === 'restock')"
            class="w-full bg-surface-container-low border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container-high disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-lg px-3 py-2 outline-none"
          />
        </div>

        <!-- 5a. Sale Status Filter (Sales category only) -->
        <div class="flex flex-col gap-1.5" v-if="reportCategory === 'sales'">
          <label class="text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">{{ $t('reports.saleStatus') }}</label>
          <select 
            v-model="statusFilter"
            class="w-full bg-surface-container-low border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container-high transition-colors rounded-lg px-3 py-2.5 outline-none cursor-pointer"
          >
            <option value="ALL">{{ $t('customers.allStatus') }}</option>
            <option value="PAID">{{ $t('checkout.paid') }}</option>
            <option value="UNPAID">{{ $t('checkout.unpaid') }}</option>
            <option value="VOID">{{ $t('reports.voided') }}</option>
            <option value="PARTIALLY_PAID">{{ $t('reports.partiallyPaid') }}</option>
          </select>
        </div>

        <!-- 5b. Stock Movement Type Filter (Restock inventory category only) -->
        <div class="flex flex-col gap-1.5" v-if="reportCategory === 'inventory' && inventoryReportType === 'restock'">
          <label class="text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">{{ $t('reports.movementType') }}</label>
          <select 
            v-model="movementTypeFilter"
            class="w-full bg-surface-container-low border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container-high transition-colors rounded-lg px-3 py-2.5 outline-none cursor-pointer"
          >
            <option value="ALL">{{ $t('reports.allMovements') }}</option>
            <option value="PURCHASE">{{ $t('reports.movementPurchase') }}</option>
            <option value="ADJUSTMENT">{{ $t('reports.movementAdjustment') }}</option>
            <option value="SALE">{{ $t('reports.movementSale') }}</option>
            <option value="TRANSFER">{{ $t('reports.movementTransfer') }}</option>
            <option value="RETURN">{{ $t('reports.movementReturn') }}</option>
          </select>
        </div>

        <!-- 5c. Expense Source Filter (Expense Operations category only) -->
        <div class="flex flex-col gap-1.5" v-if="reportCategory === 'expenses'">
          <label class="text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">{{ $t('reports.expenseSource') }}</label>
          <select 
            v-model="expenseSourceFilter"
            class="w-full bg-surface-container-low border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container-high transition-colors rounded-lg px-3 py-2.5 outline-none cursor-pointer"
          >
            <option value="ALL">{{ $t('reports.allExpenseSources') }}</option>
            <option value="CASH_MOVEMENT">{{ $t('reports.expenseSourceCashPayout') }}</option>
            <option value="DIRECT">{{ $t('reports.expenseSourceDirect') }}</option>
            <option value="LOSSES">{{ $t('reports.expenseSourceLosses') }}</option>
          </select>
        </div>

        <!-- 6. Submit Filter Button -->
        <div class="flex flex-col gap-1.5" :class="(reportCategory === 'sales' || reportCategory === 'expenses' || (reportCategory === 'inventory' && inventoryReportType === 'restock')) ? '' : 'sm:col-span-2 md:col-span-1'">
          <label class="hidden md:block text-[10px] font-mono font-bold text-transparent select-none uppercase tracking-wider">Submit</label>
          <button 
            @click="applyFilters"
            :disabled="isReportLoading"
            class="w-full py-2.5 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-opacity-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow border-0 text-white disabled:opacity-60"
          >
            <RotateCw v-if="isReportLoading" class="w-4 h-4 animate-spin text-white" />
            <Activity v-else class="w-4 h-4" />
            <span>{{ isReportLoading ? $t('reports.applying') : $t('reports.applyFilters') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Reports sidebar taxonomy selection and KPI grids -->
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
      
      <!-- Left Column Sidebar Selector (Only for Sales Category) -->
      <div 
        v-if="reportCategory === 'sales'" 
        class="bg-surface-container-lowest border border-outline-variant shadow-md rounded-xl p-5 md:p-6 flex flex-col gap-3 md:col-span-1 select-none"
      >
        <span class="block text-[11px] font-mono font-bold text-on-surface-variant uppercase tracking-wider mb-2 px-2.5">{{ $t('reports.salesSection') }}</span>
        
        <button 
          @click="reportType = 'sales'"
          class="text-left text-sm px-4.5 py-3 h-11 rounded-lg flex items-center gap-3 transition-all cursor-pointer font-bold border-0"
          :class="reportType === 'sales' 
            ? 'bg-primary-container text-on-primary-container translate-x-1 shadow-xs' 
            : 'text-on-surface-variant hover:bg-surface-container bg-transparent'"
        >
          <TrendingUp class="w-5 h-5 shrink-0" />
          <span>{{ $t('reports.salesOperations') }}</span>
        </button>

        <button 
          @click="reportType = 'payments'"
          class="text-left text-sm px-4.5 py-3 h-11 rounded-lg flex items-center gap-3 transition-all cursor-pointer font-bold border-0"
          :class="reportType === 'payments' 
            ? 'bg-primary-container text-on-primary-container translate-x-1 shadow-xs' 
            : 'text-on-surface-variant hover:bg-surface-container bg-transparent'"
        >
          <Coins class="w-5 h-5 shrink-0" />
          <span>{{ $t('reports.paymentChannels') }}</span>
        </button>

        <button 
          @click="reportType = 'audit'"
          class="text-left text-sm px-4.5 py-3 h-11 rounded-lg flex items-center gap-3 transition-all cursor-pointer font-bold border-0"
          :class="reportType === 'audit' 
            ? 'bg-primary-container text-on-primary-container translate-x-1 shadow-xs' 
            : 'text-on-surface-variant hover:bg-surface-container bg-transparent'"
        >
          <Activity class="w-5 h-5 shrink-0" />
          <span>{{ $t('reports.auditTrailLogs') }}</span>
        </button>
      </div>

      <!-- Right Main Container (KPIs + list) -->
      <div 
        :class="reportCategory === 'sales' ? 'lg:col-span-3' : 'lg:col-span-4'" 
        class="space-y-6 relative min-h-[420px]"
      >
        <!-- Jenga Logo Loading Visual Overlay for Reports -->
        <JengaLoader 
          v-if="isReportLoading" 
          overlay 
          size="xl" 
          :label="loadingLabel" 
          :sublabel="loadingSublabel" 
        />
        
        <!-- SALES REPORT CATEGORY CONTENT -->
        <template v-if="reportCategory === 'sales'">
          <!-- Quick Metrics (4 columns for Sales & Profits) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            
            <!-- Revenue (PAID & PARTIAL) -->
            <div class="bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400 truncate">{{ $t('reports.paidRevenue') }}</span>
                <Coins class="w-4 h-4 text-emerald-600/70 shrink-0" />
              </div>
              <p class="text-sm sm:text-base xl:text-base 2xl:text-lg font-black font-mono text-emerald-600 tracking-tight break-words leading-snug mt-1.5">{{ formatCurrency(totalInvoiced, currency) }}</p>
              <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">{{ $t('reports.realizedIncomeDesc') }}</div>
            </div>

            <!-- Unpaid Receivables -->
            <div class="bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400 truncate">{{ $t('reports.unpaidReceivables') }}</span>
                <Clock class="w-4 h-4 text-amber-600/70 shrink-0" />
              </div>
              <p class="text-sm sm:text-base xl:text-base 2xl:text-lg font-black font-mono text-amber-600 tracking-tight break-words leading-snug mt-1.5">{{ formatCurrency(totalUnpaid, currency) }}</p>
              <div class="text-[10px] text-amber-700/80 font-semibold mt-2">{{ $t('reports.outstandingCreditDesc') }}</div>
            </div>

            <!-- Voided / Reversed Sales -->
            <div class="bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-rose-700 dark:text-rose-400 truncate">{{ $t('reports.voidedReversed') }}</span>
                <Ban class="w-4 h-4 text-rose-600/70 shrink-0" />
              </div>
              <p class="text-sm sm:text-base xl:text-base 2xl:text-lg font-black font-mono text-rose-600 tracking-tight break-words leading-snug mt-1.5">{{ formatCurrency(totalVoided, currency) }}</p>
              <div class="text-[10px] text-rose-700/80 font-semibold mt-2">{{ $t('reports.cancelledTotalsDesc') }}</div>
            </div>

            <!-- Profit / Loss Card -->
            <div class="bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant truncate">{{ $t('reports.profitLoss') }}</span>
                <TrendingUp class="w-4 h-4 shrink-0" :class="totalProfit >= 0 ? 'text-emerald-600/70' : 'text-rose-600/70'" />
              </div>
              <p 
                class="text-sm sm:text-base xl:text-base 2xl:text-lg font-black font-mono tracking-tight break-words leading-snug mt-1.5"
                :class="totalProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'"
              >
                {{ totalProfit >= 0 ? '+' : '' }}{{ formatCurrency(totalProfit, currency) }}
              </p>
              <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">{{ $t('reports.netProfitDesc') }}</div>
            </div>

          </div>

          <!-- MAIN GRAPH/TABLE LEDGER FOR SALES -->
          <div v-if="reportType === 'sales'" class="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col overflow-hidden">
            <div class="p-4 bg-surface-container-low border-b border-outline-variant select-none flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <span class="text-xs font-mono font-bold uppercase tracking-wide text-on-surface-variant">
                {{ $t('reports.timeframeHeader', {
                  from: fromDate || 'Start',
                  to: toDate || 'Today',
                  count: resolvedHistory.length
                }) }}
              </span>

              <!-- Search Input -->
              <div class="relative w-full sm:w-64">
                <Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                <input 
                  type="text"
                  v-model="searchQuery"
                  :placeholder="$t('reports.searchPlaceholder')"
                  class="w-full bg-surface-container-lowest border border-outline-variant text-xs rounded-lg pl-8 pr-3 py-1.5 outline-none font-medium focus:border-primary"
                />
              </div>
            </div>

            <!-- Transactions History Table -->
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs select-none">
                <thead class="bg-[#f0f3f0] text-[10px] font-mono uppercase font-bold text-on-surface-variant border-b border-outline-variant select-none">
                  <tr>
                    <th class="p-4 pl-6">{{ $t('reports.referenceDetails') }}</th>
                    <th class="p-4">{{ $t('reports.timestamp') }}</th>
                    <th class="p-4">{{ $t('checkout.selectMethod') }}</th>
                    <th class="p-4 text-right">{{ $t('reports.invoiceSum') }}</th>
                    <th class="p-4 text-right">{{ $t('reports.profitLoss') }}</th>
                    <th class="p-4 text-right">{{ $t('checkout.discount') }}</th>
                    <th class="p-4">{{ $t('reports.refCode') }}</th>
                    <th class="p-4 text-center pr-6">{{ $t('customers.tableStatus') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-surface-variant">
                  <tr 
                    v-for="txn in resolvedHistory" 
                    :key="txn.id" 
                    @click="handleRowClick(txn)"
                    class="hover:bg-surface-container-high/60 transition-all font-sans text-sm cursor-pointer"
                  >
                    <td class="p-4 pl-6 select-all font-bold text-on-surface">
                      <div class="font-mono text-xs">{{ txn.id }}</div>
                      <div class="text-[10px] text-on-surface-variant font-normal mt-0.5 flex flex-wrap gap-x-2">
                        <span v-if="txn.cashierName">{{ $t('receipt.cashier') }}: <strong class="font-semibold text-on-surface">{{ txn.cashierName }}</strong></span>
                        <span v-if="txn.customerName">{{ $t('receipt.customer') }}: <strong class="font-semibold text-primary">{{ txn.customerName }}</strong> <span v-if="txn.customerCode" class="text-[9px] font-mono opacity-80">({{ txn.customerCode }})</span></span>
                      </div>
                    </td>
                    <td class="p-4 font-mono text-xs text-on-surface-variant">{{ txn.date }}</td>
                    <td class="p-4 font-semibold text-on-surface">{{ txn.paymentMethod }}</td>
                    <td class="p-4 text-right font-mono font-black" :class="(txn.status || '').toUpperCase() === 'VOID' || txn.total < 0 ? 'text-rose-600 line-through' : 'text-primary'">
                      {{ formatCurrency(txn.total, currency) }}
                    </td>
                    <td 
                      class="p-4 text-right font-mono font-bold" 
                      :class="(txn.status || '').toUpperCase() === 'VOID' ? 'text-outline line-through' : (getTransactionProfit(txn) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600')"
                    >
                      {{ (txn.status || '').toUpperCase() === 'VOID' ? formatCurrency(0, currency) : ((getTransactionProfit(txn) >= 0 ? '+' : '') + formatCurrency(getTransactionProfit(txn), currency)) }}
                    </td>
                    <td class="p-4 text-right font-mono text-tertiary">-{{ formatCurrency(txn.discount, currency) }}</td>
                    <td class="p-4 font-mono text-xs text-outline select-all">{{ txn.refCode || 'N/A' }}</td>
                    <td class="p-4 text-center pr-6">
                      <!-- Dynamic status pill -->
                      <span 
                        v-if="txn.hasPendingReversal || (txn.status || '').toUpperCase() === 'PENDING_APPROVAL'"
                        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500/10 text-amber-800 dark:text-amber-400 text-[10px] font-bold rounded-full border border-amber-500/30"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                        {{ txn.pendingReversalStage === 'CASHIER_APPROVAL' ? 'PENDING CASHIER' : 'PENDING APPROVAL' }}
                      </span>
                      <span 
                        v-else-if="(txn.status || 'PAID').toUpperCase() === 'PAID' || (txn.status || '').toUpperCase() === 'SUCCESS' || (txn.status || '').toUpperCase() === 'COMPLETED'"
                        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold rounded-full border border-emerald-500/20"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        PAID
                      </span>
                      <span 
                        v-else-if="(txn.status || '').toUpperCase() === 'UNPAID'"
                        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] font-bold rounded-full border border-amber-500/20"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        UNPAID
                      </span>
                      <span 
                        v-else-if="(txn.status || '').toUpperCase() === 'VOID' || (txn.status || '').toUpperCase() === 'REVERSED'"
                        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-rose-500/10 text-rose-700 dark:text-rose-400 text-[10px] font-bold rounded-full border border-rose-500/20"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                        VOID
                      </span>
                      <span 
                        v-else-if="(txn.status || '').toUpperCase() === 'PARTIALLY_PAID' || (txn.status || '').toUpperCase() === 'PARTIAL'"
                        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-blue-500/10 text-blue-700 dark:text-blue-400 text-[10px] font-bold rounded-full border border-blue-500/20"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                        PARTIAL
                      </span>
                      <span 
                        v-else
                        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-gray-500/10 text-gray-700 text-[10px] font-bold rounded-full border border-gray-500/20"
                      >
                        {{ txn.status }}
                      </span>
                    </td>
                  </tr>
                  <tr v-if="resolvedHistory.length === 0">
                    <td colspan="8" class="p-8 text-center text-on-surface-variant font-medium">
                      {{ $t('reports.noSalesTransactions') }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- PAYMENT CHANNELS REPORT -->
          <div v-else-if="reportType === 'payments'" class="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm p-6 space-y-6">
            <h3 class="text-md font-bold text-on-surface">{{ $t('reports.gatewayCollectionsTitle') }}</h3>
            
            <div class="grid grid-cols-1 md:grid-cols-4 gap-6 select-none">
              <!-- Cash totals -->
              <div class="bg-surface-container p-4 rounded-xl border border-outline-variant">
                <div class="flex justify-between items-center mb-2">
                  <span class="text-xs font-mono font-semibold text-on-surface-variant uppercase">{{ $t('reports.cashDrawerTitle') }}</span>
                  <Coins class="w-5 h-5 text-primary" />
                </div>
                <p class="text-xl font-bold font-mono text-on-surface">
                  {{ formatCurrency(totalByMethod('Cash'), currency) }}
                </p>
                <p class="text-[10px] text-outline mt-1 font-semibold">{{ $t('reports.verifiedDrawerReconciliation') }}</p>
              </div>

              <!-- M-PESA totals -->
              <div class="bg-surface-container p-4 rounded-xl border border-outline-variant">
                <div class="flex justify-between items-center mb-2">
                  <span class="text-xs font-mono font-semibold text-on-surface-variant uppercase">{{ $t('reports.mpesaTitle') }}</span>
                  <Sparkles class="w-5 h-5 text-primary" />
                </div>
                <p class="text-xl font-bold font-mono text-on-surface">
                  {{ formatCurrency(totalByMethod('M-Pesa'), currency) }}
                </p>
                <p class="text-[10px] text-outline mt-1 font-semibold">{{ $t('reports.securedWebhookConfirmation') }}</p>
              </div>

              <!-- Card terminal -->
              <div class="bg-surface-container p-4 rounded-xl border border-outline-variant">
                <div class="flex justify-between items-center mb-2">
                  <span class="text-xs font-mono font-semibold text-on-surface-variant uppercase">{{ $t('reports.cardTerminalTitle') }}</span>
                  <DollarSign class="w-5 h-5 text-primary" />
                </div>
                <p class="text-xl font-bold font-mono text-on-surface">
                  {{ formatCurrency(totalByMethod('Card'), currency) }}
                </p>
                <p class="text-[10px] text-outline mt-1 font-semibold">{{ $t('reports.consolidatedCardTerminal') }}</p>
              </div>

              <!-- Credit sales -->
              <div class="bg-surface-container p-4 rounded-xl border border-outline-variant">
                <div class="flex justify-between items-center mb-2">
                  <span class="text-xs font-mono font-semibold text-on-surface-variant uppercase">{{ $t('checkout.onCredit') }}</span>
                  <Clock class="w-5 h-5 text-amber-600" />
                </div>
                <p class="text-xl font-bold font-mono text-amber-600">
                  {{ formatCurrency(totalByMethod('Credit'), currency) }}
                </p>
                <p class="text-[10px] text-outline mt-1 font-semibold">{{ $t('reports.outstandingCreditDesc') }}</p>
              </div>
            </div>
          </div>

          <!-- AUDIT TRAIL DATA -->
          <div v-else-if="reportType === 'audit'" class="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm p-6 select-none leading-relaxed">
            <h3 class="text-md font-bold text-on-surface mb-4">{{ $t('reports.auditTrailTitle') }}</h3>
            
            <div class="p-8 text-center text-on-surface-variant font-medium text-sm flex flex-col items-center justify-center">
              <FileText class="w-8 h-8 text-outline-variant mb-2 animate-pulse" />
              <p>{{ $t('reports.auditTrailNotice') }}</p>
              <p class="text-xs text-outline mt-1">{{ $t('reports.auditTrailContactAdmin') }}</p>
            </div>
          </div>
        </template>

        <!-- INVENTORY REPORT CATEGORY CONTENT -->
        <template v-else-if="reportCategory === 'inventory'">
          <!-- Sub-Report Type Toggle Bar -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant shadow-sm select-none">
            <div>
              <h3 class="text-base font-black text-on-surface">{{ $t('reports.inventoryStatusTitle') }}</h3>
              <p class="text-xs text-on-surface-variant font-semibold mt-0.5">
                {{ inventoryReportType === 'all' ? $t('reports.inventoryAllDesc') : $t('reports.inventoryRestockDesc') }}
              </p>
            </div>
            <div class="flex items-center gap-2 bg-surface-container-low p-1.5 rounded-xl border border-outline-variant shrink-0">
              <button
                @click="inventoryReportType = 'all'"
                class="px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border-0 flex items-center gap-2"
                :class="inventoryReportType === 'all' ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface-variant hover:bg-surface-container-high bg-transparent'"
              >
                <Package class="w-4 h-4" />
                <span>{{ $t('reports.allStockReport') }}</span>
              </button>
              <button
                @click="inventoryReportType = 'restock'"
                class="px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border-0 flex items-center gap-2"
                :class="inventoryReportType === 'restock' ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface-variant hover:bg-surface-container-high bg-transparent'"
              >
                <RefreshCw class="w-4 h-4" />
                <span>{{ $t('reports.restockReport') }}</span>
              </button>
            </div>
          </div>

          <!-- OPTION A: ALL STOCK REPORT -->
          <template v-if="inventoryReportType === 'all'">
            <!-- Quick Metrics (3 columns) -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
              
              <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
                <div class="flex justify-between items-start">
                  <div class="min-w-0">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.totalStockUnits') }}</span>
                    <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-primary tracking-tight amount-kpi truncate mt-1">{{ totalInventoryItems }}</p>
                  </div>
                  <Package class="w-5 h-5 text-primary/70 shrink-0 ml-2" />
                </div>
                <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">{{ $t('reports.totalStockUnitsDesc') }}</div>
              </div>

              <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
                <div class="flex justify-between items-start">
                  <div class="min-w-0">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.lowStockItems') }}</span>
                    <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-tertiary tracking-tight amount-kpi truncate mt-1">{{ lowStockItemsCount }}</p>
                  </div>
                  <AlertTriangle class="w-5 h-5 text-tertiary/70 shrink-0 ml-2" />
                </div>
                <div class="text-[10px] text-tertiary/90 font-semibold mt-2">{{ $t('reports.lowStockThresholdDesc') }}</div>
              </div>

              <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
                <div class="flex justify-between items-start">
                  <div class="min-w-0">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.inventoryValuation') }}</span>
                    <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-on-surface tracking-tight amount-kpi truncate mt-1">{{ formatCurrency(totalInventoryValuation, currency) }}</p>
                  </div>
                  <TrendingUp class="w-5 h-5 text-outline/70 shrink-0 ml-2" />
                </div>
                <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">{{ $t('reports.inventoryValuationDesc') }}</div>
              </div>

            </div>

            <!-- Inventory Table -->
            <div class="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col overflow-hidden">
              <div class="p-4 bg-surface-container-low border-b border-outline-variant select-none">
                <span class="text-xs font-mono font-bold uppercase tracking-wide text-on-surface-variant">{{ $t('reports.currentValuationLedger') }}</span>
              </div>
              
              <div class="overflow-x-auto">
                <table class="w-full text-left text-xs select-none">
                  <thead class="bg-[#f0f3f0] text-[10px] font-mono uppercase font-bold text-on-surface-variant border-b border-outline-variant select-none">
                    <tr>
                      <th class="p-4 pl-6">{{ $t('inventory.productName') }}</th>
                      <th class="p-4">{{ $t('inventory.category') }}</th>
                      <th class="p-4 text-center">{{ $t('inventory.stockLevel') }}</th>
                      <th class="p-4 text-right">{{ $t('inventory.costPrice') }}</th>
                      <th class="p-4 text-right">{{ $t('inventory.sellingPrice') }}</th>
                      <th class="p-4 text-right">{{ $t('reports.stockValue') }}</th>
                      <th class="p-4 text-center pr-6">{{ $t('customers.tableStatus') }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-surface-variant">
                    <tr 
                      v-for="p in paginatedProductsList" 
                      :key="p.id" 
                      class="hover:bg-surface-container-high/60 transition-all font-sans text-sm"
                    >
                      <td class="p-4 pl-6">
                        <span class="font-bold text-on-surface block">{{ p.name }}</span>
                        <span class="font-mono text-[10px] text-on-surface-variant/60 block mt-0.5">{{ p.barcode || 'NO BARCODE' }}</span>
                      </td>
                      <td class="p-4 font-semibold text-on-surface-variant">{{ p.category }}</td>
                      <td class="p-4 text-center font-mono font-bold" :class="p.stock <= p.minStock ? 'text-tertiary' : 'text-on-surface'">
                        {{ p.stock }} <span class="text-[10px] text-outline font-normal">/ {{ p.minStock }}</span>
                      </td>
                      <td class="p-4 text-right font-mono">{{ formatCurrency(p.cost, currency) }}</td>
                      <td class="p-4 text-right font-mono font-black text-primary">{{ formatCurrency(p.price, currency) }}</td>
                      <td class="p-4 text-right font-mono font-bold text-on-surface">{{ formatCurrency(p.stock * p.price, currency) }}</td>
                      <td class="p-4 text-center pr-6">
                        <span 
                          v-if="p.stock === 0"
                          class="inline-flex items-center gap-1.5 px-2 bg-tertiary/10 text-tertiary text-[10px] font-bold rounded-full border border-tertiary/20"
                        >
                          OUT OF STOCK
                        </span>
                        <span 
                          v-else-if="p.stock <= p.minStock"
                          class="inline-flex items-center gap-1.5 px-2 bg-amber-500/10 text-amber-600 text-[10px] font-bold rounded-full border border-amber-500/20"
                        >
                          LOW STOCK
                        </span>
                        <span 
                          v-else
                          class="inline-flex items-center gap-1.5 px-2 bg-primary-container/25 text-primary text-[10px] font-bold rounded-full border border-primary/20"
                        >
                          IN STOCK
                        </span>
                      </td>
                    </tr>
                    <tr v-if="productsList.length === 0">
                      <td colspan="7" class="p-8 text-center text-on-surface-variant font-medium">
                        {{ $t('reports.noProductsFoundCatalog') }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Inventory Report Pagination Footer (15 items per page) -->
              <div class="p-4 bg-surface-container-lowest border-t border-outline-variant flex flex-col sm:flex-row justify-between items-center gap-4 select-none">
                <div class="text-xs text-on-surface-variant font-medium">
                  {{ $t('inventory.showingEntries', {
                    start: productsList.length === 0 ? 0 : (inventoryCurrentPage - 1) * inventoryItemsPerPage + 1,
                    end: Math.min(inventoryCurrentPage * inventoryItemsPerPage, productsList.length),
                    total: productsList.length
                  }) }}
                </div>

                <div class="flex flex-wrap items-center gap-2 font-sans text-xs">
                  <div class="flex items-center gap-1">
                    <button 
                      :disabled="inventoryCurrentPage === 1"
                      @click="inventoryCurrentPage = 1"
                      class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                      title="First Page"
                    >
                      <ChevronsLeft class="w-3.5 h-3.5 text-on-surface-variant" />
                    </button>
                    <button 
                      :disabled="inventoryCurrentPage === 1"
                      @click="inventoryCurrentPage = Math.max(1, inventoryCurrentPage - 1)"
                      class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                      title="Previous Page"
                    >
                      <ChevronLeft class="w-3.5 h-3.5 text-on-surface-variant" />
                    </button>
                  </div>

                  <span class="px-2 font-mono font-bold text-on-surface">Page {{ inventoryCurrentPage }} of {{ inventoryTotalPages }}</span>

                  <div class="flex items-center gap-1">
                    <button 
                      :disabled="inventoryCurrentPage === inventoryTotalPages"
                      @click="inventoryCurrentPage = Math.min(inventoryTotalPages, inventoryCurrentPage + 1)"
                      class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                      title="Next Page"
                    >
                      <ChevronRight class="w-3.5 h-3.5 text-on-surface-variant" />
                    </button>
                    <button 
                      :disabled="inventoryCurrentPage === inventoryTotalPages"
                      @click="inventoryCurrentPage = inventoryTotalPages"
                      class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                      title="Last Page"
                    >
                      <ChevronsRight class="w-3.5 h-3.5 text-on-surface-variant" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <!-- OPTION B: RESTOCK REPORT -->
          <template v-else-if="inventoryReportType === 'restock'">
            <!-- Restock Quick Metrics -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
              
              <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
                <div class="flex justify-between items-start">
                  <div class="min-w-0">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.restockLogEntries') }}</span>
                    <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-primary tracking-tight amount-kpi truncate mt-1">{{ filteredStockMovements.length }}</p>
                  </div>
                  <RefreshCw class="w-5 h-5 text-primary/70 shrink-0 ml-2" />
                </div>
                <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">{{ $t('reports.totalStockAdditionsRecorded') }}</div>
              </div>

              <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
                <div class="flex justify-between items-start">
                  <div class="min-w-0">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.totalUnitsRestocked') }}</span>
                    <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-emerald-600 tracking-tight amount-kpi truncate mt-1">{{ totalRestockQuantity }}</p>
                  </div>
                  <Package class="w-5 h-5 text-emerald-600/70 shrink-0 ml-2" />
                </div>
                <div class="text-[10px] text-emerald-700/80 font-semibold mt-2">{{ $t('reports.cumulativeStockAdded') }}</div>
              </div>

              <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
                <div class="flex justify-between items-start">
                  <div class="min-w-0">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.restockValuation') }}</span>
                    <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-on-surface tracking-tight amount-kpi truncate mt-1">{{ formatCurrency(totalRestockValuation, currency) }}</p>
                  </div>
                  <TrendingUp class="w-5 h-5 text-outline/70 shrink-0 ml-2" />
                </div>
                <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">{{ $t('reports.monetaryValueEntries') }}</div>
              </div>

            </div>

            <!-- Restock Movements Table -->
            <div class="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col overflow-hidden">
              <div class="p-4 bg-surface-container-low border-b border-outline-variant select-none flex justify-between items-center">
                <span class="text-xs font-mono font-bold uppercase tracking-wide text-on-surface-variant">{{ $t('reports.stockMovementsAuditHistory') }}</span>
                <span class="text-[11px] font-mono text-outline font-semibold">Range: {{ fromDate }} to {{ toDate }} (Filter: {{ movementTypeFilter }})</span>
              </div>
              
              <div class="overflow-x-auto">
                <table class="w-full text-left text-xs select-none">
                  <thead class="bg-[#f0f3f0] text-[10px] font-mono uppercase font-bold text-on-surface-variant border-b border-outline-variant select-none">
                    <tr>
                      <th class="p-4 pl-6">{{ $t('reports.timestamp') }}</th>
                      <th class="p-4">{{ $t('inventory.productName') }}</th>
                      <th class="p-4 text-center">{{ $t('reports.movementType') }}</th>
                      <th class="p-4 text-center">{{ $t('inventory.quantity') }}</th>
                      <th class="p-4 text-right">{{ $t('inventory.costPrice') }}</th>
                      <th class="p-4 text-right">{{ $t('inventory.sellingPrice') }}</th>
                      <th class="p-4 text-left pr-6">{{ $t('reports.addedCreatedBy') }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-surface-variant">
                    <tr 
                      v-for="sm in paginatedStockMovements" 
                      :key="sm.id" 
                      class="hover:bg-surface-container-high/60 transition-all font-sans text-sm"
                    >
                      <td class="p-4 pl-6 font-mono text-xs text-on-surface-variant">
                        {{ formatDateTime(sm.createdAt) }}
                      </td>
                      <td class="p-4">
                        <span class="font-bold text-on-surface block">{{ sm.productName || 'Product' }}</span>
                      </td>
                      <td class="p-4 text-center">
                        <span 
                          class="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-bold rounded-full border"
                          :class="getMovementTypeBadgeClass(sm.type)"
                        >
                          {{ (sm.type || 'PURCHASE').toUpperCase() }}
                        </span>
                      </td>
                      <td class="p-4 text-center font-mono font-bold" :class="sm.type === 'DAMAGED' || sm.type === 'SALE' ? 'text-error' : 'text-emerald-600'">
                        {{ sm.type === 'DAMAGED' || sm.type === 'SALE' ? '-' : '+' }}{{ sm.quantity }}
                      </td>
                      <td class="p-4 text-right font-mono text-on-surface-variant">
                        {{ formatCurrency(sm.costPrice || 0, currency) }}
                      </td>
                      <td class="p-4 text-right font-mono font-bold text-primary">
                        {{ formatCurrency(sm.sellingPrice || 0, currency) }}
                      </td>
                      <td class="p-4 text-left pr-6">
                        <span class="font-semibold text-on-surface block">{{ sm.createdByName || 'System / Admin' }}</span>
                      </td>
                    </tr>
                    <tr v-if="filteredStockMovements.length === 0">
                      <td colspan="7" class="p-8 text-center text-on-surface-variant font-medium">
                        {{ isLoadingMovements ? $t('common.loading') : $t('reports.noStockMovementsMatch') }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Restock Report Pagination Footer (15 items per page) -->
              <div class="p-4 bg-surface-container-lowest border-t border-outline-variant flex flex-col sm:flex-row justify-between items-center gap-4 select-none">
                <div class="text-xs text-on-surface-variant font-medium">
                  {{ $t('inventory.showingEntries', {
                    start: filteredStockMovements.length === 0 ? 0 : (restockCurrentPage - 1) * restockItemsPerPage + 1,
                    end: Math.min(restockCurrentPage * restockItemsPerPage, filteredStockMovements.length),
                    total: filteredStockMovements.length
                  }) }}
                </div>

                <div class="flex flex-wrap items-center gap-2 font-sans text-xs">
                  <div class="flex items-center gap-1">
                    <button 
                      :disabled="restockCurrentPage === 1"
                      @click="restockCurrentPage = 1"
                      class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                      title="First Page"
                    >
                      <ChevronsLeft class="w-3.5 h-3.5 text-on-surface-variant" />
                    </button>
                    <button 
                      :disabled="restockCurrentPage === 1"
                      @click="restockCurrentPage = Math.max(1, restockCurrentPage - 1)"
                      class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                      title="Previous Page"
                    >
                      <ChevronLeft class="w-3.5 h-3.5 text-on-surface-variant" />
                    </button>
                  </div>

                  <span class="px-2 font-mono font-bold text-on-surface">Page {{ restockCurrentPage }} of {{ restockTotalPages }}</span>

                  <div class="flex items-center gap-1">
                    <button 
                      :disabled="restockCurrentPage === restockTotalPages"
                      @click="restockCurrentPage = Math.min(restockTotalPages, restockCurrentPage + 1)"
                      class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                      title="Next Page"
                    >
                      <ChevronRight class="w-3.5 h-3.5 text-on-surface-variant" />
                    </button>
                    <button 
                      :disabled="restockCurrentPage === restockTotalPages"
                      @click="restockCurrentPage = restockTotalPages"
                      class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                      title="Last Page"
                    >
                      <ChevronsRight class="w-3.5 h-3.5 text-on-surface-variant" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </template>

        <!-- SUPPLIERS REPORT CATEGORY CONTENT -->
        <template v-else-if="reportCategory === 'suppliers'">
          <!-- Quick Metrics (3 columns) -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
            
            <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex justify-between items-start">
                <div class="min-w-0">
                  <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.totalSuppliers') }}</span>
                  <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-primary tracking-tight amount-kpi truncate mt-1">{{ totalSuppliers }}</p>
                </div>
                <Users class="w-5 h-5 text-primary/70 shrink-0 ml-2" />
              </div>
              <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">{{ $t('reports.totalRegisteredMerchantsDesc') }}</div>
            </div>

            <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex justify-between items-start">
                <div class="min-w-0">
                  <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.activeAccounts') }}</span>
                  <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-primary tracking-tight amount-kpi truncate mt-1">{{ activeSuppliers }}</p>
                </div>
                <UserCheck class="w-5 h-5 text-primary/70 shrink-0 ml-2" />
              </div>
              <div class="text-[10px] text-primary/80 font-semibold mt-2">{{ $t('reports.activeVendorSupplyChannels') }}</div>
            </div>

            <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex justify-between items-start">
                <div class="min-w-0">
                  <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant block truncate">{{ $t('reports.outstandingLiabilities') }}</span>
                  <p class="text-lg sm:text-xl lg:text-lg xl:text-xl 2xl:text-2xl font-black font-mono text-tertiary tracking-tight amount-kpi truncate mt-1">{{ formatCurrency(totalOutstandingBalance, currency) }}</p>
                </div>
                <CreditCard class="w-5 h-5 text-tertiary/70 shrink-0 ml-2" />
              </div>
              <div class="text-[10px] text-tertiary/95 font-semibold mt-2">{{ $t('reports.totalPayablesAccruedDesc') }}</div>
            </div>

          </div>

          <!-- Suppliers Table -->
          <div class="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col overflow-hidden">
            <div class="p-4 bg-surface-container-low border-b border-outline-variant select-none">
              <span class="text-xs font-mono font-bold uppercase tracking-wide text-on-surface-variant">{{ $t('reports.consolidatedSupplierPayables') }}</span>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs select-none">
                <thead class="bg-[#f0f3f0] text-[10px] font-mono uppercase font-bold text-on-surface-variant border-b border-outline-variant select-none">
                  <tr>
                    <th class="p-4 pl-6">{{ $t('suppliers.tableSupplier') }}</th>
                    <th class="p-4">{{ $t('suppliers.tableContactPerson') }}</th>
                    <th class="p-4">{{ $t('suppliers.tableContact') }}</th>
                    <th class="p-4">{{ $t('suppliers.tableCategory') }}</th>
                    <th class="p-4 text-right">{{ $t('suppliers.tableBalance') }}</th>
                    <th class="p-4 text-center pr-6">{{ $t('customers.tableStatus') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-surface-variant">
                  <tr 
                    v-for="s in suppliersList" 
                    :key="s.id" 
                    class="hover:bg-surface-container-high/60 transition-all font-sans text-sm"
                  >
                    <td class="p-4 pl-6">
                      <span class="font-bold text-on-surface block">{{ s.name }}</span>
                      <span class="font-mono text-[10px] text-on-surface-variant/60 block mt-0.5">{{ s.code }}</span>
                    </td>
                    <td class="p-4 font-semibold text-on-surface">{{ s.contactPerson }}</td>
                    <td class="p-4">
                      <p class="font-semibold text-on-surface font-mono text-xs">{{ s.phone }}</p>
                      <p class="text-[11px] text-on-surface-variant/70 mt-0.5 font-mono">{{ s.email }}</p>
                    </td>
                    <td class="p-4">
                      <span class="inline-flex items-center px-2 py-0.5 bg-surface-container-high text-on-surface text-[10px] font-bold rounded-full border border-outline-variant">
                        {{ s.category }}
                      </span>
                    </td>
                    <td class="p-4 text-right font-mono font-black" :class="s.balance > 0 ? 'text-tertiary' : 'text-on-surface'">
                      {{ formatCurrency(s.balance, currency) }}
                    </td>
                    <td class="p-4 text-center pr-6">
                      <span 
                        v-if="s.status === 'Active'"
                        class="inline-flex items-center gap-1.5 px-2 bg-primary-container/25 text-primary text-[10px] font-bold rounded-full border border-primary/20"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                        ACTIVE
                      </span>
                      <span 
                        v-else
                        class="inline-flex items-center gap-1.5 px-2 bg-surface-container-high text-on-surface-variant text-[10px] font-bold rounded-full border border-outline-variant"
                      >
                        INACTIVE
                      </span>
                    </td>
                  </tr>
                  <tr v-if="suppliersList.length === 0">
                    <td colspan="6" class="p-8 text-center text-on-surface-variant font-medium">
                      {{ $t('reports.noSuppliersFound') }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>

        <!-- EXPENSE OPERATIONS REPORT CATEGORY CONTENT -->
        <template v-else-if="reportCategory === 'expenses'">
          <!-- Quick Metrics (4 columns) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div class="bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-rose-700 dark:text-rose-400 truncate">{{ $t('reports.totalExpenses') }}</span>
                <TrendingDown class="w-4 h-4 text-rose-600/70 shrink-0" />
              </div>
              <p class="text-sm sm:text-base xl:text-base 2xl:text-lg font-black font-mono text-rose-600 tracking-tight break-words leading-snug mt-1.5">{{ formatCurrency(totalExpensesAmount, expenseCurrency) }}</p>
              <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">
                {{ expenseBranchName ? `${expenseBranchName} • ` : '' }}{{ $t('reports.totalExpensesDesc') }}
              </div>
            </div>

            <div class="bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400 truncate">{{ $t('reports.pettyCashPayouts') }}</span>
                <Coins class="w-4 h-4 text-amber-600/70 shrink-0" />
              </div>
              <p class="text-sm sm:text-base xl:text-base 2xl:text-lg font-black font-mono text-amber-600 tracking-tight break-words leading-snug mt-1.5">{{ formatCurrency(cashPayoutExpensesTotal, expenseCurrency) }}</p>
              <div class="text-[10px] text-amber-700/80 font-semibold mt-2">{{ $t('reports.pettyCashPayoutsDesc') }}</div>
            </div>

            <div class="bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-tertiary truncate">{{ $t('reports.operationalLosses') }}</span>
                <AlertTriangle class="w-4 h-4 text-tertiary/70 shrink-0" />
              </div>
              <p class="text-sm sm:text-base xl:text-base 2xl:text-lg font-black font-mono text-tertiary tracking-tight break-words leading-snug mt-1.5">{{ formatCurrency(operationalLossesTotal, expenseCurrency) }}</p>
              <div class="text-[10px] text-tertiary/80 font-semibold mt-2">{{ $t('reports.operationalLossesDesc') }}</div>
            </div>

            <div class="bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl border border-outline-variant shadow-sm select-none relative overflow-hidden">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant truncate">{{ $t('reports.directManualExpenses') }}</span>
                <Receipt class="w-4 h-4 text-primary/70 shrink-0" />
              </div>
              <p class="text-sm sm:text-base xl:text-base 2xl:text-lg font-black font-mono text-on-surface tracking-tight break-words leading-snug mt-1.5">{{ formatCurrency(directJournalExpensesTotal, expenseCurrency) }}</p>
              <div class="text-[10px] text-on-surface-variant/80 font-semibold mt-2">{{ $t('reports.directManualExpensesDesc') }}</div>
            </div>
          </div>

          <!-- Expense Account Breakdown Pills -->
          <div v-if="expenseAccountBreakdown.length > 0" class="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm p-4 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant">{{ $t('reports.expenseAccountBreakdown') }}</span>
              <button
                v-if="expenseAccountFilter !== 'ALL'"
                @click="expenseAccountFilter = 'ALL'"
                class="text-[11px] font-bold text-primary hover:underline cursor-pointer bg-transparent border-0 p-0"
              >
                {{ $t('reports.allExpenseSources') }}
              </button>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="acc in expenseAccountBreakdown"
                :key="acc.accountId"
                @click="expenseAccountFilter = expenseAccountFilter === acc.accountId ? 'ALL' : acc.accountId"
                class="px-3 py-1.5 rounded-lg border text-xs transition-all cursor-pointer flex items-center gap-2"
                :class="expenseAccountFilter === acc.accountId
                  ? 'bg-primary text-on-primary border-primary shadow-xs font-bold'
                  : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container-high font-semibold'"
              >
                <span class="font-mono text-[10px] opacity-80">{{ acc.accountCode }}</span>
                <span>{{ acc.accountName }}</span>
                <span class="font-mono font-black" :class="expenseAccountFilter === acc.accountId ? 'text-on-primary' : 'text-rose-600'">
                  {{ formatCurrency(acc.amount, expenseCurrency) }}
                </span>
                <span class="text-[10px] opacity-70">({{ acc.count }})</span>
              </button>
            </div>
          </div>

          <!-- Expense Ledger Table -->
          <div class="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col overflow-hidden">
            <div class="p-4 bg-surface-container-low border-b border-outline-variant select-none flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <span class="text-xs font-mono font-bold uppercase tracking-wide text-on-surface-variant">
                {{ $t('reports.expenseLedgerTitle') }} • {{ fromDate || 'Start' }} → {{ toDate || 'Today' }} ({{ filteredExpenses.length }})
              </span>

              <!-- Search Input -->
              <div class="relative w-full sm:w-72">
                <Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                <input 
                  type="text"
                  v-model="expenseSearchQuery"
                  :placeholder="$t('reports.expenseSearchPlaceholder')"
                  class="w-full bg-surface-container-lowest border border-outline-variant text-xs rounded-lg pl-8 pr-3 py-1.5 outline-none font-medium focus:border-primary"
                />
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs select-none">
                <thead class="bg-[#f0f3f0] text-[10px] font-mono uppercase font-bold text-on-surface-variant border-b border-outline-variant select-none">
                  <tr>
                    <th class="p-4 pl-6">{{ $t('reports.expenseEntryRef') }}</th>
                    <th class="p-4">{{ $t('reports.timestamp') }}</th>
                    <th class="p-4">{{ $t('reports.expenseAccount') }}</th>
                    <th class="p-4">{{ $t('reports.expenseDescription') }}</th>
                    <th class="p-4">{{ $t('reports.recordedBy') }}</th>
                    <th class="p-4 text-right pr-6">{{ $t('reports.expenseAmount') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-surface-variant">
                  <tr 
                    v-for="item in paginatedExpenses" 
                    :key="item.id" 
                    class="hover:bg-surface-container-high/60 transition-all font-sans text-sm"
                  >
                    <td class="p-4 pl-6">
                      <span class="font-mono font-bold text-xs text-on-surface block select-all">{{ item.entryNumber }}</span>
                      <span 
                        class="inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full border mt-1"
                        :class="getExpenseSourceBadgeClass(item.referenceType)"
                      >
                        {{ formatExpenseSourceLabel(item.referenceType) }}
                      </span>
                    </td>
                    <td class="p-4 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                      <div class="font-semibold text-on-surface">{{ item.entryDate }}</div>
                      <div class="text-[10px] opacity-75">{{ formatDateTime(item.createdAt) }}</div>
                    </td>
                    <td class="p-4">
                      <span class="font-mono text-[10px] font-bold text-primary bg-primary-container/25 px-1.5 py-0.5 rounded border border-primary/20 mr-1.5">{{ item.accountCode }}</span>
                      <span class="font-semibold text-on-surface">{{ item.accountName }}</span>
                    </td>
                    <td class="p-4 text-on-surface font-medium max-w-xs">{{ item.description || '-' }}</td>
                    <td class="p-4 text-xs text-on-surface-variant font-medium">{{ item.recordedByName || '-' }}</td>
                    <td 
                      class="p-4 text-right pr-6 font-mono font-black whitespace-nowrap"
                      :class="item.amount >= 0 ? 'text-rose-600' : 'text-emerald-600'"
                    >
                      {{ formatCurrency(item.amount, expenseCurrency) }}
                    </td>
                  </tr>
                  <tr v-if="filteredExpenses.length === 0">
                    <td colspan="6" class="p-8 text-center text-on-surface-variant font-medium">
                      {{ $t('reports.noExpensesFound') }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Expenses Pagination Controls -->
            <div v-if="filteredExpenses.length > expenseItemsPerPage" class="p-4 bg-surface-container-low border-t border-outline-variant flex flex-col sm:flex-row items-center justify-between gap-3 text-xs select-none">
              <div class="text-on-surface-variant font-medium">
                Showing <span class="font-bold text-on-surface">{{ (expenseCurrentPage - 1) * expenseItemsPerPage + 1 }}</span> to <span class="font-bold text-on-surface">{{ Math.min(expenseCurrentPage * expenseItemsPerPage, filteredExpenses.length) }}</span> of <span class="font-bold text-on-surface">{{ filteredExpenses.length }}</span> entries
              </div>

              <div class="flex items-center gap-2">
                <div class="flex items-center gap-1">
                  <button 
                    :disabled="expenseCurrentPage === 1"
                    @click="expenseCurrentPage = 1"
                    class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                    title="First Page"
                  >
                    <ChevronsLeft class="w-3.5 h-3.5 text-on-surface-variant" />
                  </button>
                  <button 
                    :disabled="expenseCurrentPage === 1"
                    @click="expenseCurrentPage = Math.max(1, expenseCurrentPage - 1)"
                    class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                    title="Previous Page"
                  >
                    <ChevronLeft class="w-3.5 h-3.5 text-on-surface-variant" />
                  </button>
                </div>

                <span class="px-2 font-mono font-bold text-on-surface">Page {{ expenseCurrentPage }} of {{ expenseTotalPages }}</span>

                <div class="flex items-center gap-1">
                  <button 
                    :disabled="expenseCurrentPage === expenseTotalPages"
                    @click="expenseCurrentPage = Math.min(expenseTotalPages, expenseCurrentPage + 1)"
                    class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                    title="Next Page"
                  >
                    <ChevronRight class="w-3.5 h-3.5 text-on-surface-variant" />
                  </button>
                  <button 
                    :disabled="expenseCurrentPage === expenseTotalPages"
                    @click="expenseCurrentPage = expenseTotalPages"
                    class="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer bg-white"
                    title="Last Page"
                  >
                    <ChevronsRight class="w-3.5 h-3.5 text-on-surface-variant" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </template>

      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter, useRoute, onBeforeRouteLeave } from 'vue-router';
import { useAppViewModel } from '../viewmodels/useAppViewModel';
import { formatCurrency, resolveBranchContact } from '../models/mockData';
import { showToast } from '../services/toastService';
import { api } from '../services/api';
import JengaLoader from '../components/common/JengaLoader.vue';
import type { Transaction, CartItem, StockMovement, ExpenseOperationsReportResponse, ExpenseOperationItem } from '../models/types';
import { 
  TrendingUp, 
  TrendingDown,
  Activity, 
  Download, 
  Coins,
  Sparkles,
  DollarSign,
  FileText,
  Package,
  AlertTriangle,
  Users,
  UserCheck,
  CreditCard,
  Ban,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  RefreshCw,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Receipt
} from 'lucide-vue-next';

const vm = useAppViewModel();
const router = useRouter();

const getTodayString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const REPORTS_FILTER_STORAGE_KEY = 'jenga_reports_saved_filters';
const LAST_RECEIPT_TXN_STORAGE_KEY = 'jenga_last_receipt_txn';

interface SavedReportsFilterState {
  reportCategory: 'sales' | 'inventory' | 'suppliers' | 'expenses';
  exportFormat: 'PDF' | 'EXCEL' | 'CSV';
  fromDate: string;
  toDate: string;
  statusFilter: 'ALL' | 'PAID' | 'UNPAID' | 'VOID' | 'PARTIALLY_PAID';
  searchQuery: string;
  reportType: 'sales' | 'payments' | 'audit';
  inventoryReportType: 'all' | 'restock';
  movementTypeFilter: string;
  expenseSourceFilter: 'ALL' | 'CASH_MOVEMENT' | 'DIRECT' | 'LOSSES';
  expenseAccountFilter: string;
  expenseSearchQuery: string;
  inventoryCurrentPage: number;
  restockCurrentPage: number;
  expenseCurrentPage: number;
}

const VALID_CATEGORIES = new Set(['sales', 'inventory', 'suppliers', 'expenses']);
const VALID_EXPORT_FORMATS = new Set(['PDF', 'EXCEL', 'CSV']);
const VALID_STATUS_FILTERS = new Set(['ALL', 'PAID', 'UNPAID', 'VOID', 'PARTIALLY_PAID']);
const VALID_SALES_TYPES = new Set(['sales', 'payments', 'audit']);
const VALID_INVENTORY_TYPES = new Set(['all', 'restock']);
const VALID_EXPENSE_SOURCES = new Set(['ALL', 'CASH_MOVEMENT', 'DIRECT', 'LOSSES']);

// Active Filters state
const reportCategory = ref<'sales' | 'inventory' | 'suppliers' | 'expenses'>('sales');
const exportFormat = ref<'PDF' | 'EXCEL' | 'CSV'>('PDF');
const fromDate = ref(getTodayString());
const toDate = ref(getTodayString());
const statusFilter = ref<'ALL' | 'PAID' | 'UNPAID' | 'VOID' | 'PARTIALLY_PAID'>('ALL');
const searchQuery = ref('');

// Sidebar layout state for Sales
const reportType = ref<'sales' | 'payments' | 'audit'>('sales');

const transactionsHistory = computed(() => vm.transactionsHistory.value);
const currency = computed(() => vm.settings.value.currency);

// Inventory Report Type state ('all' | 'restock')
const inventoryReportType = ref<'all' | 'restock'>('all');
const movementTypeFilter = ref<string>('ALL');
const stockMovementsList = ref<StockMovement[]>([]);
const isLoadingMovements = ref(false);

// Expense Operations Report state
const expenseReport = ref<ExpenseOperationsReportResponse | null>(null);
const isLoadingExpenses = ref(false);
const expenseSourceFilter = ref<'ALL' | 'CASH_MOVEMENT' | 'DIRECT' | 'LOSSES'>('ALL');
const expenseAccountFilter = ref<string>('ALL');
const expenseSearchQuery = ref('');
const expenseCurrentPage = ref(1);
const expenseItemsPerPage = 15;

// Inventory report pagination (15 items per page)
const inventoryCurrentPage = ref(1);
const inventoryItemsPerPage = 15;
const restockCurrentPage = ref(1);
const restockItemsPerPage = 15;

const saveReportsFilterState = () => {
  try {
    const state: SavedReportsFilterState = {
      reportCategory: reportCategory.value,
      exportFormat: exportFormat.value,
      fromDate: fromDate.value,
      toDate: toDate.value,
      statusFilter: statusFilter.value,
      searchQuery: searchQuery.value,
      reportType: reportType.value,
      inventoryReportType: inventoryReportType.value,
      movementTypeFilter: movementTypeFilter.value,
      expenseSourceFilter: expenseSourceFilter.value,
      expenseAccountFilter: expenseAccountFilter.value,
      expenseSearchQuery: expenseSearchQuery.value,
      inventoryCurrentPage: inventoryCurrentPage.value,
      restockCurrentPage: restockCurrentPage.value,
      expenseCurrentPage: expenseCurrentPage.value
    };
    sessionStorage.setItem(REPORTS_FILTER_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
};

const clearSavedReportsFilterState = () => {
  try {
    sessionStorage.removeItem(REPORTS_FILTER_STORAGE_KEY);
  } catch (_) {}
};

const restoreReportsFilterState = () => {
  try {
    const raw = sessionStorage.getItem(REPORTS_FILTER_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<SavedReportsFilterState>;
    if (saved.reportCategory && VALID_CATEGORIES.has(saved.reportCategory)) {
      reportCategory.value = saved.reportCategory;
    }
    if (saved.exportFormat && VALID_EXPORT_FORMATS.has(saved.exportFormat)) {
      exportFormat.value = saved.exportFormat;
    }
    if (typeof saved.fromDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.fromDate)) {
      fromDate.value = saved.fromDate;
    }
    if (typeof saved.toDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.toDate)) {
      toDate.value = saved.toDate;
    }
    if (saved.statusFilter && VALID_STATUS_FILTERS.has(saved.statusFilter)) {
      statusFilter.value = saved.statusFilter;
    }
    if (typeof saved.searchQuery === 'string') {
      searchQuery.value = saved.searchQuery;
    }
    if (saved.reportType && VALID_SALES_TYPES.has(saved.reportType)) {
      reportType.value = saved.reportType;
    }
    if (saved.inventoryReportType && VALID_INVENTORY_TYPES.has(saved.inventoryReportType)) {
      inventoryReportType.value = saved.inventoryReportType;
    }
    if (typeof saved.movementTypeFilter === 'string') {
      movementTypeFilter.value = saved.movementTypeFilter;
    }
    if (saved.expenseSourceFilter && VALID_EXPENSE_SOURCES.has(saved.expenseSourceFilter)) {
      expenseSourceFilter.value = saved.expenseSourceFilter;
    }
    if (typeof saved.expenseAccountFilter === 'string') {
      expenseAccountFilter.value = saved.expenseAccountFilter;
    }
    if (typeof saved.expenseSearchQuery === 'string') {
      expenseSearchQuery.value = saved.expenseSearchQuery;
    }
    if (typeof saved.inventoryCurrentPage === 'number' && saved.inventoryCurrentPage > 0) {
      inventoryCurrentPage.value = saved.inventoryCurrentPage;
    }
    if (typeof saved.restockCurrentPage === 'number' && saved.restockCurrentPage > 0) {
      restockCurrentPage.value = saved.restockCurrentPage;
    }
    if (typeof saved.expenseCurrentPage === 'number' && saved.expenseCurrentPage > 0) {
      expenseCurrentPage.value = saved.expenseCurrentPage;
    }
  } catch (_) {}
};

// Restore saved filters synchronously if returning from receipt preview
restoreReportsFilterState();

const route = useRoute();
const queryCategory = typeof route.query.category === 'string' ? route.query.category : '';
if (queryCategory && VALID_CATEGORIES.has(queryCategory)) {
  reportCategory.value = queryCategory as 'sales' | 'inventory' | 'suppliers' | 'expenses';
}

const isReportLoading = computed(() => {
  if (reportCategory.value === 'sales') {
    return vm.isFetchingSales.value;
  }
  if (reportCategory.value === 'inventory') {
    return inventoryReportType.value === 'all' ? vm.isFetchingProducts.value : isLoadingMovements.value;
  }
  if (reportCategory.value === 'suppliers') {
    return vm.isFetchingSuppliers.value;
  }
  if (reportCategory.value === 'expenses') {
    return isLoadingExpenses.value;
  }
  return false;
});

const loadingLabel = computed(() => {
  if (reportCategory.value === 'sales') return 'Fetching Sales & Profit Reports';
  if (reportCategory.value === 'inventory') return 'Fetching Inventory Status Reports';
  if (reportCategory.value === 'suppliers') return 'Fetching Supplier Overview Reports';
  if (reportCategory.value === 'expenses') return 'Fetching Expense Operations Reports';
  return 'Loading Report Data';
});

const loadingSublabel = computed(() => {
  if (reportCategory.value === 'sales') return 'Querying /api/sales for transaction metrics & net profits...';
  if (reportCategory.value === 'inventory') return 'Querying /api/products for catalog stock levels...';
  if (reportCategory.value === 'suppliers') return 'Querying /api/suppliers for supplier ledger...';
  if (reportCategory.value === 'expenses') return 'Querying /api/financial-reports/expenses for active branch expenses...';
  return 'Please wait while analytical data is compiled...';
});

const filteredStockMovements = computed(() => {
  if (movementTypeFilter.value === 'ALL') {
    return stockMovementsList.value;
  }
  return stockMovementsList.value.filter(sm => {
    return (sm.type || '').toUpperCase() === movementTypeFilter.value.toUpperCase();
  });
});

const totalRestockQuantity = computed(() => {
  return filteredStockMovements.value.reduce((acc, sm) => acc + (Number(sm.quantity) || 0), 0);
});

const totalRestockValuation = computed(() => {
  return filteredStockMovements.value.reduce((acc, sm) => {
    const price = sm.costPrice || sm.sellingPrice || 0;
    return acc + ((Number(sm.quantity) || 0) * price);
  }, 0);
});

const fetchStockMovements = async () => {
  const branchId = localStorage.getItem('branchId');
  if (!branchId || branchId === 'null' || branchId === 'undefined') return;
  isLoadingMovements.value = true;
  try {
    const res = await api.get<StockMovement[]>(`/api/products/stock-movements?storeBranchId=${branchId}&startDate=${fromDate.value}&endDate=${toDate.value}`);
    stockMovementsList.value = res || [];
  } catch (err) {
    console.error('Failed to fetch stock movements:', err);
    stockMovementsList.value = [];
  } finally {
    isLoadingMovements.value = false;
  }
};

const fetchExpenseOperations = async () => {
  const branchId = vm.activeBranchId.value || localStorage.getItem('branchId');
  const params = new URLSearchParams();
  if (fromDate.value) params.append('startDate', fromDate.value);
  if (toDate.value) params.append('endDate', toDate.value);
  if (branchId && branchId !== 'null' && branchId !== 'undefined') {
    params.append('branchId', branchId);
    params.append('storeBranchId', branchId);
  }
  isLoadingExpenses.value = true;
  try {
    const res = await api.get<ExpenseOperationsReportResponse>(`/api/financial-reports/expenses?${params.toString()}`);
    expenseReport.value = res || null;
    if (expenseAccountFilter.value !== 'ALL') {
      const accountStillExists = (res?.accountBreakdown || []).some(a => a.accountId === expenseAccountFilter.value);
      if (!accountStillExists) {
        expenseAccountFilter.value = 'ALL';
      }
    }
  } catch (err) {
    console.error('Failed to fetch expense operations report:', err);
    expenseReport.value = null;
  } finally {
    isLoadingExpenses.value = false;
  }
};

const expenseCurrency = computed(() => {
  const c = expenseReport.value?.currency;
  if (c === 'TZS' || c === 'USD' || c === 'EUR') return c;
  return currency.value;
});

const expenseBranchName = computed(() => {
  return expenseReport.value?.branchName || vm.activeBranchName.value || localStorage.getItem('branchName') || '';
});

const expenseAccountBreakdown = computed(() => expenseReport.value?.accountBreakdown || []);

const isExpenseSourceMatch = (refType?: string) => {
  const rt = (refType || 'MANUAL').toUpperCase();
  if (expenseSourceFilter.value === 'ALL') return true;
  if (expenseSourceFilter.value === 'CASH_MOVEMENT') return rt === 'CASH_MOVEMENT';
  if (expenseSourceFilter.value === 'LOSSES') {
    return rt === 'STOCK_DAMAGE' || rt === 'SHIFT_DISCREPANCY' || rt === 'INTERNAL_CONSUMPTION';
  }
  // DIRECT
  return rt !== 'CASH_MOVEMENT' && rt !== 'STOCK_DAMAGE' && rt !== 'SHIFT_DISCREPANCY' && rt !== 'INTERNAL_CONSUMPTION';
};

const filteredExpenses = computed<ExpenseOperationItem[]>(() => {
  let list = expenseReport.value?.items || [];
  if (expenseSourceFilter.value !== 'ALL') {
    list = list.filter(item => isExpenseSourceMatch(item.referenceType));
  }
  if (expenseAccountFilter.value !== 'ALL') {
    list = list.filter(item => item.accountId === expenseAccountFilter.value);
  }
  if (expenseSearchQuery.value.trim()) {
    const q = expenseSearchQuery.value.toLowerCase().trim();
    list = list.filter(item =>
      (item.description && item.description.toLowerCase().includes(q)) ||
      (item.accountName && item.accountName.toLowerCase().includes(q)) ||
      (item.accountCode && item.accountCode.toLowerCase().includes(q)) ||
      (item.entryNumber && item.entryNumber.toLowerCase().includes(q)) ||
      (item.recordedByName && item.recordedByName.toLowerCase().includes(q))
    );
  }
  return list;
});

const paginatedExpenses = computed(() => {
  const start = (expenseCurrentPage.value - 1) * expenseItemsPerPage;
  return filteredExpenses.value.slice(start, start + expenseItemsPerPage);
});

const expenseTotalPages = computed(() => {
  return Math.ceil(filteredExpenses.value.length / expenseItemsPerPage) || 1;
});

const totalExpensesAmount = computed(() => {
  if (expenseSourceFilter.value === 'ALL' && expenseAccountFilter.value === 'ALL' && !expenseSearchQuery.value.trim()) {
    return Number(expenseReport.value?.totalExpenses) || 0;
  }
  return filteredExpenses.value.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
});

const cashPayoutExpensesTotal = computed(() => {
  if (expenseSourceFilter.value === 'ALL' && expenseAccountFilter.value === 'ALL' && !expenseSearchQuery.value.trim()) {
    return Number(expenseReport.value?.cashPayoutTotal) || 0;
  }
  return filteredExpenses.value
    .filter(item => (item.referenceType || '').toUpperCase() === 'CASH_MOVEMENT')
    .reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
});

const operationalLossesTotal = computed(() => {
  if (expenseSourceFilter.value === 'ALL' && expenseAccountFilter.value === 'ALL' && !expenseSearchQuery.value.trim()) {
    return Number(expenseReport.value?.operationalLossesTotal) || 0;
  }
  return filteredExpenses.value
    .filter(item => {
      const rt = (item.referenceType || '').toUpperCase();
      return rt === 'STOCK_DAMAGE' || rt === 'SHIFT_DISCREPANCY' || rt === 'INTERNAL_CONSUMPTION';
    })
    .reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
});

const directJournalExpensesTotal = computed(() => {
  if (expenseSourceFilter.value === 'ALL' && expenseAccountFilter.value === 'ALL' && !expenseSearchQuery.value.trim()) {
    return Number(expenseReport.value?.directExpensesTotal) || 0;
  }
  return filteredExpenses.value
    .filter(item => {
      const rt = (item.referenceType || '').toUpperCase();
      return rt !== 'CASH_MOVEMENT' && rt !== 'STOCK_DAMAGE' && rt !== 'SHIFT_DISCREPANCY' && rt !== 'INTERNAL_CONSUMPTION';
    })
    .reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
});

const formatExpenseSourceLabel = (refType?: string) => {
  const rt = (refType || 'MANUAL').toUpperCase();
  if (rt === 'CASH_MOVEMENT') return 'PETTY CASH PAYOUT';
  if (rt === 'STOCK_DAMAGE') return 'STOCK WASTAGE';
  if (rt === 'SHIFT_DISCREPANCY') return 'CASH SHORTAGE';
  if (rt === 'INTERNAL_CONSUMPTION') return 'INTERNAL USE';
  if (rt === 'EXPENSE') return 'DIRECT EXPENSE';
  return rt.replace(/_/g, ' ');
};

const getExpenseSourceBadgeClass = (refType?: string) => {
  const rt = (refType || 'MANUAL').toUpperCase();
  if (rt === 'CASH_MOVEMENT') return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20';
  if (rt === 'STOCK_DAMAGE' || rt === 'SHIFT_DISCREPANCY' || rt === 'INTERNAL_CONSUMPTION') {
    return 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20';
  }
  return 'bg-primary-container/30 text-primary border-primary/20';
};

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return dateStr;
  }
};

const getMovementTypeBadgeClass = (type: string) => {
  const t = (type || '').toUpperCase();
  if (t === 'PURCHASE' || t === 'IN' || t === 'ADD') {
    return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
  } else if (t === 'DAMAGED') {
    return 'bg-error/10 text-error border-error/20';
  } else if (t === 'ADJUSTMENT') {
    return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
  } else if (t === 'TRANSFER') {
    return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
  } else if (t === 'RETURN') {
    return 'bg-purple-500/10 text-purple-600 border-purple-500/20';
  } else if (t === 'SALE' || t === 'OUT') {
    return 'bg-slate-500/10 text-slate-600 border-slate-500/20';
  }
  return 'bg-primary/10 text-primary border-primary/20';
};

const applyFilters = (resetPages: boolean | Event = true) => {
  if (resetPages !== false) {
    inventoryCurrentPage.value = 1;
    restockCurrentPage.value = 1;
    expenseCurrentPage.value = 1;
  }
  if (reportCategory.value === 'sales') {
    vm.fetchSalesHistory(fromDate.value, toDate.value);
  } else if (reportCategory.value === 'inventory') {
    if (inventoryReportType.value === 'all') {
      vm.fetchProducts();
    } else {
      fetchStockMovements();
    }
  } else if (reportCategory.value === 'suppliers') {
    vm.fetchSuppliers();
  } else if (reportCategory.value === 'expenses') {
    fetchExpenseOperations();
  }
};

onMounted(() => {
  applyFilters(false);
});

onBeforeRouteLeave((to) => {
  if (to.path === '/receipt') {
    saveReportsFilterState();
  } else {
    clearSavedReportsFilterState();
  }
});

watch(reportCategory, () => {
  applyFilters();
});

watch(inventoryReportType, () => {
  if (reportCategory.value === 'inventory') {
    applyFilters();
  }
});

watch(() => vm.activeBranchId.value, () => {
  applyFilters();
});

watch([expenseSourceFilter, expenseAccountFilter, expenseSearchQuery], () => {
  expenseCurrentPage.value = 1;
});

// Helper to check if sale status represents a valid revenue-recognized sale (PAID, UNPAID, PARTIALLY_PAID)
const isRevenueSaleStatus = (status?: string) => {
  if (!status) return true;
  const s = status.toUpperCase();
  return s === 'PAID' || s === 'SUCCESS' || s === 'COMPLETED' || s === 'UNPAID' || s === 'PARTIALLY_PAID' || s === 'PARTIAL';
};

// Dynamic filtering for Sales report
const filteredTransactions = computed(() => {
  let list = transactionsHistory.value;
  if (fromDate.value) {
    list = list.filter(t => t.date >= fromDate.value);
  }
  if (toDate.value) {
    list = list.filter(t => t.date <= toDate.value);
  }
  if (statusFilter.value !== 'ALL') {
    list = list.filter(t => {
      const st = (t.status || 'PAID').toUpperCase();
      if (statusFilter.value === 'PAID') return st === 'PAID' || st === 'SUCCESS' || st === 'COMPLETED';
      if (statusFilter.value === 'UNPAID') return st === 'UNPAID';
      if (statusFilter.value === 'VOID') return st === 'VOID' || st === 'REVERSED';
      if (statusFilter.value === 'PARTIALLY_PAID') return st === 'PARTIALLY_PAID' || st === 'PARTIAL';
      return true;
    });
  }
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim();
    list = list.filter(t => 
      (t.id && t.id.toLowerCase().includes(q)) ||
      (t.refCode && t.refCode.toLowerCase().includes(q)) ||
      (t.cashierName && t.cashierName.toLowerCase().includes(q)) ||
      (t.customerName && t.customerName.toLowerCase().includes(q)) ||
      (t.customerCode && t.customerCode.toLowerCase().includes(q)) ||
      (t.paymentMethod && t.paymentMethod.toLowerCase().includes(q))
    );
  }
  return list;
});

const resolvedHistory = computed(() => {
  return filteredTransactions.value;
});

// Revenue: Sum of all valid sales (PAID, UNPAID, PARTIALLY_PAID) excluding VOID/REFUNDED/PENDING_APPROVAL
const totalInvoiced = computed(() => {
  return filteredTransactions.value
    .filter(t => isRevenueSaleStatus(t.status))
    .reduce((acc, t) => acc + Math.max(0, t.total), 0);
});

const totalUnpaid = computed(() => {
  return filteredTransactions.value
    .filter(t => (t.status || '').toUpperCase() === 'UNPAID')
    .reduce((acc, t) => acc + Math.max(0, t.total), 0);
});

const totalVoided = computed(() => {
  return filteredTransactions.value
    .filter(t => {
      const st = (t.status || '').toUpperCase();
      return st === 'VOID' || st === 'REVERSED' || t.total < 0;
    })
    .reduce((acc, t) => acc + Math.abs(t.total), 0);
});

const getItemUnitCost = (item: CartItem) => {
  let unitCost = item.product?.cost || 0;
  if (!unitCost && item.product?.id) {
    const found = vm.products.value.find(p => p.id === item.product.id);
    if (found && found.cost) {
      const factor = found.conversionFactor && found.conversionFactor > 1 ? found.conversionFactor : 1;
      unitCost = (!item.isWholesale && factor > 1) ? (found.cost / factor) : found.cost;
    }
  }
  if (!unitCost && item.product?.price) {
    // Estimated Cost of Goods Sold (70% of selling price) if item cost is unpopulated
    unitCost = item.product.price * 0.70;
  }
  return unitCost;
};

const getItemLineSubtotal = (item: CartItem) => {
  if (item.subtotal != null) return Number(item.subtotal) || 0;
  const unitPrice = Number(item.product?.price) || 0;
  const qty = Number(item.quantity) || 0;
  const discAmt = item.discountAmount != null
    ? Number(item.discountAmount) || 0
    : (unitPrice * qty * ((Number(item.discount) || 0) / 100));
  return Math.max(0, unitPrice * qty - discAmt);
};

const getItemProfit = (txn: Transaction, item: CartItem) => {
  const st = (txn.status || '').toUpperCase();
  if (st === 'VOID' || st === 'REVERSED') return 0;
  if (typeof item.profit === 'number') return item.profit;
  return getItemLineSubtotal(item) - (getItemUnitCost(item) * (Number(item.quantity) || 0));
};

const getTransactionCost = (txn: Transaction) => {
  if (!txn.items || txn.items.length === 0) return Math.max(0, txn.total * 0.70);
  return txn.items.reduce((sum, item) => sum + (getItemUnitCost(item) * item.quantity), 0);
};

const getTransactionProfit = (txn: Transaction) => {
  const st = (txn.status || '').toUpperCase();
  if (st === 'VOID' || st === 'REVERSED') return 0;
  if (typeof txn.grossProfit === 'number') return txn.grossProfit;
  const cost = getTransactionCost(txn);
  return txn.total - cost;
};

const totalProfit = computed(() => {
  return filteredTransactions.value
    .filter(t => isRevenueSaleStatus(t.status))
    .reduce((acc, t) => acc + getTransactionProfit(t), 0);
});

const totalByMethod = (method: string) => {
  return filteredTransactions.value
    .filter(t => {
      const isMethodMatch = t.paymentMethod.toLowerCase() === method.toLowerCase() ||
        (method.toLowerCase() === 'cash' && t.paymentMethod.toUpperCase() === 'CASH') ||
        (method.toLowerCase() === 'm-pesa' && (t.paymentMethod.toUpperCase() === 'MOBILE' || t.paymentMethod.toUpperCase() === 'M-PESA')) ||
        (method.toLowerCase() === 'card' && t.paymentMethod.toUpperCase() === 'CARD') ||
        (method.toLowerCase() === 'credit' && (t.paymentMethod.toUpperCase() === 'CREDIT' || t.paymentMethod.toUpperCase() === 'ON CREDIT'));
      return isMethodMatch && isRevenueSaleStatus(t.status);
    })
    .reduce((acc, t) => acc + Math.max(0, t.total), 0);
};

// Inventory report computed fields

const productsList = computed(() => vm.products.value);

const paginatedProductsList = computed(() => {
  const start = (inventoryCurrentPage.value - 1) * inventoryItemsPerPage;
  return productsList.value.slice(start, start + inventoryItemsPerPage);
});

const inventoryTotalPages = computed(() => {
  return Math.ceil(productsList.value.length / inventoryItemsPerPage) || 1;
});

const paginatedStockMovements = computed(() => {
  const start = (restockCurrentPage.value - 1) * restockItemsPerPage;
  return filteredStockMovements.value.slice(start, start + restockItemsPerPage);
});

const restockTotalPages = computed(() => {
  return Math.ceil(filteredStockMovements.value.length / restockItemsPerPage) || 1;
});

const totalInventoryItems = computed(() => {
  return productsList.value.reduce((acc, p) => acc + p.stock, 0);
});

const lowStockItemsCount = computed(() => {
  return productsList.value.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
});

const totalInventoryValuation = computed(() => {
  return productsList.value.reduce((acc, p) => acc + (p.stock * p.price), 0);
});

// Suppliers report computed fields
const suppliersList = computed(() => vm.suppliers.value);

const totalSuppliers = computed(() => suppliersList.value.length);

const activeSuppliers = computed(() => {
  return suppliersList.value.filter(s => s.status === 'Active').length;
});

const totalOutstandingBalance = computed(() => {
  return suppliersList.value.reduce((acc, s) => acc + s.balance, 0);
});

// Refactored Export Report Trigger
const exportToCSV = (headers: string[], rows: any[][], filename: string) => {
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
};

const escapeExportHtml = (val: unknown) => {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

const getExportStoreName = () => {
  return vm.activeStoreName.value || vm.settings.value.name || localStorage.getItem('storeName') || 'Store';
};

const getExportBranchName = () => {
  return (reportCategory.value === 'expenses' ? expenseBranchName.value : '')
    || vm.activeBranchName.value
    || localStorage.getItem('branchName')
    || 'N/A';
};

const exportToExcelHtml = (title: string, metadata: string, kpis: { label: string, value: string }[], headers: string[], rows: any[][], filename: string) => {
  const storeName = getExportStoreName();
  const branchName = getExportBranchName();
  const branchContact = resolveBranchContact(vm.settings.value, vm.activeBranchId.value, branchName);
  const kpisHtml = kpis.map(k => `
    <td colspan="2" style="background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 10px; text-align: center;">
      <span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold; display: block;">${escapeExportHtml(k.label)}</span><br>
      <span style="font-size: 14px; font-weight: bold; color: #0f172a; font-family: monospace;">${escapeExportHtml(k.value)}</span>
    </td>
  `).join('<td style="width: 20px; border: none;"></td>');

  const tableHeadersHtml = headers.map(h => `
    <th style="background-color: #f1f5f9; color: #475569; font-weight: bold; border: 1px solid #cbd5e1; padding: 8px; text-transform: uppercase; font-size: 10px; text-align: left;">${escapeExportHtml(h)}</th>
  `).join('');

  const tableRowsHtml = rows.map((row, idx) => `
    <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}">
      ${row.map(val => `
        <td style="border: 1px solid #e2e8f0; padding: 8px; font-size: 10px; color: #334155;">${escapeExportHtml(val)}</td>
      `).join('')}
    </tr>
  `).join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: sans-serif; }
      </style>
    </head>
    <body>
      <table style="border: none;">
        <tr>
          <td colspan="4" style="font-size: 18px; font-weight: bold; color: #F4511E;">${escapeExportHtml(storeName)}</td>
        </tr>
        <tr>
          <td colspan="4" style="font-size: 10px; color: #64748b;">
            Branch: ${escapeExportHtml(branchName)} | TIN: ${escapeExportHtml(vm.settings.value.tin || 'N/A')}<br>
            ${branchContact.location ? `Address: ${escapeExportHtml(branchContact.location)}` : ''}${branchContact.location && branchContact.phone ? ' | ' : ''}${branchContact.phone ? `Tel: ${escapeExportHtml(branchContact.phone)}` : ''}
          </td>
        </tr>
        <tr style="height: 20px;"><td colspan="4"></td></tr>
        <tr>
          <td colspan="4" style="font-size: 14px; font-weight: bold; color: #0f172a;">${escapeExportHtml(title)}</td>
        </tr>
        <tr>
          <td colspan="4" style="font-size: 10px; color: #64748b;">${escapeExportHtml(metadata)}</td>
        </tr>
        <tr style="height: 20px;"><td colspan="4"></td></tr>
      </table>

      <!-- KPIs Summary -->
      <table style="border: none; margin-bottom: 20px;">
        <tr>
          ${kpisHtml}
        </tr>
      </table>

      <table style="border-collapse: collapse; width: 100%;">
        <thead>
          <tr>${tableHeadersHtml}</tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
      </table>

      <br>
      <span style="font-size: 8px; color: #94a3b8;">Generated by ${escapeExportHtml(getExportStoreName())} (${escapeExportHtml(getExportBranchName())}) on ${new Date().toLocaleString()}</span>
    </body>
    </html>
  `;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
};

const exportToPDF = (title: string, metadata: string, kpis: { label: string, value: string }[], headers: string[], rows: any[][]) => {
  const storeName = getExportStoreName();
  const branchName = getExportBranchName();
  const branchContact = resolveBranchContact(vm.settings.value, vm.activeBranchId.value, branchName);
  const storeTin = vm.settings.value.tin || '';
  const storePhone = branchContact.phone;
  const storeAddress = branchContact.location;
  const storeEmail = branchContact.email;
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const kpisHtml = kpis.map(k => `
    <div class="kpi-card">
      <div class="kpi-label">${escapeExportHtml(k.label)}</div>
      <div class="kpi-value">${escapeExportHtml(k.value)}</div>
    </div>
  `).join('');

  const tableHeadersHtml = headers.map(h => `<th>${escapeExportHtml(h)}</th>`).join('');
  const tableRowsHtml = rows.map(row => `
    <tr>
      ${row.map(val => `<td>${escapeExportHtml(val)}</td>`).join('')}
    </tr>
  `).join('');

  const kpiColumns = Math.min(4, Math.max(1, kpis.length));
  const isWideTable = headers.length > 8;

  const html = `
    <html>
      <head>
        <title>${escapeExportHtml(title)}</title>
        <style>
          @page { size: ${isWideTable ? 'A4 landscape' : 'A4'}; margin: 12mm; }
          body { font-family: 'Inter', system-ui, -apple-system, sans-serif; color: #1e293b; margin: 0; padding: 0; font-size: 11px; line-height: 1.5; }
          .header-container { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 20px; }
          .logo-area { font-weight: 900; font-size: 18px; color: #F4511E; letter-spacing: -0.5px; }
          .store-info { text-align: right; font-size: 10px; color: #64748b; line-height: 1.4; }
          .report-title { font-size: 16px; font-weight: 800; text-transform: uppercase; color: #0f172a; margin-top: 0; margin-bottom: 5px; }
          .report-meta { font-size: 10px; color: #64748b; margin-bottom: 20px; }
          
          .kpi-container { display: grid; grid-template-columns: repeat(${kpiColumns}, 1fr); gap: 12px; margin-bottom: 20px; }
          .kpi-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; }
          .kpi-label { font-size: 9px; font-weight: bold; text-transform: uppercase; color: #64748b; margin-bottom: 4px; letter-spacing: 0.5px; }
          .kpi-value { font-size: 13px; font-weight: 800; color: #0f172a; font-family: monospace; }
          
          table { width: 100%; border-collapse: collapse; margin-top: 10px; page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          th { background: #f1f5f9; text-align: left; font-weight: bold; color: #475569; border-bottom: 2px solid #cbd5e1; padding: ${isWideTable ? '5px 5px' : '8px 10px'}; font-size: ${isWideTable ? '7.5px' : '9px'}; text-transform: uppercase; overflow-wrap: anywhere; word-break: break-word; }
          td { border-bottom: 1px solid #e2e8f0; padding: ${isWideTable ? '5px 5px' : '8px 10px'}; font-size: ${isWideTable ? '8px' : '10px'}; color: #334155; overflow-wrap: anywhere; word-break: break-word; }
          tr:nth-child(even) { background-color: #f8fafc; }
          
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .font-mono { font-family: monospace; }
          .font-bold { font-weight: bold; }
          
          .footer { position: fixed; bottom: 0; left: 0; right: 0; border-top: 1px solid #e2e8f0; padding-top: 8px; font-size: 8px; color: #94a3b8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header-container">
          <div>
            <div class="logo-area">${escapeExportHtml(storeName)}</div>
            <div class="store-info" style="text-align: left; margin-top: 5px;">
              ${storeTin ? `TIN: ${escapeExportHtml(storeTin)}<br>` : ''}
              ${storePhone ? `Tel: ${escapeExportHtml(storePhone)}` : ''}
            </div>
          </div>
          <div class="store-info">
            <strong>Branch: ${escapeExportHtml(branchName)}</strong><br>
            ${storeAddress ? `${escapeExportHtml(storeAddress)}<br>` : ''}
            ${storeEmail ? escapeExportHtml(storeEmail) : ''}
          </div>
        </div>

        <h1 class="report-title">${escapeExportHtml(title)}</h1>
        <div class="report-meta">${escapeExportHtml(metadata)}</div>

        <div class="kpi-container">
          ${kpisHtml}
        </div>

        <table>
          <thead>
            <tr>${tableHeadersHtml}</tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>

        <div class="footer">
          <span>${escapeExportHtml(storeName)} (${escapeExportHtml(branchName)}) • Generated on ${new Date().toLocaleString()}</span>
          <span>Page 1 of 1</span>
        </div>
      </body>
    </html>
  `;

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    showToast('Failed to initialize print frame.', 'error');
    document.body.removeChild(iframe);
    return;
  }

  iframeDoc.write(html);
  iframeDoc.close();

  setTimeout(() => {
    if (iframe.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }
    document.body.removeChild(iframe);
  }, 300);
};

const resolveOriginalSaleDetailsMap = async (txns: Transaction[]): Promise<Map<string, Transaction>> => {
  const byId = new Map<string, Transaction>();
  for (const t of transactionsHistory.value) {
    if (t.id) byId.set(t.id, t);
  }

  const missingIds = Array.from(
    new Set(
      txns
        .filter(t => t.reversedById && (!t.items || t.items.length === 0) && !byId.has(t.reversedById))
        .map(t => t.reversedById as string)
    )
  );

  if (missingIds.length > 0) {
    const fetched = await Promise.allSettled(
      missingIds.map(id => api.get<any>(`/api/sales/${id}`))
    );
    fetched.forEach((res, idx) => {
      const origId = missingIds[idx];
      if (origId && res.status === 'fulfilled' && res.value) {
        const s = res.value;
        byId.set(origId, {
          id: s.id || origId,
          date: s.createdAt ? String(s.createdAt).slice(0, 10) : '',
          createdAt: s.createdAt || undefined,
          cashierId: s.cashierId || undefined,
          cashierName: s.cashierName || undefined,
          customerId: s.customerId || undefined,
          customerName: s.customerName || undefined,
          customerCode: s.customerCode || undefined,
          total: Number(s.totalAmount) || 0,
          subtotal: Number(s.grossAmount ?? s.subtotal ?? s.totalAmount) || 0,
          discount: Number(s.totalDiscountAmount) || 0,
          tax: 0,
          paymentMethod: s.paymentMethod || 'CASH',
          amountReceived: Number(s.totalAmount) || 0,
          changeDue: 0,
          status: s.status || 'VOID',
          items: (s.items || []).map((item: any) => ({
            product: {
              id: item.productId,
              name: item.productName || 'Product',
              barcode: item.productBarcode || '',
              category: 'General',
              cost: Number(item.unitCost ?? item.costPrice ?? item.cost) || 0,
              price: Number(item.unitPrice) || 0,
              conversionFactor: item.conversionFactor ? Number(item.conversionFactor) : undefined,
              stock: 0,
              minStock: 10,
              status: 'In Stock' as const,
              supplier: '',
            },
            quantity: Number(item.quantity) || 1,
            discount: Number(item.discountPercent) || 0,
            subtotal: item.subtotal != null ? Number(item.subtotal) : undefined,
            profit: item.profit != null ? Number(item.profit) : undefined,
            isWholesale: Boolean(item.isWholesale ?? item.wholesale),
          }))
        });
      }
    });
  }

  return byId;
};

const handleExportReport = async () => {
  let title = '';
  let metadata = '';
  let filename = '';
  
  let headers: string[] = [];
  let rows: any[][] = [];
  let kpis: { label: string, value: string }[] = [];

  const dateStr = new Date().toISOString().split('T')[0];

  if (reportCategory.value === 'sales') {
    const actor = vm.user.value || localStorage.getItem('cashierName') || 'Admin';
    const branchName = vm.activeBranchName.value || localStorage.getItem('branchName') || '';
    const branchLabel = branchName ? `Branch: ${branchName} | ` : '';
    title = 'Sales Operations Report';
    const dateRangeStr = (fromDate.value || toDate.value) 
      ? `Date Range: ${fromDate.value || 'Start'} to ${toDate.value || 'Today'}` 
      : 'All Time';
    metadata = `${branchLabel}${dateRangeStr} | Generated by ${actor}`;
    filename = `JENGA-SALES-OPERATIONS-REPORT-${dateStr}`;

    const salesById = await resolveOriginalSaleDetailsMap(resolvedHistory.value);

    headers = ['Transaction Ref', 'Product Sold', 'Qty', 'Unit Price', 'Line Total', 'Profit / Loss', 'Cashier (Sold By)', 'Customer', 'Timestamp', 'Payment Method', 'Status'];
    rows = resolvedHistory.value.flatMap(t => {
      const statusStr = (t.status || 'PAID').toUpperCase();
      const isVoid = statusStr === 'VOID' || statusStr === 'REVERSED';
      const isReversalEntry = Boolean(t.reversedById);
      const origSale = t.reversedById ? salesById.get(t.reversedById) : undefined;
      const effectiveItems = (t.items && t.items.length > 0) ? t.items : (origSale?.items || []);

      const cashierLabel = origSale?.cashierName
        ? (t.cashierName && t.cashierName !== origSale.cashierName
            ? `${origSale.cashierName} (Rev. by ${t.cashierName})`
            : origSale.cashierName)
        : (t.cashierName || 'N/A');

      const custName = t.customerName || origSale?.customerName;
      const custCode = t.customerCode || origSale?.customerCode;
      const customerLabel = custName ? `${custName}${custCode ? ` (${custCode})` : ''}` : 'Walk-in Customer';
      const timestampLabel = t.createdAt ? formatDateTime(t.createdAt) : t.date;
      const statusDisplay = isReversalEntry ? 'VOID (REVERSAL)' : statusStr;

      if (effectiveItems.length === 0) {
        const txnProfit = getTransactionProfit(t);
        const fallbackItemLabel = isReversalEntry && t.reversedById
          ? `Reversed Sale #${t.reversedById.slice(0, 8).toUpperCase()}`
          : (isVoid ? 'Voided Sale (No Item Details)' : 'Transaction Summary');
        return [[
          t.id,
          fallbackItemLabel,
          '-',
          '-',
          formatCurrency(t.total, currency.value),
          isVoid ? formatCurrency(0, currency.value) : `${txnProfit >= 0 ? '+' : ''}${formatCurrency(txnProfit, currency.value)}`,
          cashierLabel,
          customerLabel,
          timestampLabel,
          t.paymentMethod,
          statusDisplay
        ]];
      }

      return effectiveItems.map(item => {
        const baseName = item.product?.name
          ? (item.isWholesale ? `${item.product.name} (Wholesale)` : item.product.name)
          : 'Product';
        const productName = isReversalEntry ? `${baseName} (Reversal)` : baseName;
        const qtyDisplay = isReversalEntry ? -Math.abs(Number(item.quantity) || 0) : item.quantity;
        const unitPrice = Number(item.product?.price) || 0;
        const lineSubtotal = getItemLineSubtotal(item);
        const lineTotalDisplay = isReversalEntry
          ? `-${formatCurrency(lineSubtotal, currency.value)}`
          : formatCurrency(lineSubtotal, currency.value);
        const itemProfit = getItemProfit(t, item);

        return [
          t.id,
          productName,
          qtyDisplay,
          formatCurrency(unitPrice, currency.value),
          lineTotalDisplay,
          isVoid ? formatCurrency(0, currency.value) : `${itemProfit >= 0 ? '+' : ''}${formatCurrency(itemProfit, currency.value)}`,
          cashierLabel,
          customerLabel,
          timestampLabel,
          t.paymentMethod,
          statusDisplay
        ];
      });
    });

    kpis = [
      { label: 'Total Recognized Sales', value: formatCurrency(totalInvoiced.value, currency.value) },
      { label: 'Settled / Paid Sales', value: formatCurrency(Math.max(0, totalInvoiced.value - totalUnpaid.value), currency.value) },
      { label: 'Unpaid Receivables', value: formatCurrency(totalUnpaid.value, currency.value) },
      { label: 'Voided / Reversals', value: formatCurrency(totalVoided.value, currency.value) },
      { label: 'Gross Profit / Loss', value: `${totalProfit.value >= 0 ? '+' : ''}${formatCurrency(totalProfit.value, currency.value)}` }
    ];

  } else if (reportCategory.value === 'inventory') {
    if (inventoryReportType.value === 'restock') {
      title = 'Restock & Stock Movement History Report';
      metadata = `Date Range: ${fromDate.value} to ${toDate.value} | Generated by Admin`;
      filename = `JENGA-RESTOCK-REPORT-${dateStr}`;

      headers = ['Date & Time', 'Product Name', 'Movement Type', 'Quantity', 'Cost Price', 'Selling Price', 'Added / Created By'];
      rows = filteredStockMovements.value.map(sm => [
        formatDateTime(sm.createdAt),
        sm.productName || 'Product',
        (sm.type || 'PURCHASE').toUpperCase(),
        `+${sm.quantity}`,
        formatCurrency(sm.costPrice || 0, currency.value),
        formatCurrency(sm.sellingPrice || 0, currency.value),
        sm.createdByName || sm.createdById || 'System / Admin'
      ]);

      kpis = [
        { label: 'Restock Log Entries', value: String(filteredStockMovements.value.length) },
        { label: 'Total Units Restocked', value: String(totalRestockQuantity.value) },
        { label: 'Restock Valuation', value: formatCurrency(totalRestockValuation.value, currency.value) }
      ];
    } else {
      title = 'Inventory Valuation Status Report';
      metadata = `Current Catalog Snapshot | Generated by Admin`;
      filename = `JENGA-INVENTORY-REPORT-${dateStr}`;

      headers = ['Barcode', 'Product Name', 'Category', 'Stock Level', 'Min Reorder Level', 'Cost Price', 'Selling Price', 'Valuation', 'Status'];
      rows = productsList.value.map(p => [
        p.barcode || 'N/A',
        p.name,
        p.category,
        p.stock,
        p.minStock,
        formatCurrency(p.cost, currency.value),
        formatCurrency(p.price, currency.value),
        formatCurrency(p.stock * p.price, currency.value),
        p.stock === 0 ? 'OUT OF STOCK' : (p.stock <= p.minStock ? 'LOW STOCK' : 'IN STOCK')
      ]);

      kpis = [
        { label: 'Total Stock Units', value: String(totalInventoryItems.value) },
        { label: 'Low Stock Items', value: String(lowStockItemsCount.value) },
        { label: 'Inventory Valuation', value: formatCurrency(totalInventoryValuation.value, currency.value) }
      ];
    }

  } else if (reportCategory.value === 'suppliers') {
    title = 'Supplier Payables Ledger Report';
    metadata = `Active Vendor Accounts Snapshot | Generated by Sarah K.`;
    filename = `JENGA-SUPPLIERS-REPORT-${dateStr}`;

    headers = ['Supplier Code', 'Name', 'Contact Person', 'Phone', 'Email', 'Category', 'Outstanding Balance', 'Status'];
    rows = suppliersList.value.map(s => [
      s.code,
      s.name,
      s.contactPerson,
      s.phone,
      s.email,
      s.category,
      formatCurrency(s.balance, currency.value),
      s.status.toUpperCase()
    ]);

    kpis = [
      { label: 'Total Suppliers', value: String(totalSuppliers.value) },
      { label: 'Active Accounts', value: String(activeSuppliers.value) },
      { label: 'Outstanding Liabilities', value: formatCurrency(totalOutstandingBalance.value, currency.value) }
    ];
  } else if (reportCategory.value === 'expenses') {
    const actor = vm.user.value || localStorage.getItem('cashierName') || 'Admin';
    const branchLabel = expenseBranchName.value ? `Branch: ${expenseBranchName.value} | ` : '';
    const dateRangeStr = (fromDate.value || toDate.value)
      ? `Date Range: ${fromDate.value || 'Start'} to ${toDate.value || 'Today'}`
      : 'All Time';

    title = 'Expense Operations Report';
    metadata = `${branchLabel}${dateRangeStr} | Generated by ${actor}`;
    filename = `JENGA-EXPENSE-OPERATIONS-REPORT-${dateStr}`;

    headers = ['Entry No.', 'Source', 'Date', 'Account Code', 'Expense Account', 'Description / Reason', 'Recorded By', 'Amount'];
    rows = filteredExpenses.value.map(item => [
      item.entryNumber,
      formatExpenseSourceLabel(item.referenceType),
      item.entryDate,
      item.accountCode,
      item.accountName,
      item.description || '-',
      item.recordedByName || '-',
      formatCurrency(item.amount, expenseCurrency.value)
    ]);

    kpis = [
      { label: 'Total Expenses', value: formatCurrency(totalExpensesAmount.value, expenseCurrency.value) },
      { label: 'Petty Cash Payouts', value: formatCurrency(cashPayoutExpensesTotal.value, expenseCurrency.value) },
      { label: 'Losses & Adjustments', value: formatCurrency(operationalLossesTotal.value, expenseCurrency.value) },
      { label: 'Direct / Ledger Expenses', value: formatCurrency(directJournalExpensesTotal.value, expenseCurrency.value) }
    ];
  }

  const format = exportFormat.value;
  if (format === 'PDF') {
    exportToPDF(title, metadata, kpis, headers, rows);
  } else if (format === 'EXCEL') {
    exportToExcelHtml(title, metadata, kpis, headers, rows, `${filename}.xls`);
  } else if (format === 'CSV') {
    exportToCSV(headers, rows, `${filename}.csv`);
  }
};

const handleRowClick = (txn: Transaction) => {
  if (!txn) return;
  saveReportsFilterState();
  vm.lastTransaction.value = txn;
  try {
    sessionStorage.setItem(LAST_RECEIPT_TXN_STORAGE_KEY, JSON.stringify(txn));
  } catch (_) {}
  router.push('/receipt');
};
</script>
