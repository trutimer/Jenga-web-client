<template>
  <div class="flex-1 flex flex-col p-2.5 sm:p-4 lg:p-5 gap-2.5 sm:gap-3 overflow-y-auto lg:overflow-hidden font-sans border-t border-outline-variant select-none -mx-margin-page h-[calc(100vh-64px)] bg-surface-container-lowest">
    
    <!-- TOP SECTION: Search & Catalog browser -->
      
      <!-- Scan Barcode search component -->
      <div class="flex gap-2 sm:gap-3 shrink-0">
        <form @submit.prevent="handleQuerySearch" class="flex-1 relative">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <QrCode class="w-4 h-4 text-primary" />
          </div>
          <input 
            type="text"
            v-model="searchQuery"
            :placeholder="$t('checkout.scanPlaceholder')"
            class="block w-full pl-9 pr-3 py-2 sm:py-2.5 bg-surface rounded-lg sm:rounded-xl border border-outline-variant text-xs sm:text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all shadow-sm placeholder-on-surface-variant font-medium outline-none"
          />
        </form>
        <button 
          type="button"
          @click="handleManualSyncProducts"
          :disabled="vm.isFetchingProducts.value"
          :title="lastSyncedLabel"
          class="px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 border border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
        >
          <RefreshCw class="w-3.5 h-3.5 text-primary" :class="vm.isFetchingProducts.value ? 'animate-spin' : ''" />
          <span class="hidden md:inline">{{ vm.isFetchingProducts.value ? 'Syncing...' : 'Sync Products' }}</span>
        </button>
        <button 
          type="button"
          @click="showBrowse = !showBrowse"
          class="px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 border cursor-pointer shrink-0"
          :class="showBrowse 
            ? 'bg-primary text-on-primary border-primary' 
            : 'bg-surface-container text-on-surface hover:bg-surface-container-high border-outline-variant'"
        >
          <Grid class="w-3.5 h-3.5" />
          <span>{{ $t('checkout.browseGrid') }}</span>
        </button>
      </div>

      <!-- Conditional Catalog Quick-Grids -->
      <div v-if="showBrowse" class="bg-surface-container-low rounded-xl p-2.5 sm:p-3 border border-outline-variant/60 flex flex-col gap-2 shrink-0 h-32 sm:h-36 lg:h-40 overflow-y-auto">
        <div class="flex justify-between items-center pb-1.5 border-b border-outline-variant/30">
          <h4 class="text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant">{{ $t('checkout.tapTilesToAdd') }}</h4>
          <div class="flex items-center gap-2 sm:gap-3">
            <span class="text-[10px] font-mono text-on-surface-variant">{{ lastSyncedLabel }}</span>
            <span class="text-[10px] font-mono text-outline font-semibold">{{ $t('checkout.itemsFormatted', { count: filteredProducts.length }) }}</span>
          </div>
        </div>
        <div v-if="filteredProducts.length === 0" class="py-4 sm:py-6 flex items-center justify-center text-xs text-outline italic">
          {{ searchQuery ? $t('checkout.noProductMatched', { query: searchQuery }) : 'No products with available stock' }}
        </div>
        <div v-else class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
          <button
            v-for="p in filteredProducts"
            :key="p.id"
            type="button"
            @click="addProductToCart(p)"
            class="p-2 rounded-lg border border-outline-variant hover:border-primary bg-surface-container-lowest hover:shadow-sm text-left cursor-pointer transition-all flex flex-col justify-between h-12 sm:h-13 relative"
          >
            <div class="flex items-center justify-between gap-1 w-full">
              <p class="text-[11px] font-bold text-on-surface truncate leading-tight">{{ p.name }}</p>
              <span 
                v-if="p.hasPredefinedDiscount && p.discountValue" 
                class="px-1 py-0.2 rounded text-[8px] font-black font-mono bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 shrink-0"
                :title="`Preset Promo: -${p.discountType === 'FIXED' || p.discountType === 'FIXED_AMOUNT' ? formatCurrencyWithoutSymbol(p.discountValue, currency) : p.discountValue + '%'}`"
              >
                🏷️ -{{ p.discountType === 'FIXED' || p.discountType === 'FIXED_AMOUNT' ? formatCurrencyWithoutSymbol(p.discountValue, currency) : `${p.discountValue}%` }}
              </span>
            </div>
            <div class="flex justify-between items-center w-full mt-0.5">
              <span class="text-[9.5px] text-outline font-semibold">{{ $t('checkout.stockLabel', { count: p.stock }) }}</span>
              <div class="flex items-center gap-1">
                <span 
                  v-if="p.hasPredefinedDiscount && p.discountValue" 
                  class="text-[9px] font-mono text-outline line-through"
                >
                  {{ formatCurrencyWithoutSymbol(p.price, currency) }}
                </span>
                <span class="text-[10px] font-mono font-black text-primary">
                  {{ formatCurrency(p.hasPredefinedDiscount && p.discountValue ? (p.discountType === 'FIXED' || p.discountType === 'FIXED_AMOUNT' ? Math.max(0, p.price - p.discountValue) : Math.max(0, p.price * (1 - p.discountValue / 100))) : p.price, currency) }}
                </span>
              </div>
            </div>
          </button>
        </div>
      </div>

    <!-- BOTTOM SECTION: Cart & Checkout Actions -->
    <div class="flex-1 flex flex-col lg:flex-row gap-2.5 sm:gap-3 overflow-y-auto lg:overflow-hidden">
      
      <!-- Cart Listing Container -->
      <div class="w-full lg:w-2/3 min-h-[240px] lg:min-h-0 bg-surface rounded-xl border border-outline-variant flex flex-col overflow-hidden shadow-sm">
        <!-- Custom Grid Table Header -->
        <div class="grid grid-cols-12 gap-2 sm:gap-3 p-2.5 sm:p-3 bg-surface-container-low border-b border-outline-variant text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">
          <div class="col-span-5">{{ $t('checkout.productDetails') }}</div>
          <div class="col-span-3 text-center">{{ $t('checkout.quantity') }}</div>
          <div class="col-span-2 text-right">{{ $t('checkout.unitPrice') }}</div>
          <div class="col-span-2 text-right">{{ $t('checkout.lineTotal') }}</div>
        </div>

        <!-- Cart Table Body -->
        <div class="flex-1 overflow-y-auto bg-surface-container-lowest divide-y divide-surface-variant">
          <div v-if="cart.length === 0" class="h-full w-full flex flex-col justify-center items-center p-5 sm:p-6 text-center bg-surface-container-lowest/50 text-outline">
            <AlertCircle class="w-9 h-9 text-outline-variant mb-2.5 stroke-[1.5px]" />
            <h4 class="text-xs sm:text-sm font-bold text-on-surface mb-1">{{ $t('checkout.cartIsEmpty') }}</h4>
            <p class="text-[11px] sm:text-xs text-on-surface-variant max-w-sm">{{ $t('checkout.cartEmptyDesc') }}</p>
          </div>
          <div 
            v-else
            v-for="item in cart"
            :key="item.product.id"
            class="grid grid-cols-12 gap-2 sm:gap-3 p-2.5 sm:p-3 items-center hover:bg-surface-container/20 group transition-all"
          >
            <!-- Name detail column -->
            <div class="col-span-5 flex items-center gap-2">
              <button 
                @click="removeLineItem(item.product.id)"
                class="text-error opacity-80 group-hover:opacity-100 hover:bg-error-container hover:text-on-error-container p-1 rounded-lg transition-colors cursor-pointer shrink-0"
                :title="$t('checkout.removeProduct')"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
              <div class="min-w-0">
                <p class="text-xs sm:text-sm font-bold text-on-surface truncate leading-tight">{{ item.product.name }}</p>
                <span class="text-[9.5px] sm:text-[10px] font-mono font-semibold text-on-surface-variant">{{ $t('checkout.barcodePrefix', { barcode: item.product.barcode || $t('inventory.noBarcode') }) }}</span>
              </div>
            </div>

            <!-- Quantity adjust column -->
            <div class="col-span-3 flex justify-center items-center gap-1.5">
              <button 
                type="button"
                @click="updateQuantity(item.product.id, -1)"
                class="w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg bg-surface-container border border-outline-variant/40 flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant cursor-pointer transition-colors"
              >
                <Minus class="w-3 h-3 stroke-[3px]" />
              </button>
              <span class="font-mono text-xs sm:text-sm font-black w-6 sm:w-7 text-center">{{ item.quantity }}</span>
              <button 
                type="button"
                @click="updateQuantity(item.product.id, 1)"
                class="w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg bg-surface-container border border-outline-variant/40 flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant cursor-pointer transition-colors"
              >
                <Plus class="w-3 h-3 stroke-[3px]" />
              </button>
            </div>

            <!-- Pricing column -->
            <div class="col-span-2 flex flex-col items-end justify-center">
              <div class="flex items-center gap-1.5">
                <span 
                  v-if="getItemLineDiscountTotal(item) > 0" 
                  class="font-mono text-[11px] line-through text-on-surface-variant/60"
                >
                  {{ formatCurrency(getItemPrice(item), currency) }}
                </span>
                <span class="font-mono text-xs font-semibold text-on-surface">
                  {{ formatCurrency(getItemNetUnitPrice(item), currency) }}
                </span>
              </div>
              <div class="flex items-center gap-1 mt-1">
                <button 
                  v-if="Number(item.product.wholesalePrice) > 0"
                  type="button"
                  @click="togglePriceType(item)"
                  class="px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase transition-all border cursor-pointer select-none"
                  :class="item.isWholesale 
                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' 
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'"
                >
                  {{ item.isWholesale ? $t('checkout.wholesale') : $t('checkout.retail') }}
                </button>
                <!-- Predefined Discount Locked Badge -->
                <button
                  v-if="item.hasPredefinedDiscount"
                  type="button"
                  @click="handlePresetDiscountClick(item)"
                  class="px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase transition-all border cursor-pointer select-none flex items-center gap-1 bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20"
                  :title="`Preset discount locked (${item.predefinedDiscountLabel || item.discountPercent + '%'}). Manual line-item discounts are disabled for this product.`"
                >
                  <Lock class="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                  <span>{{ item.predefinedDiscountLabel || (item.discountPercent ? `-${item.discountPercent}%` : `-${formatCurrencyWithoutSymbol(item.discount, currency)}`) }}</span>
                </button>

                <!-- Manual Line Discount Button -->
                <button
                  v-else
                  type="button"
                  @click="openLineDiscountModal(item)"
                  class="px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase transition-all border cursor-pointer select-none flex items-center gap-0.5"
                  :class="getItemLineDiscountTotal(item) > 0
                    ? 'bg-primary/10 text-primary border-primary/30 hover:bg-primary/20'
                    : 'bg-surface-container text-on-surface-variant border-outline-variant/50 hover:bg-surface-container-high'"
                  :title="getItemLineDiscountTotal(item) > 0 ? `Discount: ${item.discountType === 'PERCENTAGE' ? item.discountPercent + '%' : formatCurrency(getItemLineDiscountTotal(item), currency)}` : 'Add discount'"
                >
                  <Percent class="w-2.5 h-2.5" />
                  <span>{{ getItemLineDiscountTotal(item) > 0 ? (item.discountType === 'PERCENTAGE' ? `-${Number(item.discountPercent || 0).toFixed(1).replace(/\.0$/, '')}%` : (!item.hasPredefinedDiscount && item.fixedDiscountScope === 'PER_UNIT' && item.quantity > 1 ? `-${formatCurrencyWithoutSymbol(item.discount, currency)}/${item.isWholesale ? 'pack' : 'pc'}` : `-${formatCurrencyWithoutSymbol(getItemLineDiscountTotal(item), currency)}`)) : '+ Disc' }}</span>
                </button>
              </div>
              <span
                v-if="getItemEffectiveCost(item) > 0 && getItemNetUnitPrice(item) < getItemEffectiveCost(item)"
                class="mt-0.5 text-[9px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-0.5"
                title="Priced below purchase cost! Requires Admin authorization."
              >
                ⚠️ Below cost
              </span>
            </div>

            <!-- Line Total column -->
            <div class="col-span-2 text-right font-mono text-xs sm:text-sm font-black text-primary">
              {{ formatCurrency(Math.max(0, getItemPrice(item) * item.quantity - getItemLineDiscountTotal(item)), currency) }}
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT PANEL: Summary and checkout actions -->
      <aside class="w-full lg:w-1/3 bg-surface-container-lowest flex flex-col shrink-0 font-sans border border-outline-variant rounded-xl overflow-hidden shadow-sm">
      <div class="flex-1 p-3 sm:p-4 flex flex-col gap-3 sm:gap-4 overflow-y-auto">
        
        <!-- Subtotal metadata details -->
        <div class="flex flex-col gap-1.5 pb-2.5 sm:pb-3 border-b border-outline-variant/60">
          <div class="flex justify-between items-center text-xs sm:text-sm font-semibold text-on-surface-variant">
            <span>{{ $t('checkout.subtotalItems', { count: cartItemsCount }) }}</span>
            <span class="font-mono text-on-surface font-bold">{{ formatCurrency(subtotal, currency) }}</span>
          </div>
          <div class="flex justify-between items-center text-xs sm:text-sm font-semibold text-tertiary">
            <div class="flex items-center gap-1.5">
              <span>{{ $t('checkout.discounts') }}</span>
              <button
                type="button"
                @click="openCartDiscountModal"
                class="px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer border flex items-center gap-1"
                :class="cartDiscountType !== 'NONE' && cartDiscountValue > 0
                  ? 'bg-tertiary/15 text-tertiary border-tertiary/30 hover:bg-tertiary/25'
                  : 'bg-surface-container text-on-surface-variant border-outline-variant/60 hover:text-on-surface hover:bg-surface-container-high'"
              >
                <Tag class="w-2.5 h-2.5" />
                <span>{{ cartDiscountType !== 'NONE' && cartDiscountValue > 0 ? (cartDiscountType === 'PERCENTAGE' ? `Cart: -${cartDiscountValue}%` : `Cart: -${formatCurrencyWithoutSymbol(cartDiscountValue, currency)}`) : '+ Cart Disc' }}</span>
              </button>
            </div>
            <span class="font-mono font-bold">-{{ formatCurrency(discount, currency) }}</span>
          </div>
          <div class="flex justify-between items-center text-xs sm:text-sm font-semibold text-on-surface-variant">
            <span>{{ vatMode === 'EXCLUSIVE' ? ($t('checkout.taxVatExclusive') || 'Tax (18% VAT Excl.)') : $t('checkout.taxVat') }}</span>
            <span class="font-mono text-on-surface font-bold">{{ formatCurrency(tax, currency) }}</span>
          </div>
          <div v-if="effectiveExtraExpense > 0" class="flex justify-between items-center text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-400">
            <span>{{ $t('checkout.extraExpenseLabel') || 'Extra Expense (Cashier Cash)' }}</span>
            <span class="font-mono font-bold">+{{ formatCurrency(effectiveExtraExpense, currency) }}</span>
          </div>
          <div class="flex justify-between items-end pt-1.5 mt-0.5 border-t border-outline-variant/40">
            <span class="text-sm sm:text-base font-black uppercase tracking-tight text-on-surface">{{ $t('checkout.totalInvoice') }}</span>
            <span class="text-base sm:text-lg font-black text-primary font-mono tracking-tight">
              {{ formatCurrency(total, currency) }}
            </span>
          </div>
          <div 
            v-if="hasBelowCostItems"
            class="mt-1.5 p-1.5 sm:p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-[11px] font-semibold flex items-center gap-1.5"
          >
            <AlertCircle class="w-3.5 h-3.5 shrink-0" />
            <span>Contains item(s) below cost. Requires Admin approval.</span>
          </div>
          <div 
            v-else-if="discretionaryDiscountPercent > maxCashierDiscountPercent && vm.userRole.value === 'CASHIER'"
            class="mt-1.5 p-1.5 sm:p-2 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[11px] font-semibold flex items-center gap-1.5"
          >
            <ShieldCheck class="w-3.5 h-3.5 shrink-0" />
            <span>Discount ({{ discretionaryDiscountPercent.toFixed(1) }}%) exceeds limit ({{ maxCashierDiscountPercent }}%). Requires Manager PIN.</span>
          </div>
        </div>

        <!-- Payment Methods switcher panel (compact dropdown for 5 payment types) -->
        <div class="flex flex-col gap-1.5">
          <h3 class="text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-widest">{{ $t('checkout.selectMethod') }}</h3>
          <div class="relative">
            <select
              :value="paymentMethod"
              @change="selectPaymentMethod(($event.target as HTMLSelectElement).value as any)"
              class="w-full appearance-none rounded-lg sm:rounded-xl pl-3.5 pr-9 py-2.5 bg-surface-container-lowest text-on-surface border-2 border-primary/40 hover:border-primary focus:border-primary focus:outline-none text-xs sm:text-sm font-bold cursor-pointer transition-all shadow-xs"
            >
              <option value="Cash">💵 {{ $t('checkout.cash') }}</option>
              <option value="M-Pesa">📱 {{ $t('checkout.mpesa') }}</option>
              <option value="Bank Transfer">🏦 {{ $t('checkout.bankTransfer') }}</option>
              <option value="Card">💳 {{ $t('checkout.card') }}</option>
              <option value="On Credit">🧾 {{ $t('checkout.onCredit') }}</option>
            </select>
            <ChevronDown class="w-4 h-4 text-primary pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>

          <div
            v-if="paymentMethod === 'Bank Transfer'"
            class="mt-1 p-2.5 rounded-xl bg-surface-container border border-primary/25 flex items-center justify-between gap-2 text-[11px]"
          >
            <span class="font-semibold text-on-surface">Direct Bank Deposit / Transfer</span>
            <span class="font-mono font-bold text-primary">{{ formatCurrency(total, currency) }}</span>
          </div>

          <!-- Extra Expense (Non-Cash Only, Paid from Cashier Cash) -->
          <div v-if="paymentMethod !== 'Cash'" class="mt-1.5 p-3 rounded-xl bg-surface-container border border-outline-variant/60 flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                {{ $t('checkout.extraExpenseTitle') || 'Extra Expense (From Cashier Cash)' }}
              </span>
              <span class="text-[10px] text-on-surface-variant/80">
                {{ paymentMethod === 'On Credit' ? 'Added to Invoice' : 'Customer Reimburses' }}
              </span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div class="relative">
                <MoneyInput
                  v-model="extraExpenseInput"
                  placeholder="0"
                  class="w-full bg-surface px-2.5 py-1.5 rounded-lg border border-outline-variant text-xs font-mono font-bold text-on-surface focus:border-primary focus:outline-none text-right"
                />
              </div>
              <select
                v-model="extraExpenseAccountId"
                class="w-full bg-surface px-2 py-1.5 rounded-lg border border-outline-variant text-[11px] font-semibold text-on-surface focus:border-primary focus:outline-none cursor-pointer"
              >
                <option value="">{{ $t('cashMovements.defaultOperatingExpense') || 'Default Operating Expense (5040)' }}</option>
                <option v-for="acc in expenseAccounts" :key="acc.id" :value="acc.id">
                  {{ acc.code }} - {{ acc.name }}
                </option>
              </select>
            </div>
            <div v-if="extraExpenseAmount > 0" class="flex flex-col gap-1">
              <textarea
                v-model="extraExpenseNote"
                rows="2"
                :placeholder="$t('checkout.extraExpenseNotePlaceholder') || 'Required: Explain what this expense is for (e.g., delivery, packing boxes)...'"
                class="w-full bg-surface px-2.5 py-1.5 rounded-lg border text-xs text-on-surface focus:outline-none resize-none"
                :class="!extraExpenseNote.trim() ? 'border-error focus:border-error' : 'border-outline-variant focus:border-primary'"
              ></textarea>
              <span v-if="!extraExpenseNote.trim()" class="text-[10px] font-semibold text-error">
                {{ $t('checkout.extraExpenseNoteRequired') || 'A note explaining the extra expense is required.' }}
              </span>
            </div>
          </div>

          <!-- Customer Banner for On Credit -->
          <div v-if="paymentMethod === 'On Credit'" class="mt-2 p-3 rounded-xl bg-surface-container border border-primary/30 flex flex-col gap-2">
            <div v-if="selectedCustomer" class="flex justify-between items-start">
              <div>
                <div class="flex items-center gap-2">
                  <UserCheck class="w-4 h-4 text-primary shrink-0" />
                  <span class="text-xs font-bold text-on-surface">{{ selectedCustomer.displayName || selectedCustomer.companyName || `${selectedCustomer.firstName || ''} ${selectedCustomer.lastName || ''}`.trim() }}</span>
                  <span class="text-[10px] font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold">{{ selectedCustomer.code || 'CUST' }}</span>
                </div>
                <div class="text-[11px] text-on-surface-variant font-mono mt-1 space-y-0.5">
                  <div>{{ $t('checkout.creditLimit') }}: <span class="font-bold text-on-surface">{{ formatCurrency(selectedCustomer.creditLimit || 0, currency) }}</span></div>
                  <div>{{ $t('checkout.outstanding') }}: <span class="font-bold text-amber-600">{{ formatCurrency(selectedCustomer.outstandingBalance || 0, currency) }}</span></div>
                  <div>{{ $t('checkout.availableCredit') }}: <span class="font-bold" :class="((selectedCustomer.creditLimit || 0) - (selectedCustomer.outstandingBalance || 0)) >= total ? 'text-success' : 'text-error'">{{ formatCurrency((selectedCustomer.creditLimit || 0) - (selectedCustomer.outstandingBalance || 0), currency) }}</span></div>
                </div>
              </div>
              <button 
                type="button" 
                @click="openCustomerPicker" 
                class="px-2.5 py-1 text-[11px] font-bold text-primary bg-surface hover:bg-surface-container-high rounded-lg border border-primary/30 transition-all cursor-pointer"
              >
                {{ $t('checkout.changeCustomer') }}
              </button>
            </div>
            <div v-else class="flex justify-between items-center py-1">
              <span class="text-xs font-semibold text-error flex items-center gap-1.5">
                <AlertCircle class="w-4 h-4" /> {{ $t('checkout.noCustomerSelected') }}
              </span>
              <button 
                type="button" 
                @click="openCustomerPicker" 
                class="px-3 py-1.5 text-xs font-bold text-on-primary bg-primary hover:bg-primary/95 rounded-lg transition-all cursor-pointer shadow-xs"
              >
                {{ $t('checkout.selectCustomer') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Cash Simulator panel -->
        <div class="bg-surface-container-lowest rounded-xl p-2.5 sm:p-3.5 border border-outline-variant/60 flex flex-col gap-2.5 sm:gap-3 mt-auto">
          <div>
            <label class="block text-[10px] font-mono font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">
              {{ paymentMethod === 'Cash' ? $t('checkout.amountCashReceived') : $t('checkout.integratedGatewayTotal') }}
            </label>
            
            <div class="relative">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-sm sm:text-base font-bold text-on-surface-variant">
                {{ currency === 'TZS' ? 'TZS' : currency === 'USD' ? '$' : '€' }}
              </span>
              <MoneyInput 
                :disabled="paymentMethod !== 'Cash'"
                v-model="customCashInput"
                :placeholder="formatCurrencyWithoutSymbol(total, currency)"
                class="w-full bg-surface pl-11 pr-3 py-2 sm:py-2.5 rounded-lg border-2 border-primary text-sm sm:text-base font-black text-on-surface focus:outline-none focus:ring-0 text-right font-mono"
              />
            </div>
          </div>

          <!-- Change Due summary -->
          <div class="mt-0.5 p-2.5 sm:p-3 bg-primary-container/15 rounded-lg flex justify-between items-center border border-primary-container/20">
            <span class="text-xs sm:text-sm font-semibold text-primary">{{ $t('checkout.changeDue') }}</span>
            <span class="text-base sm:text-lg font-black text-primary font-mono select-all">
              {{ formatCurrency(changeDue, currency) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Action controls footer -->
      <div class="p-2.5 sm:p-3.5 bg-surface border-t border-outline-variant shrink-0">
        <div class="flex items-center gap-2 sm:gap-2.5">
          <!-- Hold Button -->
          <button 
            type="button" 
            @click="handleHold"
            data-telemetry="POS_HOLD_CART"
            data-telemetry-name="Hold Cart"
            :disabled="cart.length === 0"
            class="h-9 sm:h-10 lg:h-11 px-3 bg-surface-container text-on-surface font-bold text-xs rounded-lg sm:rounded-xl hover:bg-surface-variant transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0 border border-outline-variant/60"
          >
            <Pause class="w-3.5 h-3.5 stroke-[2.5px]" />
            <span>{{ $t('checkout.hold') }}</span>
          </button>

          <!-- Complete Sale & Print Button -->
          <button 
            type="button" 
            @click="handleCompleteSale"
            data-telemetry="POS_COMPLETE_SALE"
            data-telemetry-name="Complete Sale & Print"
            :disabled="cart.length === 0 || (vm.userRole.value === 'CASHIER' && (!vm.currentShift.value || vm.currentShift.value.status !== 'OPEN'))"
            class="flex-1 h-9 sm:h-10 lg:h-11 bg-primary text-on-primary rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold hover:bg-primary/95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-md shadow-primary/15 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle class="w-4 h-4 stroke-[2.5px]" />
            <span>{{ $t('checkout.completeSalePrint') }}</span>
          </button>
        </div>
      </div>
      </aside>
    </div>
  </div>

  <!-- Stock Warning Modal -->
  <Modal 
    :isOpen="showStockModal" 
    :title="stockModalTitle" 
    :onClose="() => showStockModal = false"
    maxWidth="max-w-md"
  >
    <div class="flex flex-col items-center text-center p-2 space-y-4">
      <div class="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 animate-pulse">
        <AlertCircle class="w-8 h-8 stroke-[2px]" />
      </div>
      
      <div class="space-y-2">
        <h4 class="text-md font-bold text-on-surface">{{ $t('checkout.verificationAlert') }}</h4>
        <p class="text-xs text-on-surface-variant leading-relaxed">
          {{ stockModalMessage }}
        </p>
      </div>
    </div>
    
    <template #footer>
      <button 
        @click="showStockModal = false" 
        class="w-full py-3 bg-primary text-on-primary hover:bg-opacity-95 rounded-xl transition-all font-bold text-xs cursor-pointer border-0 shadow-md shadow-primary/15 text-white"
      >
        {{ $t('checkout.acknowledge') }}
      </button>
    </template>
  </Modal>

  <!-- Open Shift Modal for Cashiers -->
  <Modal 
    :isOpen="vm.userRole.value === 'CASHIER' && (!vm.currentShift.value || vm.currentShift.value.status !== 'OPEN')" 
    :title="$t('checkout.openShiftTitle')" 
    :onClose="() => {}"
    maxWidth="max-w-sm"
  >
    <div class="flex flex-col space-y-4">
      <div
        v-if="vm.pendingCashierApprovals.value.length > 0"
        class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 space-y-2"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-black uppercase tracking-wider">
            {{ $t('cashierApprovals.pendingBannerTitle') || 'Pending Confirmation Required' }} ({{ vm.pendingCashierApprovals.value.length }})
          </span>
        </div>
        <p class="text-[11px] leading-relaxed">
          {{ $t('cashierApprovals.pendingBannerDesc') || 'You have pending sale reversal or cash confirmation requests from management (including closed-shift reversals). You can review and approve them now.' }}
        </p>
        <button
          type="button"
          @click="vm.showCashierApprovalsModal.value = true"
          class="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors cursor-pointer border-0 shadow-xs"
        >
          {{ $t('cashierApprovals.reviewBtn') || 'Review Pending Requests' }}
        </button>
      </div>

      <div class="space-y-2 text-center pb-2">
        <h4 class="text-md font-bold text-on-surface">{{ $t('checkout.startRegisterSession') }}</h4>
        <p class="text-xs text-on-surface-variant leading-relaxed">
          {{ $t('checkout.openShiftPrompt') }}
        </p>
      </div>
      <div class="space-y-2">
        <label class="text-[11px] font-mono font-bold text-on-surface-variant uppercase tracking-wider">{{ $t('checkout.openingCashFloat', { currency }) }}</label>
        <MoneyInput 
          v-model="openingCashInput"
          :placeholder="$t('checkout.openingCashPlaceholder')"
          class="w-full bg-surface-container border border-outline-variant rounded-lg p-3.5 text-lg text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-mono text-center font-black shadow-inner"
        />
      </div>
    </div>
    
    <template #footer>
      <div class="flex flex-col gap-2.5 w-full">
        <button 
          @click="handleOpenShift" 
          :disabled="isOpeningShift || openingCashInput === '' || openingCashInput === null || isNaN(Number(openingCashInput)) || Number(openingCashInput) < 0"
          class="w-full py-3.5 bg-primary text-on-primary hover:bg-opacity-95 active:scale-95 rounded-xl transition-all font-bold text-sm cursor-pointer border-0 shadow-lg shadow-primary/20 text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {{ isOpeningShift ? $t('common.loading') : $t('checkout.openingShiftBtn') }}
        </button>

        <button 
          type="button"
          @click="handleShiftLogout" 
          :disabled="isOpeningShift"
          class="w-full py-2.5 flex items-center justify-center gap-2 text-error hover:bg-error/10 active:scale-95 rounded-xl transition-all font-semibold text-xs cursor-pointer border border-error/20 hover:border-error/40 disabled:opacity-50"
        >
          <LogOut class="w-4 h-4 stroke-[2px]" />
          <span>{{ $t('auth.logoutCashier') }}</span>
        </button>
      </div>
    </template>
  </Modal>

  <!-- Customer Selection Modal for Credit Sales -->
  <Modal 
    :isOpen="showCustomerPickerModal" 
    :title="$t('checkout.selectCustomerModalTitle')" 
    :onClose="() => showCustomerPickerModal = false"
    maxWidth="max-w-xl"
  >
    <div class="flex flex-col gap-4">
      <div class="relative">
        <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/50 w-4 h-4" />
        <input 
          type="text" 
          v-model="customerSearchQuery"
          :placeholder="$t('checkout.searchCustomerPlaceholder')"
          class="w-full pl-10 pr-4 py-2.5 bg-surface rounded-xl border border-outline-variant text-xs font-medium focus:border-primary focus:outline-none text-on-surface"
        />
      </div>

      <div class="flex justify-between items-center text-xs text-on-surface-variant px-1 font-mono">
        <span>{{ $t('checkout.requiredAmount') }}: <strong class="text-primary font-bold">{{ formatCurrency(total, currency) }}</strong></span>
        <span>{{ $t('checkout.availableCustomers', { count: filteredCustomers.length }) }}</span>
      </div>

      <div class="max-h-80 overflow-y-auto space-y-2 pr-1">
        <div v-if="isLoadingCustomers" class="p-8 text-center text-xs text-on-surface-variant">
          {{ $t('checkout.loadingCustomers') }}
        </div>
        <div v-else-if="filteredCustomers.length === 0" class="p-8 text-center text-xs text-on-surface-variant">
          {{ $t('checkout.noCustomersFound', { query: customerSearchQuery }) }}
        </div>
        <div 
          v-else
          v-for="c in filteredCustomers" 
          :key="c.id"
          class="p-3.5 rounded-xl border transition-all flex justify-between items-center gap-3"
          :class="((c.creditLimit || 0) - (c.outstandingBalance || 0)) >= total
            ? 'border-outline-variant hover:border-primary/60 bg-surface'
            : 'border-error/30 bg-error/5 opacity-80'"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold text-on-surface truncate">
                {{ c.displayName || c.companyName || `${c.firstName || ''} ${c.lastName || ''}`.trim() }}
              </span>
              <span class="text-[10px] font-mono bg-surface-container-high px-1.5 py-0.5 rounded font-bold text-on-surface-variant">
                {{ c.code || 'CUST' }}
              </span>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full" :class="c.customerType === 'COMPANY' ? 'bg-secondary/10 text-secondary' : 'bg-primary/10 text-primary'">
                {{ c.customerType }}
              </span>
            </div>
            <div class="text-[11px] text-on-surface-variant font-mono mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
              <span>{{ $t('common.phone') }}: {{ c.phone || 'N/A' }}</span>
              <span>{{ $t('checkout.creditLimit') }}: {{ formatCurrency(c.creditLimit || 0, currency) }}</span>
              <span>{{ $t('checkout.availableCredit') }}: <strong :class="((c.creditLimit || 0) - (c.outstandingBalance || 0)) >= total ? 'text-success' : 'text-error'">{{ formatCurrency((c.creditLimit || 0) - (c.outstandingBalance || 0), currency) }}</strong></span>
            </div>
          </div>

          <button 
            type="button"
            @click="selectCustomerForCredit(c)"
            class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all shrink-0"
            :class="((c.creditLimit || 0) - (c.outstandingBalance || 0)) >= total
              ? 'bg-primary text-on-primary hover:bg-primary/95 shadow-xs'
              : 'bg-error/20 text-error hover:bg-error/30'"
          >
            {{ ((c.creditLimit || 0) - (c.outstandingBalance || 0)) >= total ? $t('checkout.selectCustomerBtn') : $t('checkout.exceeded') }}
          </button>
        </div>
      </div>
    </div>
  </Modal>

  <!-- MODAL: LINE ITEM DISCOUNT -->
  <Modal
    :isOpen="showLineDiscountModal"
    :title="selectedCartItemForDiscount ? `Discount: ${selectedCartItemForDiscount.product.name}` : 'Line Discount'"
    :onClose="() => showLineDiscountModal = false"
    maxWidth="max-w-md"
  >
    <div v-if="selectedCartItemForDiscount" class="space-y-4">
      <!-- Item Base Price Banner -->
      <div class="p-3 rounded-xl bg-surface-container space-y-1 text-xs">
        <div class="flex justify-between items-center">
          <span class="text-on-surface-variant font-medium">Standard Selling Price:</span>
          <span class="font-mono font-bold text-on-surface text-sm">{{ formatCurrency(getItemPrice(selectedCartItemForDiscount), currency) }}</span>
        </div>
        <div v-if="selectedCartItemForDiscount.quantity > 1" class="flex justify-between items-center text-[11px] text-on-surface-variant">
          <span>Gross Line Subtotal ({{ selectedCartItemForDiscount.quantity }} qty):</span>
          <span class="font-mono font-semibold text-on-surface">{{ formatCurrency(getItemPrice(selectedCartItemForDiscount) * selectedCartItemForDiscount.quantity, currency) }}</span>
        </div>
      </div>

      <!-- Mode Toggle: % vs Fixed -->
      <div class="grid grid-cols-2 gap-2 p-1 bg-surface-container rounded-xl">
        <button
          type="button"
          @click="tempLineDiscountType = 'PERCENTAGE'"
          class="py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          :class="tempLineDiscountType === 'PERCENTAGE' ? 'bg-surface shadow text-primary font-black' : 'text-on-surface-variant hover:text-on-surface'"
        >
          <Percent class="w-3.5 h-3.5" />
          <span>Percentage (%)</span>
        </button>
        <button
          type="button"
          @click="tempLineDiscountType = 'FIXED_AMOUNT'"
          class="py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          :class="tempLineDiscountType === 'FIXED_AMOUNT' ? 'bg-surface shadow text-primary font-black' : 'text-on-surface-variant hover:text-on-surface'"
        >
          <Tag class="w-3.5 h-3.5" />
          <span>Fixed ({{ currency }})</span>
        </button>
      </div>

      <!-- Fixed Scope Selector (All qty vs Per unit) when qty > 1 -->
      <div
        v-if="tempLineDiscountType === 'FIXED_AMOUNT' && selectedCartItemForDiscount.quantity > 1"
        class="grid grid-cols-2 gap-2"
      >
        <button
          type="button"
          @click="tempFixedDiscountScope = 'LINE_TOTAL'"
          class="py-2 px-2.5 text-xs rounded-xl border transition-all cursor-pointer text-center"
          :class="tempFixedDiscountScope === 'LINE_TOTAL'
            ? 'bg-primary/10 border-primary text-primary font-bold'
            : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:text-on-surface font-medium'"
        >
          All qty ({{ selectedCartItemForDiscount.quantity }})
        </button>
        <button
          type="button"
          @click="tempFixedDiscountScope = 'PER_UNIT'"
          class="py-2 px-2.5 text-xs rounded-xl border transition-all cursor-pointer text-center"
          :class="tempFixedDiscountScope === 'PER_UNIT'
            ? 'bg-primary/10 border-primary text-primary font-bold'
            : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:text-on-surface font-medium'"
        >
          Per {{ selectedCartItemForDiscount.isWholesale ? 'pack' : 'pc' }}
        </button>
      </div>

      <!-- Value Input -->
      <div>
        <label class="block text-xs font-bold text-on-surface mb-1">
          {{
            tempLineDiscountType === 'PERCENTAGE'
              ? 'Discount Percentage (%)'
              : (selectedCartItemForDiscount.quantity > 1 && tempFixedDiscountScope === 'PER_UNIT'
                  ? `Discount Per ${selectedCartItemForDiscount.isWholesale ? 'Pack' : 'Pc'} (${currency})`
                  : (selectedCartItemForDiscount.quantity > 1
                      ? `Total Discount for Line (${selectedCartItemForDiscount.quantity} qty, ${currency})`
                      : `Discount Amount (${currency})`))
          }}
        </label>
        <div class="relative">
          <MoneyInput
            v-model.number="tempLineDiscountValue"
            :enabled="tempLineDiscountType !== 'PERCENTAGE'"
            :min="0"
            :max="tempLineDiscountType === 'PERCENTAGE' ? 100 : (selectedCartItemForDiscount.quantity > 1 && tempFixedDiscountScope === 'PER_UNIT' ? getItemPrice(selectedCartItemForDiscount) : getItemPrice(selectedCartItemForDiscount) * Math.max(1, selectedCartItemForDiscount.quantity))"
            step="any"
            :placeholder="tempLineDiscountType === 'PERCENTAGE' ? 'e.g. 10' : (selectedCartItemForDiscount.quantity > 1 && tempFixedDiscountScope === 'PER_UNIT' ? 'e.g. 500' : (selectedCartItemForDiscount.quantity > 1 ? 'e.g. 10000' : '0'))"
            class="w-full px-3.5 py-2.5 text-sm font-mono font-bold rounded-xl border border-outline-variant bg-surface-container-lowest focus:border-primary focus:outline-none"
          />
          <span class="absolute right-3.5 top-2.5 text-xs font-bold text-on-surface-variant">
            {{ tempLineDiscountType === 'PERCENTAGE' ? '%' : currency }}
          </span>
        </div>
      </div>

      <!-- Quick Percentage Shortcuts -->
      <div v-if="tempLineDiscountType === 'PERCENTAGE'" class="flex items-center gap-2">
        <span class="text-[11px] text-on-surface-variant font-medium">Quick:</span>
        <button
          v-for="p in [5, 10, 15, 20]"
          :key="p"
          type="button"
          @click="tempLineDiscountValue = p"
          class="px-2.5 py-1 text-xs font-bold font-mono rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-colors cursor-pointer"
        >
          {{ p }}%
        </button>
      </div>

      <!-- Calculated Live Preview -->
      <div class="p-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest space-y-1.5 text-xs font-mono">
        <div class="flex justify-between text-on-surface-variant">
          <span>{{ selectedCartItemForDiscount.quantity > 1 ? 'Total Line Discount:' : 'Unit Discount:' }}</span>
          <span class="text-error font-bold">-{{ formatCurrency(previewLineDiscountTotal, currency) }}</span>
        </div>
        <div v-if="selectedCartItemForDiscount.quantity > 1" class="flex justify-between text-on-surface-variant">
          <span>{{ tempLineDiscountType === 'FIXED_AMOUNT' && tempFixedDiscountScope === 'PER_UNIT' ? 'Per Unit Discount:' : 'Spread Per Unit:' }}</span>
          <span class="text-error font-semibold">-{{ formatCurrency(previewLineDiscountAmount, currency) }}</span>
        </div>
        <div class="flex justify-between text-on-surface font-semibold">
          <span>Net Unit Price:</span>
          <span>{{ formatCurrency(previewLineNetPrice, currency) }}</span>
        </div>
        <div class="flex justify-between pt-1 border-t border-outline-variant/40 text-primary font-black text-sm">
          <span>Line Total ({{ selectedCartItemForDiscount.quantity }} qty):</span>
          <span>{{ formatCurrency(Math.max(0, getItemPrice(selectedCartItemForDiscount) * selectedCartItemForDiscount.quantity - previewLineDiscountTotal), currency) }}</span>
        </div>
      </div>

      <!-- Below-Cost Warning -->
      <div
        v-if="getItemEffectiveCost(selectedCartItemForDiscount) > 0 && previewLineNetPrice < getItemEffectiveCost(selectedCartItemForDiscount)"
        class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-xs space-y-1"
      >
        <div class="flex items-center gap-1.5 font-bold">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>Below Purchase Cost Notice</span>
        </div>
        <p class="text-[11px] leading-relaxed">
          Product cost is {{ formatCurrency(getItemEffectiveCost(selectedCartItemForDiscount), currency) }}. Selling below cost requires explicit ADMIN authorization.
        </p>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-between items-center w-full">
        <button
          v-if="selectedCartItemForDiscount && selectedCartItemForDiscount.discount > 0"
          type="button"
          @click="clearLineDiscount"
          class="px-3 py-2 text-xs font-bold text-error hover:bg-error-container rounded-xl transition-colors cursor-pointer"
        >
          Remove Discount
        </button>
        <div v-else></div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="showLineDiscountModal = false"
            class="px-3.5 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="applyLineDiscount"
            class="px-4 py-2 text-xs font-bold bg-primary text-on-primary hover:bg-primary-hover rounded-xl transition-colors cursor-pointer"
          >
            Apply Discount
          </button>
        </div>
      </div>
    </template>
  </Modal>

  <!-- MODAL: CART-LEVEL DISCOUNT -->
  <Modal
    :isOpen="showCartDiscountModal"
    title="Apply Cart-Level Discount"
    :onClose="() => showCartDiscountModal = false"
    maxWidth="max-w-md"
  >
    <div class="space-y-4">
      <!-- Mode Toggle: % vs Fixed -->
      <div class="grid grid-cols-2 gap-2 p-1 bg-surface-container rounded-xl">
        <button
          type="button"
          @click="tempCartDiscountType = 'PERCENTAGE'"
          class="py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          :class="tempCartDiscountType === 'PERCENTAGE' ? 'bg-surface shadow text-primary font-black' : 'text-on-surface-variant hover:text-on-surface'"
        >
          <Percent class="w-3.5 h-3.5" />
          <span>Percentage (%)</span>
        </button>
        <button
          type="button"
          @click="tempCartDiscountType = 'FIXED_AMOUNT'"
          class="py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          :class="tempCartDiscountType === 'FIXED_AMOUNT' ? 'bg-surface shadow text-primary font-black' : 'text-on-surface-variant hover:text-on-surface'"
        >
          <Tag class="w-3.5 h-3.5" />
          <span>Fixed ({{ currency }})</span>
        </button>
      </div>

      <!-- Value Input -->
      <div>
        <label class="block text-xs font-bold text-on-surface mb-1">
          {{ tempCartDiscountType === 'PERCENTAGE' ? 'Cart Discount (%)' : `Cart Discount Amount (${currency})` }}
        </label>
        <div class="relative">
          <MoneyInput
            v-model.number="tempCartDiscountValue"
            :enabled="tempCartDiscountType !== 'PERCENTAGE'"
            :min="0"
            :max="tempCartDiscountType === 'PERCENTAGE' ? 100 : subtotalAfterLineDiscounts"
            step="any"
            placeholder="0"
            class="w-full px-3.5 py-2.5 text-sm font-mono font-bold rounded-xl border border-outline-variant bg-surface-container-lowest focus:border-primary focus:outline-none"
          />
          <span class="absolute right-3.5 top-2.5 text-xs font-bold text-on-surface-variant">
            {{ tempCartDiscountType === 'PERCENTAGE' ? '%' : currency }}
          </span>
        </div>
      </div>

      <!-- Quick Percentage Shortcuts -->
      <div v-if="tempCartDiscountType === 'PERCENTAGE'" class="flex items-center gap-2">
        <span class="text-[11px] text-on-surface-variant font-medium">Quick:</span>
        <button
          v-for="p in [2, 5, 10, 15]"
          :key="p"
          type="button"
          @click="tempCartDiscountValue = p"
          class="px-2.5 py-1 text-xs font-bold font-mono rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-colors cursor-pointer"
        >
          {{ p }}%
        </button>
      </div>

      <!-- Reason Input -->
      <div>
        <label class="block text-xs font-bold text-on-surface mb-1">
          Discount Reason
        </label>
        <input
          type="text"
          v-model="tempCartDiscountReason"
          placeholder="e.g. Loyalty customer, clearance, manager agreed"
          class="w-full px-3.5 py-2 text-xs rounded-xl border border-outline-variant bg-surface-container-lowest focus:border-primary focus:outline-none"
        />
      </div>

      <!-- Summary Preview -->
      <div class="p-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest space-y-1.5 text-xs font-mono">
        <div class="flex justify-between text-on-surface-variant">
          <span>Subtotal (After Line Discounts):</span>
          <span>{{ formatCurrency(subtotalAfterLineDiscounts, currency) }}</span>
        </div>
        <div class="flex justify-between text-error font-bold">
          <span>Cart Discount:</span>
          <span>-{{ formatCurrency(previewCartDiscountAmount, currency) }}</span>
        </div>
        <div class="flex justify-between pt-1 border-t border-outline-variant/40 text-primary font-black text-sm">
          <span>New Net Total:</span>
          <span>{{ formatCurrency(previewCartNetTotal, currency) }}</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-between items-center w-full">
        <button
          v-if="cartDiscountValue > 0"
          type="button"
          @click="clearCartDiscount"
          class="px-3 py-2 text-xs font-bold text-error hover:bg-error-container rounded-xl transition-colors cursor-pointer"
        >
          Remove Discount
        </button>
        <div v-else></div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="showCartDiscountModal = false"
            class="px-3.5 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="applyCartDiscount"
            class="px-4 py-2 text-xs font-bold bg-primary text-on-primary hover:bg-primary-hover rounded-xl transition-colors cursor-pointer"
          >
            Apply Cart Discount
          </button>
        </div>
      </div>
    </template>
  </Modal>

  <!-- MODAL: SUPERVISOR PIN AUTHORIZATION & MAKER-CHECKER -->
  <Modal
    :isOpen="showSupervisorModal"
    title="Supervisor Authorization Required"
    :onClose="closeSupervisorModal"
    maxWidth="max-w-sm"
  >
    <div class="space-y-4">
      <!-- Notice Header -->
      <div 
        class="p-3 rounded-xl border flex items-start gap-3"
        :class="hasBelowCostItems ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300' : 'bg-primary/10 border-primary/25 text-on-surface'"
      >
        <AlertCircle v-if="hasBelowCostItems" class="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <ShieldCheck v-else class="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div class="text-xs space-y-0.5">
          <p class="font-bold">
            {{ hasBelowCostItems ? 'Below Purchase Cost Alert' : 'Cashier Discount Threshold Exceeded' }}
          </p>
          <p class="text-[11px] leading-relaxed text-on-surface-variant">
            {{ hasBelowCostItems 
              ? 'One or more items are discounted below purchase cost. Requires explicit ADMIN authorization.' 
              : `Total discount (${discretionaryDiscountPercent.toFixed(1)}%) exceeds cashier limit (${maxCashierDiscountPercent}%). Supervisor 4-digit PIN required.` 
            }}
          </p>
        </div>
      </div>

      <!-- Supervisor Selector -->
      <div>
        <label class="block text-xs font-bold text-on-surface mb-1">
          Authorizing Supervisor
        </label>
        <select
          v-model="selectedSupervisorId"
          class="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary focus:outline-none cursor-pointer"
        >
          <option value="" disabled>-- Select Authorizing Supervisor --</option>
          <option
            v-for="sup in eligibleSupervisors"
            :key="sup.id"
            :value="sup.id"
          >
            {{ sup.fullName }} ({{ sup.role === 'ADMIN' ? 'Owner' : sup.role }}{{ sup.hasSupervisorPin === false ? ' - PIN not set' : '' }})
          </option>
        </select>
        <p v-if="eligibleSupervisors.length === 0" class="text-[10px] text-error mt-1 font-medium">
          No eligible supervisor found. You can park the sale for remote approval below.
        </p>
        <p v-else-if="selectedSupervisor && selectedSupervisor.hasSupervisorPin === false" class="text-[10px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
          Note: Selected supervisor has not configured their 4-digit PIN in Settings yet.
        </p>
      </div>

      <!-- 4-Digit Masked PIN Display -->
      <div class="flex flex-col items-center gap-2 py-1">
        <span class="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Supervisor PIN</span>
        <div class="flex items-center gap-3">
          <div
            v-for="i in 4"
            :key="i"
            class="w-10 h-10 rounded-xl border-2 flex items-center justify-center transition-all"
            :class="enteredPin.length >= i 
              ? 'border-primary bg-primary/10 shadow-sm scale-105' 
              : 'border-outline-variant/60 bg-surface-container-lowest'"
          >
            <div 
              v-if="enteredPin.length >= i"
              class="w-3.5 h-3.5 rounded-full bg-primary"
            ></div>
            <span v-else class="text-outline/40 text-lg">·</span>
          </div>
        </div>
      </div>

      <!-- Touchscreen Numpad (3 x 4 Grid) -->
      <div class="grid grid-cols-3 gap-2 px-2 max-w-[260px] mx-auto select-none">
        <button
          v-for="digit in ['1', '2', '3', '4', '5', '6', '7', '8', '9']"
          :key="digit"
          type="button"
          @click="appendPinDigit(digit)"
          class="h-11 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-lg font-bold text-on-surface active:scale-95 transition-all flex items-center justify-center cursor-pointer shadow-xs"
        >
          {{ digit }}
        </button>
        <button
          type="button"
          @click="clearPin"
          class="h-11 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-xs font-bold text-on-surface-variant uppercase active:scale-95 transition-all flex items-center justify-center cursor-pointer shadow-xs"
        >
          C
        </button>
        <button
          type="button"
          @click="appendPinDigit('0')"
          class="h-11 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-lg font-bold text-on-surface active:scale-95 transition-all flex items-center justify-center cursor-pointer shadow-xs"
        >
          0
        </button>
        <button
          type="button"
          @click="backspacePin"
          class="h-11 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-sm font-bold text-on-surface-variant active:scale-95 transition-all flex items-center justify-center cursor-pointer shadow-xs"
        >
          ⌫
        </button>
      </div>

      <!-- Remote Maker-Checker Option -->
      <div class="pt-2 border-t border-outline-variant/50">
        <button
          type="button"
          :disabled="isSubmittingSale"
          @click="handleParkForRemoteApproval"
          class="w-full py-2.5 px-3 rounded-xl border border-dashed border-outline-variant hover:border-primary bg-surface-container-lowest hover:bg-surface-container text-xs font-bold text-on-surface transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Pause class="w-4 h-4 text-tertiary" />
          <span>Supervisor Away? Park for Remote Approval</span>
        </button>
        <p class="text-[10px] text-on-surface-variant text-center mt-1">
          Sale will be queued for approval. Stock is held immediately.
        </p>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2 w-full">
        <button
          type="button"
          @click="closeSupervisorModal"
          class="px-3.5 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-xl transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          :disabled="enteredPin.length !== 4 || !selectedSupervisorId || isSubmittingSale || selectedSupervisor?.hasSupervisorPin === false"
          @click="handleAuthorizeAndComplete"
          class="px-4 py-2 text-xs font-bold bg-primary text-on-primary hover:bg-primary-hover rounded-xl transition-all cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
        >
          <CheckCircle class="w-4 h-4" />
          <span>{{ isSubmittingSale ? 'Verifying...' : 'Authorize Sale' }}</span>
        </button>
      </div>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useAppViewModel } from '../viewmodels/useAppViewModel';
import { useUserViewModel } from '../viewmodels/useUserViewModel';
import { makerCheckerService } from '../services/makerCheckerService';
import { showToast } from '../services/toastService';
import { customerService } from '../services/customerService';
import { financeService } from '../services/financeService';
import { useBarcodeScanner, playPOSSound } from '../composables/useBarcodeScanner';
import type { Product, CartItem, Transaction, Customer, AppUser, ChartOfAccount } from '../models/types';
import { formatCurrency, formatCurrencyWithoutSymbol } from '../models/mockData';
import Modal from '../components/common/Modal.vue';
import MoneyInput from '../components/common/MoneyInput.vue';
import { t } from '../i18n';
import { 
  Trash2, 
  Minus, 
  Plus, 
  QrCode, 
  CheckCircle, 
  Pause, 
  AlertCircle,
  Grid,
  UserCheck,
  Search,
  LogOut,
  Tag,
  Percent,
  ShieldCheck,
  Lock,
  RefreshCw,
  ChevronDown
} from 'lucide-vue-next';

const vm = useAppViewModel();
const userVm = useUserViewModel();

const lastSyncedLabel = computed(() => {
  const ts = vm.productsLastSyncedAt.value;
  if (!ts) return 'Not synced yet';
  return `Synced ${new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
});

const handleManualSyncProducts = async () => {
  if (vm.isFetchingProducts.value) return;
  const [ok] = await Promise.all([
    vm.fetchProducts(undefined, { force: true }),
    loadSupervisorData(true).catch(() => {})
  ]);
  if (ok) {
    showToast(`Products synced (${vm.products.value.length} items)`, 'success');
  } else {
    showToast('Unable to fetch products from server. Showing cached products.', 'error');
  }
};

// Cart-Level Discount State
const cartDiscountType = ref<'NONE' | 'PERCENTAGE' | 'FIXED_AMOUNT'>('NONE');
const cartDiscountValue = ref<number>(0);
const cartDiscountReason = ref<string>('');
const showCartDiscountModal = ref<boolean>(false);
const tempCartDiscountType = ref<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');
const tempCartDiscountValue = ref<number>(0);
const tempCartDiscountReason = ref<string>('');

// Line-Level Discount State
const selectedCartItemForDiscount = ref<(CartItem & { isWholesale?: boolean }) | null>(null);
const showLineDiscountModal = ref<boolean>(false);
const tempLineDiscountType = ref<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');
const tempFixedDiscountScope = ref<'LINE_TOTAL' | 'PER_UNIT'>('LINE_TOTAL');
const tempLineDiscountValue = ref<number>(0);

// Supervisor Authorization & Maker-Checker State
const showSupervisorModal = ref<boolean>(false);
const supervisors = ref<AppUser[]>([]);
const selectedSupervisorId = ref<string>('');
const enteredPin = ref<string>('');
const isSubmittingSale = ref<boolean>(false);
const maxCashierDiscountPercent = ref<number>(5);

// Extra Expense State (Non-cash only, funded from cashier cash)
const extraExpenseInput = ref<string>('');
const extraExpenseNote = ref<string>('');
const extraExpenseAccountId = ref<string>('');
const chartOfAccounts = ref<ChartOfAccount[]>([]);

const expenseAccounts = computed(() => {
  return chartOfAccounts.value.filter(
    a => a.accountType === 'EXPENSE' && (a.system === false || (a as any).is_system === false)
  );
});

const loadExpenseAccounts = async () => {
  try {
    const list = await financeService.getChartOfAccounts(true);
    chartOfAccounts.value = list || [];
  } catch (_) {}
};

const cart = ref<(CartItem & { isWholesale?: boolean })[]>([]);

const supportsWholesale = (product: Product) => {
  return Number(product.wholesalePrice) > 0;
};

const getMaxSellableQty = (product: Product, isWholesale?: boolean) => {
  const stock = Number(product.stock) || 0;
  if (stock <= 0) return 0;
  const conv = Number(product.conversionFactor) > 1 ? Number(product.conversionFactor) : 1;
  return (isWholesale && conv > 1) ? Math.floor(stock / conv) : stock;
};

const getItemPrice = (item: CartItem & { isWholesale?: boolean }) => {
  if (item.isWholesale && Number(item.product.wholesalePrice) > 0) {
    return Number(item.product.wholesalePrice);
  }
  return item.product.price;
};

const getItemEffectiveCost = (item: CartItem & { isWholesale?: boolean }) => {
  const rawCost = Number(item.product.cost) || 0;
  if (rawCost <= 0) return 0;
  const factor = Number(item.product.conversionFactor) > 1 ? Number(item.product.conversionFactor) : 1;
  return (!item.isWholesale && factor > 1) ? (rawCost / factor) : rawCost;
};

const getItemLineDiscountTotal = (item: CartItem & { isWholesale?: boolean }) => {
  const gross = getItemPrice(item) * item.quantity;
  if (!item.hasPredefinedDiscount && item.discountType === 'FIXED_AMOUNT') {
    if (item.fixedDiscountScope === 'PER_UNIT') {
      return Math.min(gross, Math.max(0, (item.discount || 0) * item.quantity));
    }
    const fixedTotal = item.discountAmount ?? ((item.discount || 0) * item.quantity);
    return Math.min(gross, Math.max(0, fixedTotal));
  }
  return Math.min(gross, Math.max(0, (item.discount || 0) * item.quantity));
};

const getItemNetUnitPrice = (item: CartItem & { isWholesale?: boolean }) => {
  const gross = getItemPrice(item) * item.quantity;
  const lineDisc = getItemLineDiscountTotal(item);
  if (item.quantity > 0) {
    return Math.max(0, (gross - lineDisc) / item.quantity);
  }
  return Math.max(0, getItemPrice(item) - (item.discount || 0));
};

const syncManualFixedDiscountAfterLineChange = (item: CartItem & { isWholesale?: boolean }) => {
  if (!item.hasPredefinedDiscount && item.discountType === 'FIXED_AMOUNT' && (item.discountAmount || item.discount) > 0) {
    const basePrice = getItemPrice(item);
    const gross = basePrice * item.quantity;
    if (item.fixedDiscountScope === 'PER_UNIT') {
      const perUnit = Math.min(basePrice, Math.max(0, item.discount || 0));
      item.discount = perUnit;
      item.discountAmount = perUnit * item.quantity;
      item.discountPercent = basePrice > 0 ? (perUnit / basePrice) * 100 : 0;
    } else {
      const fixedTotal = Math.min(gross, Math.max(0, item.discountAmount ?? ((item.discount || 0) * item.quantity)));
      item.discountAmount = fixedTotal;
      item.discount = item.quantity > 0 ? fixedTotal / item.quantity : 0;
      item.discountPercent = gross > 0 ? (fixedTotal / gross) * 100 : 0;
    }
  }
};

const togglePriceType = (item: CartItem & { isWholesale?: boolean }) => {
  const targetWholesale = !item.isWholesale;
  if (targetWholesale && !supportsWholesale(item.product)) {
    showToast(`Wholesale pricing is not configured for ${item.product.name}`, 'warning');
    return;
  }
  if (targetWholesale) {
    const conv = Number(item.product.conversionFactor) > 1 ? Number(item.product.conversionFactor) : 1;
    const maxQty = getMaxSellableQty(item.product, true);
    if (maxQty <= 0) {
      triggerStockWarning(
        t('checkout.stockLimitExceeded'),
        `Insufficient stock (${item.product.stock} ${item.product.unitOfMeasure || 'PCS'}) for a wholesale pack (x${conv})`
      );
      return;
    }
    if (item.quantity > maxQty) {
      item.quantity = maxQty;
      showToast(`Adjusted ${item.product.name} to ${maxQty} wholesale pack(s) based on available stock`, 'info');
    }
  }
  item.isWholesale = targetWholesale;
  const newBase = getItemPrice(item);
  if (item.hasPredefinedDiscount) {
    if (item.discountType === 'PERCENTAGE' && item.discountPercent) {
      item.discount = (newBase * item.discountPercent) / 100;
      item.discountAmount = item.discount;
    } else if (item.discountType === 'FIXED_AMOUNT') {
      item.discount = Math.min(newBase, item.discount);
      item.discountAmount = item.discount;
      item.discountPercent = newBase > 0 ? Number(((item.discount / newBase) * 100).toFixed(1)) : 0;
    }
  } else if (getItemLineDiscountTotal(item) > 0) {
    if (item.discountType === 'FIXED_AMOUNT') {
      syncManualFixedDiscountAfterLineChange(item);
    } else if (item.discountPercent) {
      item.discount = (newBase * item.discountPercent) / 100;
      item.discountAmount = item.discount * item.quantity;
    }
  }
};
const showStockModal = ref(false);
const stockModalTitle = ref('');
const stockModalMessage = ref('');

const triggerStockWarning = (title: string, message: string) => {
  stockModalTitle.value = title;
  stockModalMessage.value = message;
  showStockModal.value = true;
};
const searchQuery = ref('');
const showBrowse = ref(true);
const paymentMethod = ref<'Cash' | 'On Credit' | 'M-Pesa' | 'Bank Transfer' | 'Card'>('Cash');
const customCashInput = ref('');

// Customer Selection State for Credit Sales
const selectedCustomer = ref<Customer | null>(null);
const showCustomerPickerModal = ref<boolean>(false);
const customerSearchQuery = ref<string>('');
const availableCustomers = ref<Customer[]>([]);
const isLoadingCustomers = ref<boolean>(false);

const openCustomerPicker = async () => {
  showCustomerPickerModal.value = true;
  isLoadingCustomers.value = true;
  try {
    const res = await customerService.getAllCustomers({ size: 100 });
    availableCustomers.value = (res.content || []).filter(c => c.status === 'ACTIVE');
  } catch (err: any) {
    showToast(err.message || 'Failed to fetch customers', 'error');
  } finally {
    isLoadingCustomers.value = false;
  }
};

const filteredCustomers = computed(() => {
  const q = customerSearchQuery.value.trim().toLowerCase();
  if (!q) return availableCustomers.value;
  return availableCustomers.value.filter(c => 
    (c.displayName && c.displayName.toLowerCase().includes(q)) ||
    (c.companyName && c.companyName.toLowerCase().includes(q)) ||
    (c.firstName && c.firstName.toLowerCase().includes(q)) ||
    (c.lastName && c.lastName.toLowerCase().includes(q)) ||
    (c.code && c.code.toLowerCase().includes(q)) ||
    (c.phone && c.phone.includes(q)) ||
    (c.tinNumber && c.tinNumber.includes(q))
  );
});

const selectCustomerForCredit = (customer: Customer) => {
  const avail = (customer.creditLimit || 0) - (customer.outstandingBalance || 0);
  if (total.value > avail) {
    showToast(t('checkout.customerCreditLimitExceededToast', {
      avail: formatCurrency(avail, currency.value),
      total: formatCurrency(total.value, currency.value)
    }), 'error');
    return;
  }

  selectedCustomer.value = customer;
  showCustomerPickerModal.value = false;
  showToast(t('checkout.selectedCustomerToast', {
    name: customer.displayName || customer.companyName || customer.firstName || 'Customer'
  }), 'success');
};

const products = computed(() => vm.products.value);
const currency = computed(() => vm.settings.value.currency);

const openingCashInput = ref('');
const isOpeningShift = ref(false);

const handleOpenShift = async () => {
  if (openingCashInput.value === '' || openingCashInput.value === null || openingCashInput.value === undefined) {
    showToast(t('checkout.enterValidOpeningCash'), 'error');
    return;
  }
  const amount = Number(openingCashInput.value);
  if (isNaN(amount) || amount < 0) {
    showToast(t('checkout.enterValidOpeningCash'), 'error');
    return;
  }
  isOpeningShift.value = true;
  const success = await vm.openShift(amount);
  isOpeningShift.value = false;
  if (success) {
    openingCashInput.value = '';
  }
};

const handleShiftLogout = () => {
  vm.handleLogout();
};

onMounted(() => {
  vm.fetchProducts();
  if (vm.userRole.value === 'CASHIER') {
    vm.fetchCurrentShift();
  }
  loadSupervisorData();
  loadExpenseAccounts();
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});

const handleBarcodeScan = (scannedCode: string) => {
  const code = scannedCode.trim();
  if (!code) return;
  const lower = code.toLowerCase();

  const matched = products.value.find(
    p => p.barcode?.toLowerCase() === lower || p.wholesaleBarcode?.toLowerCase() === lower || p.id === code
  );

  if (matched) {
    const isWholesaleScan = Boolean(matched.wholesaleBarcode && matched.wholesaleBarcode.toLowerCase() === lower);
    addProductToCart(matched, isWholesaleScan);
    showToast(t('checkout.scannedProduct', { name: matched.name }), 'success');
  } else {
    playPOSSound('error');
    showToast(t('checkout.barcodeNotFound', { code }), 'error');
  }
};

// Global 2D Barcode Scanner integration (Model X11 / Siyuanchuang Electronics)
useBarcodeScanner({
  onScan: (scannedCode) => {
    handleBarcodeScan(scannedCode);
  },
  enableAudioFeedback: true,
});

const handleQuerySearch = () => {
  const query = searchQuery.value.trim().toLowerCase();
  if (!query) return;

  const inStockProducts = products.value.filter(p => p.isActive !== false && (Number(p.stock) || 0) > 0);
  const matched = inStockProducts.find(
    p => p.barcode === query || p.id === query || p.name.toLowerCase().includes(query)
  );

  if (matched) {
    addProductToCart(matched);
    searchQuery.value = '';
  } else {
    // Check if an out-of-stock product was queried
    const outOfStockMatch = products.value.find(
      p => p.barcode === query || p.id === query || p.name.toLowerCase().includes(query)
    );
    if (outOfStockMatch) {
      triggerStockWarning(
        t('checkout.productOutOfStock'),
        t('checkout.productOutOfStockMsg', { name: outOfStockMatch.name })
      );
    } else {
      showToast(t('checkout.noProductMatched', { query: searchQuery.value }), 'error');
    }
  }
};

const addProductToCart = (product: Product, forceWholesale: boolean = false) => {
  if (product.stock === 0) {
    triggerStockWarning(
      t('checkout.productOutOfStock'),
      t('checkout.productOutOfStockMsg', { name: product.name })
    );
    return;
  }

  if (forceWholesale && !supportsWholesale(product)) {
    showToast(`Wholesale pricing is not configured for ${product.name}`, 'warning');
    return;
  }

  const existing = cart.value.find(item => item.product.id === product.id);
  if (existing) {
    const step = (product.unitOfMeasure === 'LTR' || product.unitOfMeasure === 'KG') ? 0.25 : 1;
    const maxQty = getMaxSellableQty(product, existing.isWholesale);
    if (existing.quantity + step > maxQty) {
      triggerStockWarning(
        t('checkout.stockLimitExceeded'),
        t('checkout.stockLimitExceededMsg', { count: maxQty })
      );
      return;
    }
    existing.quantity = Number((existing.quantity + step).toFixed(2));
    syncManualFixedDiscountAfterLineChange(existing);
  } else {
    const useWholesale = forceWholesale && supportsWholesale(product);
    const conv = Number(product.conversionFactor) > 1 ? Number(product.conversionFactor) : 1;
    if (useWholesale && getMaxSellableQty(product, true) <= 0) {
      triggerStockWarning(
        t('checkout.stockLimitExceeded'),
        `Insufficient stock (${product.stock} ${product.unitOfMeasure || 'PCS'}) for a wholesale pack (x${conv})`
      );
      return;
    }
    // Check if product has an active preset promotional discount
    const hasPreset = !!(product.hasPredefinedDiscount && product.discountValue && Number(product.discountValue) > 0);
    let itemDiscount = 0;
    let itemDiscountPercent = 0;
    let itemDiscountType: 'PERCENTAGE' | 'FIXED_AMOUNT' = 'PERCENTAGE';
    let label = '';

    if (hasPreset) {
      const basePrice = useWholesale && supportsWholesale(product) ? Number(product.wholesalePrice) : product.price;
      const rate = Number(product.discountValue) || 0;
      if (product.discountType === 'FIXED' || (product.discountType as any) === 'FIXED_AMOUNT') {
        itemDiscountType = 'FIXED_AMOUNT';
        itemDiscount = Math.min(basePrice, rate);
        itemDiscountPercent = basePrice > 0 ? Number(((itemDiscount / basePrice) * 100).toFixed(1)) : 0;
        label = `Preset: -${formatCurrencyWithoutSymbol(itemDiscount, currency.value)}`;
      } else {
        itemDiscountType = 'PERCENTAGE';
        itemDiscountPercent = Math.min(100, Math.max(0, rate));
        itemDiscount = (basePrice * itemDiscountPercent) / 100;
        label = `Preset: -${itemDiscountPercent}%`;
      }
    }

    cart.value.push({
      product,
      quantity: 1,
      discount: itemDiscount,
      discountPercent: itemDiscountPercent,
      discountType: itemDiscountType,
      discountAmount: itemDiscount,
      isWholesale: useWholesale,
      hasPredefinedDiscount: hasPreset,
      predefinedDiscountLabel: label,
      predefinedDiscountName: product.discountRuleName || 'Preset Promotion'
    });
  }
};

const updateQuantity = (productId: string, val: number) => {
  const item = cart.value.find(it => it.product.id === productId);
  if (!item) return;

  const isFractional = item.product.unitOfMeasure === 'LTR' || item.product.unitOfMeasure === 'KG';
  const step = isFractional ? 0.25 : 1;
  const minQty = isFractional ? 0.25 : 1;

  const change = val * step;
  const newQty = Number((item.quantity + change).toFixed(2));

  if (newQty < minQty) {
    removeLineItem(productId);
    return;
  }

  const maxQty = getMaxSellableQty(item.product, item.isWholesale);
  if (newQty > maxQty) {
    triggerStockWarning(
      t('checkout.stockLimitExceeded'),
      t('checkout.stockLimitExceededMsg', { count: maxQty })
    );
    return;
  }

  item.quantity = newQty;
  syncManualFixedDiscountAfterLineChange(item);
};

const removeLineItem = (productId: string) => {
  cart.value = cart.value.filter(it => it.product.id !== productId);
  if (cart.value.length === 0) {
    cartDiscountType.value = 'NONE';
    cartDiscountValue.value = 0;
    cartDiscountReason.value = '';
    selectedCustomer.value = null;
  }
};

const cartItemsCount = computed(() => cart.value.reduce((ac, it) => ac + it.quantity, 0));

// 1. Gross subtotal of all items before any discounts
const grossSubtotal = computed(() => {
  return cart.value.reduce((acc, item) => acc + (getItemPrice(item) * item.quantity), 0);
});

// 2. Line discounts sum
const lineDiscountTotal = computed(() => {
  return cart.value.reduce((acc, item) => acc + getItemLineDiscountTotal(item), 0);
});

// 3. Subtotal after line discounts
const subtotalAfterLineDiscounts = computed(() => {
  return Math.max(0, grossSubtotal.value - lineDiscountTotal.value);
});

// 4. Cart-level discount sum (compound: applied sequentially onto subtotalAfterLineDiscounts)
const cartDiscountTotal = computed(() => {
  const val = Number(cartDiscountValue.value) || 0;
  if (cartDiscountType.value === 'PERCENTAGE' && val > 0) {
    return (subtotalAfterLineDiscounts.value * Math.min(100, Math.max(0, val))) / 100;
  } else if (cartDiscountType.value === 'FIXED_AMOUNT' && val > 0) {
    return Math.min(val, subtotalAfterLineDiscounts.value);
  }
  return 0;
});

// 5. Total combined discount
const discount = computed(() => {
  return lineDiscountTotal.value + cartDiscountTotal.value;
});

// 6. Subtotal displayed (grossSubtotal)
const subtotal = computed(() => {
  return grossSubtotal.value;
});

// 6b. VAT mode & Extra Expense
const vatMode = computed<'INCLUSIVE' | 'EXCLUSIVE'>(() => {
  return vm.settings.value.vatMode === 'EXCLUSIVE' ? 'EXCLUSIVE' : 'INCLUSIVE';
});

const netSalesSubtotal = computed(() => {
  return Math.max(0, subtotalAfterLineDiscounts.value - cartDiscountTotal.value);
});

const extraExpenseAmount = computed(() => {
  const raw = parseFloat(String(extraExpenseInput.value || '').replace(/,/g, '')) || 0;
  return Math.max(0, raw);
});

const effectiveExtraExpense = computed(() => {
  return paymentMethod.value !== 'Cash' ? extraExpenseAmount.value : 0;
});

// 7. Tax VAT (18% of netSalesSubtotal; Inclusive extracts from total, Exclusive adds on top)
const tax = computed(() => {
  if (vatMode.value === 'EXCLUSIVE') {
    return netSalesSubtotal.value * 0.18;
  }
  return (netSalesSubtotal.value * 0.18) / 1.18;
});

// 8. Net total payable (sales total + tax if exclusive + non-cash extra expense)
const total = computed(() => {
  const salesTotalWithVat = vatMode.value === 'EXCLUSIVE'
    ? netSalesSubtotal.value + tax.value
    : netSalesSubtotal.value;
  return salesTotalWithVat + effectiveExtraExpense.value;
});

// 9. Effective overall discount % & discretionary discount % (excluding pre-approved promo rules)
const effectiveDiscountPercent = computed(() => {
  if (grossSubtotal.value <= 0) return 0;
  return (discount.value / grossSubtotal.value) * 100;
});

const discretionaryDiscountPercent = computed(() => {
  if (grossSubtotal.value <= 0) return 0;
  const discretionaryLine = cart.value.reduce((acc, item) => {
    if (item.hasPredefinedDiscount) return acc;
    return acc + getItemLineDiscountTotal(item);
  }, 0);
  const discretionaryTotal = discretionaryLine + cartDiscountTotal.value;
  return (discretionaryTotal / grossSubtotal.value) * 100;
});

// 10. Below-cost check
const hasBelowCostItems = computed(() => {
  const cartRatio = subtotalAfterLineDiscounts.value > 0 ? (cartDiscountTotal.value / subtotalAfterLineDiscounts.value) : 0;
  return cart.value.some(item => {
    const cost = getItemEffectiveCost(item);
    if (cost <= 0) return false;
    const lineNetUnit = getItemNetUnitPrice(item);
    const effectiveNetUnit = lineNetUnit * (1 - cartRatio);
    return effectiveNetUnit < cost;
  });
});

// Line Discount Handlers
const handlePresetDiscountClick = (item: CartItem & { isWholesale?: boolean }) => {
  showToast(`Preset Promotion: "${item.predefinedDiscountName || 'Product Discount'}" (${item.predefinedDiscountLabel}). This discount was pre-approved by store management and cannot be modified at checkout.`, 'info');
};

const openLineDiscountModal = (item: CartItem & { isWholesale?: boolean }) => {
  if (item.hasPredefinedDiscount) {
    handlePresetDiscountClick(item);
    return;
  }
  selectedCartItemForDiscount.value = item;
  tempLineDiscountType.value = item.discountType || 'PERCENTAGE';
  const isExistingPerUnit =
    tempLineDiscountType.value === 'FIXED_AMOUNT' &&
    item.fixedDiscountScope === 'PER_UNIT' &&
    (item.discount || 0) > 0;
  tempFixedDiscountScope.value = isExistingPerUnit ? 'PER_UNIT' : 'LINE_TOTAL';
  if (tempLineDiscountType.value === 'PERCENTAGE') {
    tempLineDiscountValue.value = item.discountPercent || (item.discount > 0 && getItemPrice(item) > 0 ? Number(((item.discount / getItemPrice(item)) * 100).toFixed(1)) : 0);
  } else if (isExistingPerUnit) {
    tempLineDiscountValue.value = Number((item.discount || 0).toFixed(2)) || 0;
  } else {
    tempLineDiscountValue.value = Number(getItemLineDiscountTotal(item).toFixed(2)) || 0;
  }
  showLineDiscountModal.value = true;
};

const previewLineDiscountTotal = computed(() => {
  if (!selectedCartItemForDiscount.value) return 0;
  const item = selectedCartItemForDiscount.value;
  const basePrice = getItemPrice(item);
  const qty = Math.max(1, item.quantity || 1);
  const grossLine = basePrice * qty;
  const val = Number(tempLineDiscountValue.value) || 0;
  if (tempLineDiscountType.value === 'PERCENTAGE') {
    return (grossLine * Math.min(100, Math.max(0, val))) / 100;
  }
  if (qty > 1 && tempFixedDiscountScope.value === 'PER_UNIT') {
    return Math.min(basePrice, Math.max(0, val)) * qty;
  }
  return Math.min(grossLine, Math.max(0, val));
});

const previewLineDiscountAmount = computed(() => {
  if (!selectedCartItemForDiscount.value) return 0;
  const qty = Math.max(1, selectedCartItemForDiscount.value.quantity || 1);
  return previewLineDiscountTotal.value / qty;
});

const previewLineNetPrice = computed(() => {
  if (!selectedCartItemForDiscount.value) return 0;
  const item = selectedCartItemForDiscount.value;
  const basePrice = getItemPrice(item);
  const qty = Math.max(1, item.quantity || 1);
  const grossLine = basePrice * qty;
  return Math.max(0, (grossLine - previewLineDiscountTotal.value) / qty);
});

const applyLineDiscount = () => {
  if (!selectedCartItemForDiscount.value) return;
  const item = selectedCartItemForDiscount.value;
  const basePrice = getItemPrice(item);
  const qty = Math.max(1, item.quantity || 1);
  const grossLine = basePrice * qty;
  const val = Number(tempLineDiscountValue.value) || 0;

  if (val <= 0) {
    item.discount = 0;
    item.discountAmount = 0;
    item.discountPercent = 0;
    item.discountType = 'PERCENTAGE';
    item.fixedDiscountScope = undefined;
  } else if (tempLineDiscountType.value === 'PERCENTAGE') {
    item.discountPercent = Math.min(100, Math.max(0, val));
    item.discount = (basePrice * item.discountPercent) / 100;
    item.discountAmount = (grossLine * item.discountPercent) / 100;
    item.discountType = 'PERCENTAGE';
    item.fixedDiscountScope = undefined;
  } else if (qty > 1 && tempFixedDiscountScope.value === 'PER_UNIT') {
    const perUnit = Math.min(basePrice, Math.max(0, val));
    item.discount = perUnit;
    item.discountAmount = perUnit * qty;
    item.discountPercent = basePrice > 0 ? (perUnit / basePrice) * 100 : 0;
    item.discountType = 'FIXED_AMOUNT';
    item.fixedDiscountScope = 'PER_UNIT';
  } else {
    const fixedTotal = Math.min(grossLine, Math.max(0, val));
    item.discountAmount = fixedTotal;
    item.discount = qty > 0 ? fixedTotal / qty : 0;
    item.discountPercent = grossLine > 0 ? (fixedTotal / grossLine) * 100 : 0;
    item.discountType = 'FIXED_AMOUNT';
    item.fixedDiscountScope = 'LINE_TOTAL';
  }
  showLineDiscountModal.value = false;
};

const clearLineDiscount = () => {
  if (!selectedCartItemForDiscount.value) return;
  selectedCartItemForDiscount.value.discount = 0;
  selectedCartItemForDiscount.value.discountAmount = 0;
  selectedCartItemForDiscount.value.discountPercent = 0;
  selectedCartItemForDiscount.value.discountType = 'PERCENTAGE';
  selectedCartItemForDiscount.value.fixedDiscountScope = undefined;
  showLineDiscountModal.value = false;
};

// Cart Discount Handlers
const openCartDiscountModal = () => {
  tempCartDiscountType.value = cartDiscountType.value === 'FIXED_AMOUNT' ? 'FIXED_AMOUNT' : 'PERCENTAGE';
  tempCartDiscountValue.value = cartDiscountValue.value;
  tempCartDiscountReason.value = cartDiscountReason.value;
  showCartDiscountModal.value = true;
};

const previewCartDiscountAmount = computed(() => {
  const val = Number(tempCartDiscountValue.value) || 0;
  if (tempCartDiscountType.value === 'PERCENTAGE') {
    return (subtotalAfterLineDiscounts.value * Math.min(100, Math.max(0, val))) / 100;
  }
  return Math.min(subtotalAfterLineDiscounts.value, Math.max(0, val));
});

const previewCartNetTotal = computed(() => {
  return Math.max(0, subtotalAfterLineDiscounts.value - previewCartDiscountAmount.value);
});

const applyCartDiscount = () => {
  const val = Number(tempCartDiscountValue.value) || 0;
  if (val <= 0) {
    cartDiscountType.value = 'NONE';
    cartDiscountValue.value = 0;
    cartDiscountReason.value = '';
  } else {
    cartDiscountType.value = tempCartDiscountType.value;
    cartDiscountValue.value = val;
    cartDiscountReason.value = tempCartDiscountReason.value;
  }
  showCartDiscountModal.value = false;
};

const clearCartDiscount = () => {
  cartDiscountType.value = 'NONE';
  cartDiscountValue.value = 0;
  cartDiscountReason.value = '';
  showCartDiscountModal.value = false;
};

// Supervisor Authorization & Maker-Checker Handlers
const eligibleSupervisors = computed(() => {
  if (hasBelowCostItems.value) {
    return supervisors.value.filter(s => s.role === 'ADMIN' || s.role === 'SUPER_ADMIN');
  }
  return supervisors.value.filter(s => s.role === 'ADMIN' || s.role === 'SUPER_ADMIN' || s.role === 'MANAGER');
});

const selectedSupervisor = computed(() => {
  if (!selectedSupervisorId.value) return null;
  return eligibleSupervisors.value.find(s => s.id === selectedSupervisorId.value) || null;
});

const syncSelectedSupervisor = () => {
  const list = eligibleSupervisors.value;
  if (list.length === 0) {
    selectedSupervisorId.value = '';
    return;
  }
  if (!list.some(s => s.id === selectedSupervisorId.value)) {
    const withPin = list.find(s => s.hasSupervisorPin);
    selectedSupervisorId.value = (withPin || list[0])?.id || '';
  }
};

const isApprovalRequired = computed(() => {
  if (vm.userRole.value === 'ADMIN' || (vm.userRole.value as any) === 'SUPER_ADMIN') {
    return false;
  }
  if (hasBelowCostItems.value) {
    return true;
  }
  if (vm.userRole.value === 'CASHIER' && discretionaryDiscountPercent.value > maxCashierDiscountPercent.value) {
    return true;
  }
  return false;
});

const appendPinDigit = (digit: string) => {
  if (enteredPin.value.length < 4) {
    enteredPin.value += digit;
  }
};

const clearPin = () => {
  enteredPin.value = '';
};

const backspacePin = () => {
  if (enteredPin.value.length > 0) {
    enteredPin.value = enteredPin.value.slice(0, -1);
  }
};

const closeSupervisorModal = () => {
  showSupervisorModal.value = false;
  enteredPin.value = '';
};

const handleAuthorizeAndComplete = async () => {
  if (enteredPin.value.length !== 4 || !selectedSupervisorId.value) return;
  await executeSale({
    supervisorId: selectedSupervisorId.value,
    pin: enteredPin.value
  });
};

const handleParkForRemoteApproval = async () => {
  await executeSale(null);
};

const loadSupervisorData = async (force: boolean = false) => {
  const storeId = vm.activeStoreId.value || localStorage.getItem('storeId');
  const branchId = vm.activeBranchId.value || localStorage.getItem('branchId');
  const currentUid = localStorage.getItem('userId') || localStorage.getItem('cashierId') || '';
  const storageKey = branchId ? `dukapro_checkout_meta_${branchId}` : (storeId ? `dukapro_checkout_meta_${storeId}` : '');
  const sessionKey = storageKey ? `dukapro_checkout_meta_synced_${currentUid}_${storageKey}` : '';

  // 1. Hydrate immediately from local cache
  if (storageKey) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const cached = JSON.parse(raw);
        if (Array.isArray(cached.supervisors)) {
          supervisors.value = cached.supervisors;
          syncSelectedSupervisor();
        }
        if (cached.maxCashierDiscountPercent !== undefined && cached.maxCashierDiscountPercent !== null) {
          maxCashierDiscountPercent.value = Number(cached.maxCashierDiscountPercent);
        }
      }
    } catch (_) {}
  }

  // 2. Skip network fetch on repeat visits during the same session unless forced
  if (!force && sessionKey && sessionStorage.getItem(sessionKey) === '1' && supervisors.value.length > 0) {
    return;
  }

  let fetchedOk = false;
  if (storeId || branchId) {
    try {
      const list = await userVm.fetchSupervisors(storeId || undefined, branchId || undefined);
      if (Array.isArray(list) && list.length > 0) {
        supervisors.value = list.filter(u =>
          (u.role === 'ADMIN' || u.role === 'SUPER_ADMIN' || u.role === 'MANAGER') && u.active !== false
        );
        syncSelectedSupervisor();
        fetchedOk = true;
      }
    } catch (_) {}
  }
  if (branchId) {
    try {
      const policies = await makerCheckerService.getPolicies(branchId, { suppressToast: true });
      const discPolicy = policies.find(p => p.actionType === 'SALE_DISCOUNT');
      if (discPolicy && discPolicy.maxCashierDiscountPercent !== undefined && discPolicy.maxCashierDiscountPercent !== null) {
        maxCashierDiscountPercent.value = Number(discPolicy.maxCashierDiscountPercent);
      }
      fetchedOk = true;
    } catch (_) {}
  }

  if (fetchedOk && storageKey) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        supervisors: supervisors.value,
        maxCashierDiscountPercent: maxCashierDiscountPercent.value,
        updatedAt: Date.now()
      }));
      if (sessionKey) {
        sessionStorage.setItem(sessionKey, '1');
      }
    } catch (_) {}
  }
};

const handleKeydown = (e: KeyboardEvent) => {
  if (!showSupervisorModal.value) return;
  if (e.key >= '0' && e.key <= '9') {
    appendPinDigit(e.key);
  } else if (e.key === 'Backspace') {
    backspacePin();
  } else if (e.key === 'Escape') {
    closeSupervisorModal();
  } else if (e.key === 'Enter') {
    if (enteredPin.value.length === 4 && selectedSupervisorId.value && !isSubmittingSale.value) {
      handleAuthorizeAndComplete();
    }
  }
};

const cashReceivedValueTransformed = computed(() => {
  const parsed = parseFloat(String(customCashInput.value || '').replace(/,/g, '')) || 0;
  if (parsed > 0) {
    if (currency.value === 'USD') return parsed * 2600;
    if (currency.value === 'EUR') return parsed * 2800;
    return parsed;
  }
  return total.value;
});

const changeDue = computed(() => {
  return Math.max(0, cashReceivedValueTransformed.value - total.value);
});

const selectPaymentMethod = (method: 'Cash' | 'On Credit' | 'M-Pesa' | 'Bank Transfer' | 'Card') => {
  paymentMethod.value = method;
  if (method === 'Cash') {
    customCashInput.value = '';
    extraExpenseInput.value = '';
    extraExpenseNote.value = '';
    extraExpenseAccountId.value = '';
  } else if (method === 'On Credit') {
    customCashInput.value = '0';
    if (!selectedCustomer.value) {
      openCustomerPicker();
    }
  } else {
    customCashInput.value = formatCurrencyWithoutSymbol(total.value, currency.value);
  }
};

watch(total, (newTotal) => {
  if (paymentMethod.value !== 'Cash' && paymentMethod.value !== 'On Credit') {
    customCashInput.value = formatCurrencyWithoutSymbol(newTotal, currency.value);
  }
});

const handleCompleteSale = async () => {
  if (vm.userRole.value === 'CASHIER' && (!vm.currentShift.value || vm.currentShift.value.status !== 'OPEN')) {
    showToast(t('checkout.shiftRequiredError') || 'An active open register shift is required to complete sales. Please open a shift.', 'error');
    return;
  }

  if (cart.value.length === 0) {
    showToast(t('checkout.cartEmptyError'), 'error');
    return;
  }

  if (paymentMethod.value === 'On Credit') {
    if (!selectedCustomer.value) {
      showToast(t('checkout.selectCustomerCreditError'), 'error');
      openCustomerPicker();
      return;
    }
    const avail = (selectedCustomer.value.creditLimit || 0) - (selectedCustomer.value.outstandingBalance || 0);
    if (total.value > avail) {
      showToast(t('checkout.creditLimitExceededError', {
        total: formatCurrency(total.value, currency.value),
        avail: formatCurrency(avail, currency.value)
      }), 'error');
      return;
    }
  }

  if (paymentMethod.value !== 'Cash' && extraExpenseAmount.value > 0 && !extraExpenseNote.value.trim()) {
    showToast(t('checkout.extraExpenseNoteRequired') || 'Please write a note explaining what the extra expense is for.', 'error');
    return;
  }

  if (paymentMethod.value === 'Cash' && cashReceivedValueTransformed.value < total.value) {
    showToast(t('checkout.insufficientCashError'), 'error');
    return;
  }

  if (isApprovalRequired.value) {
    enteredPin.value = '';
    if (supervisors.value.length === 0) {
      await loadSupervisorData(true);
    }
    syncSelectedSupervisor();
    showSupervisorModal.value = true;
    return;
  }

  executeSale(null);
};

const executeSale = async (supervisorAuth: { supervisorId: string; pin: string } | null) => {
  isSubmittingSale.value = true;
  try {
    const finalItems: CartItem[] = cart.value.map(item => {
      const activePrice = getItemPrice(item);
      return {
        product: {
          ...item.product,
          price: activePrice
        },
        quantity: item.quantity,
        discount: item.discount,
        discountPercent: item.discountPercent,
        discountType: item.discountType || 'PERCENTAGE',
        discountAmount: (item.discountType === 'FIXED_AMOUNT' && !item.hasPredefinedDiscount)
          ? getItemLineDiscountTotal(item)
          : item.discount,
        isWholesale: item.isWholesale,
        hasPredefinedDiscount: item.hasPredefinedDiscount,
        predefinedDiscountLabel: item.predefinedDiscountLabel,
        predefinedDiscountName: item.predefinedDiscountName
      };
    });

    const orderData: Transaction = {
      id: `RC-${Math.floor(10000 + Math.random() * 90000)}`,
      date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) + `, ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}`,
      items: finalItems,
      subtotal: grossSubtotal.value,
      discount: discount.value,
      tax: tax.value,
      total: total.value,
      paymentMethod: paymentMethod.value,
      amountReceived: paymentMethod.value === 'On Credit' ? 0 : cashReceivedValueTransformed.value,
      changeDue: paymentMethod.value === 'On Credit' ? 0 : changeDue.value,
      customerId: paymentMethod.value === 'On Credit' ? selectedCustomer.value?.id : undefined,
      customerName: paymentMethod.value === 'On Credit' ? (selectedCustomer.value?.displayName || selectedCustomer.value?.companyName || selectedCustomer.value?.firstName) : undefined,
      cartDiscountType: cartDiscountType.value,
      cartDiscountRate: cartDiscountValue.value,
      discountReason: cartDiscountReason.value || undefined,
      vatMode: vatMode.value,
      extraExpenseAmount: effectiveExtraExpense.value > 0 ? effectiveExtraExpense.value : 0,
      extraExpenseNote: effectiveExtraExpense.value > 0 ? extraExpenseNote.value.trim() : undefined,
      extraExpenseAccountId: effectiveExtraExpense.value > 0 && extraExpenseAccountId.value ? extraExpenseAccountId.value : undefined,
      supervisorAuth: supervisorAuth || undefined,
      requiresSupervisorApproval: isApprovalRequired.value || Boolean(supervisorAuth),
      refCode: paymentMethod.value === 'M-Pesa'
        ? `RK${Math.floor(10 + Math.random() * 89)}ZLQ${Math.floor(10 + Math.random() * 89)}M`
        : paymentMethod.value === 'Bank Transfer'
          ? `BNK-${Math.floor(100000 + Math.random() * 900000)}`
          : paymentMethod.value === 'On Credit'
            ? `CR-${Math.floor(100000 + Math.random() * 900000)}`
            : undefined
    };

    const res: any = await vm.handleTransactionCompleted(orderData);
    if (res && res.parked) {
      cart.value = [];
      cartDiscountType.value = 'NONE';
      cartDiscountValue.value = 0;
      cartDiscountReason.value = '';
      extraExpenseInput.value = '';
      extraExpenseNote.value = '';
      extraExpenseAccountId.value = '';
      showSupervisorModal.value = false;
      enteredPin.value = '';
    } else if (res && res.success) {
      extraExpenseInput.value = '';
      extraExpenseNote.value = '';
      extraExpenseAccountId.value = '';
      showSupervisorModal.value = false;
      enteredPin.value = '';
    } else {
      enteredPin.value = '';
    }
  } catch (err: any) {
    enteredPin.value = '';
  } finally {
    isSubmittingSale.value = false;
  }
};

const handleHold = () => {
  if (cart.value.length > 0) {
    alert(t('checkout.holdSuccessAlert'));
  }
};

const filteredProducts = computed(() => {
  // Only display products with available stock (> 0) and active status
  const inStockProducts = products.value.filter(p => p.isActive !== false && (Number(p.stock) || 0) > 0);
  const q = searchQuery.value.trim().toLowerCase();
  const list = !q 
    ? inStockProducts 
    : inStockProducts.filter(p => 
        (p.name || '').toLowerCase().includes(q) || 
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.barcode && p.barcode.toLowerCase().includes(q))
      );

  return list.sort((a, b) => {
    const aHasNoBarcode = !a.barcode || !a.barcode.trim();
    const bHasNoBarcode = !b.barcode || !b.barcode.trim();
    if (aHasNoBarcode && !bHasNoBarcode) return -1;
    if (!aHasNoBarcode && bHasNoBarcode) return 1;
    return 0;
  });
});

watch(() => vm.activeBranchId.value, (newBranchId, oldBranchId) => {
  if (newBranchId !== oldBranchId) {
    cart.value = [];
    cartDiscountType.value = 'NONE';
    cartDiscountValue.value = 0;
    cartDiscountReason.value = '';
    selectedCustomer.value = null;
    availableCustomers.value = [];
    supervisors.value = [];
    selectedSupervisorId.value = '';
    maxCashierDiscountPercent.value = 5;
    customCashInput.value = '';
    vm.fetchProducts();
    loadSupervisorData();
  }
});
</script>
