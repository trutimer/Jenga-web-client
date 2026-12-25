<template>
  <Modal
    :is-open="isOpen"
    :on-close="onClose"
    :title="request ? request.title : 'Approval Request Details'"
    :subtitle="subtitleText"
    max-width="max-w-4xl"
  >
    <div v-if="request" class="space-y-5">
      <!-- Top Summary & Risk Callouts -->
      <div class="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 flex-wrap">
            <span
              class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border"
              :class="actionBadgeClass"
            >
              {{ actionLabel }}
            </span>
            <span class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-surface-container-high text-on-surface border border-outline-variant/50">
              {{ request.requestNumber }}
            </span>
            <span
              class="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold"
              :class="statusBadgeClass"
            >
              {{ request.status }}
            </span>
          </div>

          <div v-if="request.amount != null" class="text-right">
            <span class="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
              {{ amountLabel }}
            </span>
            <span class="text-base font-black font-mono text-primary">
              {{ formatCurrency(request.amount) }}
            </span>
          </div>
        </div>

        <!-- Requested By & Context Row -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-outline-variant/40 text-xs">
          <div>
            <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Requested By (Maker)</span>
            <span class="font-bold text-on-surface">{{ request.makerName || '—' }}</span>
          </div>
          <div>
            <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Branch</span>
            <span class="font-semibold text-on-surface">{{ request.branchName || details?.purchaseOrder?.branchName || details?.purchase?.branchName || 'Store-Wide' }}</span>
          </div>
          <div>
            <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Submitted At</span>
            <span class="font-semibold text-on-surface">{{ formatDateTime(request.createdAt) }}</span>
          </div>
        </div>

        <!-- Prominent "What & Why" Reason Callout -->
        <div class="p-3.5 rounded-xl bg-surface border border-outline-variant/60 space-y-1">
          <div class="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-primary">
            <Info class="w-3.5 h-3.5" />
            <span>Reason / Justification for Approval</span>
          </div>
          <p class="text-xs font-medium text-on-surface leading-relaxed whitespace-pre-line">
            {{ resolvedReason }}
          </p>
          <p
            v-if="request.description && request.description !== resolvedReason"
            class="text-[11px] text-on-surface-variant pt-1 border-t border-outline-variant/30"
          >
            {{ request.description }}
          </p>
        </div>

        <!-- Critical Risk / Policy Warnings -->
        <div
          v-if="hasBelowCostSale"
          class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-800"
        >
          <AlertTriangle class="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span class="font-bold block">Below-Cost Pricing Warning</span>
            <span class="text-[11px]">
              One or more products in this sale are priced below their buying cost price. Approving this sale will book a gross margin loss on those items.
            </span>
          </div>
        </div>

        <div
          v-if="isPoCancellation"
          class="p-3 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-start gap-2.5 text-xs text-orange-900"
        >
          <ShieldAlert class="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <span class="font-bold block">Purchase Order Cancellation Request</span>
            <span class="text-[11px]">
              Previous Status: <strong>{{ parsedPayload.previousStatus || '—' }}</strong>.
              Unreceived value to cancel/return: <strong class="font-mono">{{ formatCurrency(parsedPayload.unreceivedAmount ?? request.amount) }}</strong>
              <span v-if="Number(parsedPayload.actualReceivedAmount || 0) > 0">
                (Already received: <strong class="font-mono">{{ formatCurrency(parsedPayload.actualReceivedAmount) }}</strong> will remain in stock).
              </span>
            </span>
          </div>
        </div>

        <div
          v-if="isDamagedAdjustment"
          class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-900"
        >
          <AlertTriangle class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span class="font-bold block">Damaged Stock Write-Off</span>
            <span class="text-[11px]">
              Approving will deduct stock and record a financial loss of <strong class="font-mono">{{ formatCurrency(details?.stockAdjustmentContext?.valuationAmount ?? request.amount) }}</strong> in the General Ledger.
            </span>
          </div>
        </div>
      </div>

      <!-- Loading State for Deep Entity Data -->
      <div v-if="isLoading" class="py-10 flex flex-col items-center justify-center gap-2 text-on-surface-variant">
        <Loader2 class="w-7 h-7 animate-spin text-primary" />
        <span class="text-xs font-medium">Loading full request & product details...</span>
      </div>

      <!-- ENRICHED ENTITY SECTIONS -->
      <template v-else>
        <!-- 1. PURCHASE ORDER DETAILS + PRODUCTS -->
        <div v-if="details?.purchaseOrder" class="space-y-4">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs">
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">PO Number</span>
              <span class="font-mono font-bold text-primary">{{ details.purchaseOrder.poNumber }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Supplier</span>
              <span class="font-bold text-on-surface">{{ details.purchaseOrder.supplierName || 'N/A' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Payment Type</span>
              <span class="font-bold text-on-surface">{{ details.purchaseOrder.paymentType || '—' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Destination</span>
              <span class="font-semibold text-on-surface">{{ details.purchaseOrder.destinationLocationName || details.purchaseOrder.branchName || '—' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Est. Total Cost</span>
              <span class="font-mono font-bold text-on-surface">{{ formatCurrency(details.purchaseOrder.totalEstimatedCost) }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">PO Status</span>
              <span class="font-mono font-bold text-on-surface">{{ details.purchaseOrder.status }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Expected Delivery</span>
              <span class="font-semibold text-on-surface">{{ details.purchaseOrder.expectedDeliveryDate || 'Not specified' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Items Count</span>
              <span class="font-mono font-bold text-on-surface">{{ details.purchaseOrder.items?.length || 0 }} products</span>
            </div>
          </div>

          <!-- PO Products Table -->
          <div v-if="details.purchaseOrder.items?.length" class="rounded-xl border border-outline-variant/70 overflow-hidden">
            <div class="px-4 py-2.5 bg-surface-container-low border-b border-outline-variant/60 flex items-center justify-between">
              <div class="flex items-center gap-2 text-xs font-bold text-on-surface">
                <Package class="w-4 h-4 text-primary" />
                <span>Purchase Order Products ({{ details.purchaseOrder.items.length }})</span>
              </div>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-surface-container-lowest border-b border-outline-variant/50 text-[10px] font-mono uppercase text-on-surface-variant">
                    <th class="py-2.5 px-3">Product</th>
                    <th class="py-2.5 px-3">Unit Mode</th>
                    <th class="py-2.5 px-3 text-right">Ordered</th>
                    <th v-if="isPoCancellation" class="py-2.5 px-3 text-right">Received</th>
                    <th v-if="isPoCancellation" class="py-2.5 px-3 text-right">To Cancel</th>
                    <th class="py-2.5 px-3 text-right">Unit Cost</th>
                    <th class="py-2.5 px-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline-variant/40">
                  <tr v-for="(item, idx) in details.purchaseOrder.items" :key="item.id || idx" class="hover:bg-surface-container-low/50">
                    <td class="py-2.5 px-3">
                      <div class="font-bold text-on-surface">{{ item.productName }}</div>
                      <div v-if="item.sku || item.barcode" class="text-[10px] font-mono text-on-surface-variant">
                        {{ [item.sku ? `SKU: ${item.sku}` : '', item.barcode ? `BC: ${item.barcode}` : ''].filter(Boolean).join(' • ') }}
                      </div>
                      <div v-if="item.notes" class="text-[10px] text-on-surface-variant italic mt-0.5">{{ item.notes }}</div>
                    </td>
                    <td class="py-2.5 px-3">
                      <span
                        class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold"
                        :class="item.isWholesale ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'"
                      >
                        {{ item.isWholesale ? `Wholesale (x${item.conversionFactor || 1})` : 'Piece' }}
                      </span>
                    </td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-on-surface">{{ item.quantityOrdered }}</td>
                    <td v-if="isPoCancellation" class="py-2.5 px-3 text-right font-mono text-emerald-700">{{ item.quantityReceived ?? 0 }}</td>
                    <td v-if="isPoCancellation" class="py-2.5 px-3 text-right font-mono font-bold text-orange-700">{{ item.remainingQuantity ?? 0 }}</td>
                    <td class="py-2.5 px-3 text-right font-mono text-on-surface">{{ formatCurrency(item.unitCost) }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-on-surface">{{ formatCurrency(item.totalCost) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 2. SALE DETAILS + PRODUCTS (SALE_DISCOUNT / CREDIT_SALE / SALE_REVERSAL) -->
        <div v-if="details?.sale" class="space-y-4">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs">
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Customer</span>
              <span class="font-bold text-on-surface">
                {{ details.sale.customerName || 'Walk-in Customer' }}
                <span v-if="details.sale.customerCode" class="text-[10px] font-mono text-on-surface-variant">({{ details.sale.customerCode }})</span>
              </span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Cashier</span>
              <span class="font-bold text-on-surface">{{ details.sale.cashierName || request.makerName || '—' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Payment Method</span>
              <span class="font-mono font-bold text-on-surface">{{ details.sale.paymentMethod || parsedPayload.paymentMethod || '—' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Sale Status</span>
              <span class="font-mono font-bold text-on-surface">{{ details.sale.status || '—' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Gross Amount</span>
              <span class="font-mono font-semibold text-on-surface">{{ formatCurrency(details.sale.grossAmount ?? details.sale.totalAmount) }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Total Discount</span>
              <span class="font-mono font-bold text-amber-700">
                -{{ formatCurrency(details.sale.totalDiscountAmount ?? 0) }}
                <span v-if="details.sale.cartDiscountRate" class="text-[10px]">({{ details.sale.cartDiscountRate }}{{ details.sale.cartDiscountType === 'PERCENTAGE' ? '%' : '' }} cart)</span>
              </span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Net Sale Total</span>
              <span class="font-mono font-black text-primary">{{ formatCurrency(details.sale.totalAmount) }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Est. Gross Profit</span>
              <span
                class="font-mono font-bold"
                :class="(details.sale.grossProfit ?? 0) < 0 ? 'text-rose-600' : 'text-emerald-700'"
              >
                {{ formatCurrency(details.sale.grossProfit ?? 0) }}
              </span>
            </div>
          </div>

          <!-- Sale Products Table -->
          <div v-if="details.sale.items?.length" class="rounded-xl border border-outline-variant/70 overflow-hidden">
            <div class="px-4 py-2.5 bg-surface-container-low border-b border-outline-variant/60 flex items-center justify-between">
              <div class="flex items-center gap-2 text-xs font-bold text-on-surface">
                <ShoppingBag class="w-4 h-4 text-primary" />
                <span>Products in Sale ({{ details.sale.items.length }})</span>
              </div>
              <span class="text-[11px] font-mono text-on-surface-variant">
                Sale #{{ details.sale.id.substring(0, 8).toUpperCase() }}
              </span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-surface-container-lowest border-b border-outline-variant/50 text-[10px] font-mono uppercase text-on-surface-variant">
                    <th class="py-2.5 px-3">Product</th>
                    <th class="py-2.5 px-3 text-right">Qty</th>
                    <th class="py-2.5 px-3 text-right">Cost Price</th>
                    <th class="py-2.5 px-3 text-right">Unit Price</th>
                    <th class="py-2.5 px-3 text-right">Discount</th>
                    <th class="py-2.5 px-3 text-right">Subtotal</th>
                    <th class="py-2.5 px-3 text-right">Profit / Loss</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline-variant/40">
                  <tr
                    v-for="(item, idx) in details.sale.items"
                    :key="item.id || idx"
                    :class="isSaleItemBelowCost(item) ? 'bg-rose-500/5' : 'hover:bg-surface-container-low/50'"
                  >
                    <td class="py-2.5 px-3">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="font-bold text-on-surface">{{ item.productName }}</span>
                        <span
                          v-if="item.isWholesale"
                          class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-primary/10 text-primary"
                        >
                          Wholesale x{{ item.conversionFactor || 1 }}
                        </span>
                        <span
                          v-if="isSaleItemBelowCost(item)"
                          class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-500/15 text-rose-700 border border-rose-500/30"
                        >
                          BELOW COST
                        </span>
                      </div>
                      <div v-if="item.productBarcode" class="text-[10px] font-mono text-on-surface-variant">
                        BC: {{ item.productBarcode }}
                      </div>
                    </td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-on-surface">{{ item.quantity }}</td>
                    <td class="py-2.5 px-3 text-right font-mono text-on-surface-variant">{{ formatCurrency(item.unitCost ?? item.costPrice ?? 0) }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-semibold text-on-surface">{{ formatCurrency(item.unitPrice) }}</td>
                    <td class="py-2.5 px-3 text-right font-mono text-amber-700">
                      <span v-if="getSaleItemTotalDiscount(item) > 0">
                        -{{ formatCurrency(getSaleItemTotalDiscount(item)) }}
                        <span v-if="item.discountPercent" class="text-[10px] block">({{ item.discountPercent }}%)</span>
                      </span>
                      <span v-else class="text-on-surface-variant/50">—</span>
                    </td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-on-surface">{{ formatCurrency(item.subtotal) }}</td>
                    <td
                      class="py-2.5 px-3 text-right font-mono font-bold"
                      :class="(item.profit ?? 0) < 0 ? 'text-rose-600' : 'text-emerald-700'"
                    >
                      {{ formatCurrency(item.profit ?? 0) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 3. PURCHASE RETURN DETAILS + PRODUCTS -->
        <div v-if="details?.purchase" class="space-y-4">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs">
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Supplier</span>
              <span class="font-bold text-on-surface">{{ details.purchase.supplierName || 'N/A' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Payment Type</span>
              <span class="font-mono font-bold text-on-surface">{{ details.purchase.paymentType || '—' }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Orig. Purchase Cost</span>
              <span class="font-mono font-semibold text-on-surface">{{ formatCurrency(details.purchase.totalCost) }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Requested Return Qty</span>
              <span class="font-mono font-black text-rose-700">{{ parsedPayload.returnQuantity ?? '—' }}</span>
            </div>
          </div>

          <div v-if="details.purchase.items?.length" class="rounded-xl border border-outline-variant/70 overflow-hidden">
            <div class="px-4 py-2.5 bg-surface-container-low border-b border-outline-variant/60 flex items-center gap-2 text-xs font-bold text-on-surface">
              <RotateCcw class="w-4 h-4 text-primary" />
              <span>Returned Purchase Product(s)</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-surface-container-lowest border-b border-outline-variant/50 text-[10px] font-mono uppercase text-on-surface-variant">
                    <th class="py-2.5 px-3">Product</th>
                    <th class="py-2.5 px-3">Mode</th>
                    <th class="py-2.5 px-3 text-right">Purchased Qty</th>
                    <th class="py-2.5 px-3 text-right">Returning Now</th>
                    <th class="py-2.5 px-3 text-right">Current Stock</th>
                    <th class="py-2.5 px-3 text-right">Unit Cost</th>
                    <th class="py-2.5 px-3 text-right">Refund Value</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline-variant/40">
                  <tr v-for="(item, idx) in details.purchase.items" :key="item.id || idx">
                    <td class="py-2.5 px-3 font-bold text-on-surface">{{ item.productName }}</td>
                    <td class="py-2.5 px-3 font-mono text-[11px]">{{ item.isWholesale ? 'Wholesale' : 'Piece' }}</td>
                    <td class="py-2.5 px-3 text-right font-mono">{{ item.quantity }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-rose-700">{{ parsedPayload.returnQuantity ?? item.quantity }}</td>
                    <td class="py-2.5 px-3 text-right font-mono">{{ item.currentStock ?? '—' }}</td>
                    <td class="py-2.5 px-3 text-right font-mono">{{ formatCurrency(item.unitCost) }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-primary">
                      {{ formatCurrency((Number(parsedPayload.returnQuantity ?? item.quantity) || 0) * (Number(item.unitCost) || 0)) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 4. STOCK TRANSFER DETAILS + PRODUCTS -->
        <div v-if="details?.stockTransfer" class="space-y-4">
          <div
            v-if="isShortfallReceipt"
            class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-900"
          >
            <AlertTriangle class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div class="space-y-1 flex-1">
              <span class="font-bold block">Shortfall Receipt Approval Required (Stock Not Yet Credited)</span>
              <p class="text-[11px] leading-relaxed">
                Receiver counted <strong class="font-mono">{{ parsedPayload.totalProposedReceived ?? '—' }}</strong> out of
                <strong class="font-mono">{{ parsedPayload.totalExpectedRemaining ?? '—' }}</strong> expected unit(s)
                (<strong class="font-mono text-rose-700">{{ parsedPayload.totalShortfall ?? '—' }} unreceived shortfall</strong>).
                Remainder action: <strong>{{ discrepancyActionLabel }}</strong>. Approving will credit the counted units to destination inventory and apply this resolution.
              </p>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs">
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Transfer #</span>
              <span class="font-mono font-bold text-primary">{{ details.stockTransfer.transferNumber }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">From (Source)</span>
              <span class="font-bold text-on-surface">{{ details.stockTransfer.sourceLocationName }}</span>
              <span v-if="details.stockTransfer.sourceBranchName" class="text-[10px] text-on-surface-variant block">{{ details.stockTransfer.sourceBranchName }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">To (Destination)</span>
              <span class="font-bold text-on-surface">{{ details.stockTransfer.destinationLocationName }}</span>
              <span v-if="details.stockTransfer.destinationBranchName" class="text-[10px] text-on-surface-variant block">{{ details.stockTransfer.destinationBranchName }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-on-surface-variant block">{{ isShortfallReceipt ? 'Previous Status' : 'Total Value' }}</span>
              <span v-if="isShortfallReceipt" class="font-mono font-bold text-on-surface">{{ parsedPayload.previousStatus || details.stockTransfer.status }}</span>
              <span v-else class="font-mono font-bold text-primary">{{ formatCurrency(details.stockTransfer.totalCostValue) }}</span>
            </div>
          </div>

          <!-- Shortfall Receipt Comparison Table -->
          <div v-if="isShortfallReceipt && shortfallItems.length > 0" class="rounded-xl border border-outline-variant/70 overflow-hidden">
            <div class="px-4 py-2.5 bg-surface-container-low border-b border-outline-variant/60 flex items-center justify-between">
              <div class="flex items-center gap-2 text-xs font-bold text-on-surface">
                <Package class="w-4 h-4 text-primary" />
                <span>Shortfall Receipt Breakdown ({{ shortfallItems.length }} item{{ shortfallItems.length === 1 ? '' : 's' }})</span>
              </div>
              <span class="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-800 font-bold">
                {{ discrepancyActionLabel }}
              </span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-surface-container-lowest border-b border-outline-variant/50 text-[10px] font-mono uppercase text-on-surface-variant">
                    <th class="py-2.5 px-3">Product</th>
                    <th class="py-2.5 px-3 text-right">Expected</th>
                    <th class="py-2.5 px-3 text-right">Proposed Receive</th>
                    <th class="py-2.5 px-3 text-right">Shortfall</th>
                    <th class="py-2.5 px-3 text-right">Unit Cost</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline-variant/40">
                  <tr
                    v-for="(item, idx) in shortfallItems"
                    :key="item.productId || idx"
                    :class="Number(item.shortfall || 0) > 0 ? 'bg-amber-500/5' : ''"
                  >
                    <td class="py-2.5 px-3">
                      <div class="font-bold text-on-surface">{{ item.productName }}</div>
                      <div v-if="item.productSku" class="text-[10px] font-mono text-on-surface-variant">SKU: {{ item.productSku }}</div>
                      <div v-if="item.notes" class="text-[10px] text-on-surface-variant italic mt-0.5">{{ item.notes }}</div>
                    </td>
                    <td class="py-2.5 px-3 text-right font-mono font-semibold text-on-surface">{{ item.expectedRemaining }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">{{ item.receivedQuantity }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-black" :class="Number(item.shortfall || 0) > 0 ? 'text-rose-600' : 'text-outline'">
                      {{ item.shortfall }}
                    </td>
                    <td class="py-2.5 px-3 text-right font-mono">{{ formatCurrency(item.unitCost) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Standard Transfer Dispatch Items Table -->
          <div v-else-if="details.stockTransfer.items?.length" class="rounded-xl border border-outline-variant/70 overflow-hidden">
            <div class="px-4 py-2.5 bg-surface-container-low border-b border-outline-variant/60 flex items-center gap-2 text-xs font-bold text-on-surface">
              <Package class="w-4 h-4 text-primary" />
              <span>Products to Transfer ({{ details.stockTransfer.items.length }})</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-surface-container-lowest border-b border-outline-variant/50 text-[10px] font-mono uppercase text-on-surface-variant">
                    <th class="py-2.5 px-3">Product</th>
                    <th class="py-2.5 px-3 text-right">Requested Qty</th>
                    <th class="py-2.5 px-3 text-right">Unit Cost</th>
                    <th class="py-2.5 px-3 text-right">Line Value</th>
                    <th class="py-2.5 px-3">Notes</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline-variant/40">
                  <tr v-for="(item, idx) in details.stockTransfer.items" :key="item.id || idx">
                    <td class="py-2.5 px-3">
                      <div class="font-bold text-on-surface">{{ item.productName }}</div>
                      <div v-if="item.productSku || item.productBarcode" class="text-[10px] font-mono text-on-surface-variant">
                        {{ [item.productSku ? `SKU: ${item.productSku}` : '', item.productBarcode ? `BC: ${item.productBarcode}` : ''].filter(Boolean).join(' • ') }}
                      </div>
                    </td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-on-surface">{{ item.requestedQuantity }}</td>
                    <td class="py-2.5 px-3 text-right font-mono">{{ formatCurrency(item.unitCost) }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-on-surface">{{ formatCurrency(item.totalCost ?? (Number(item.requestedQuantity || 0) * Number(item.unitCost || 0))) }}</td>
                    <td class="py-2.5 px-3 text-on-surface-variant">{{ item.notes || '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 5. STOCK ADJUSTMENT DETAILS + PRODUCT IMPACT -->
        <div v-if="request.actionType === 'STOCK_ADJUSTMENT' && (details?.product || details?.stockAdjustmentContext)" class="space-y-4">
          <div class="rounded-xl border border-outline-variant/70 overflow-hidden">
            <div class="px-4 py-2.5 bg-surface-container-low border-b border-outline-variant/60 flex items-center justify-between">
              <div class="flex items-center gap-2 text-xs font-bold text-on-surface">
                <Package class="w-4 h-4 text-primary" />
                <span>Product & Stock Impact</span>
              </div>
              <span
                v-if="details?.stockAdjustmentContext?.adjustmentType"
                class="px-2 py-0.5 rounded text-[10px] font-mono font-bold"
                :class="isDamagedAdjustment ? 'bg-rose-500/15 text-rose-700' : 'bg-amber-500/15 text-amber-800'"
              >
                {{ details.stockAdjustmentContext.adjustmentType }}
              </span>
            </div>

            <div class="p-4 space-y-4">
              <div v-if="details?.product" class="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-outline-variant/40">
                <div>
                  <h5 class="text-sm font-black text-on-surface">{{ details.product.name }}</h5>
                  <div class="text-[11px] font-mono text-on-surface-variant mt-0.5 flex flex-wrap gap-3">
                    <span v-if="details.product.sku">SKU: {{ details.product.sku }}</span>
                    <span v-if="details.product.barcode">Barcode: {{ details.product.barcode }}</span>
                    <span v-if="details.product.categoryName">Category: {{ details.product.categoryName }}</span>
                    <span v-if="details.product.unitOfMeasure">Unit: {{ details.product.unitOfMeasure }}</span>
                  </div>
                </div>
                <div class="flex gap-4 text-xs">
                  <div>
                    <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Cost Price</span>
                    <span class="font-mono font-bold text-on-surface">{{ formatCurrency(details.stockAdjustmentContext?.costPrice ?? details.product.costPrice ?? details.product.cost) }}</span>
                  </div>
                  <div>
                    <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Selling Price</span>
                    <span class="font-mono font-bold text-on-surface">{{ formatCurrency(details.stockAdjustmentContext?.sellingPrice ?? details.product.sellingPrice ?? details.product.price) }}</span>
                  </div>
                </div>
              </div>

              <div v-if="details?.stockAdjustmentContext" class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant/50">
                  <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Location / Branch</span>
                  <span class="font-bold text-on-surface">{{ details.stockAdjustmentContext.locationName || details.stockAdjustmentContext.branchName || request.branchName || '—' }}</span>
                </div>
                <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant/50">
                  <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Current On-Hand</span>
                  <span class="font-mono font-bold text-on-surface">
                    {{ details.stockAdjustmentContext.currentOnHand ?? '—' }}
                    <span v-if="(details.stockAdjustmentContext.reservedQuantity ?? 0) > 0" class="text-[10px] text-amber-700 block">
                      ({{ details.stockAdjustmentContext.reservedQuantity }} reserved)
                    </span>
                  </span>
                </div>
                <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant/50">
                  <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Adjustment Qty</span>
                  <span
                    class="font-mono font-black"
                    :class="isStockDeduction ? 'text-rose-600' : 'text-emerald-700'"
                  >
                    {{ isStockDeduction ? '-' : '+' }}{{ details.stockAdjustmentContext.quantity ?? '—' }}
                  </span>
                </div>
                <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant/50">
                  <span class="text-[10px] font-mono uppercase text-on-surface-variant block">Stock After Approval</span>
                  <span class="font-mono font-black text-primary">
                    {{ details.stockAdjustmentContext.projectedStockAfter ?? '—' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 6. PAYLOAD SNAPSHOT KEY-VALUE DETAILS (if any extra metadata exists) -->
        <div v-if="extraPayloadEntries.length > 0" class="rounded-xl border border-outline-variant/60 overflow-hidden">
          <div class="px-4 py-2 bg-surface-container-low border-b border-outline-variant/50 text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant">
            Request Snapshot Metadata
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-outline-variant/30 text-xs">
            <div
              v-for="entry in extraPayloadEntries"
              :key="entry.key"
              class="p-2.5 px-4 bg-surface flex items-center justify-between gap-3"
            >
              <span class="text-on-surface-variant font-medium">{{ entry.label }}</span>
              <span class="font-mono font-semibold text-on-surface text-right break-all">{{ entry.value }}</span>
            </div>
          </div>
        </div>

        <!-- 7. AUDIT TRAIL TIMELINE -->
        <div v-if="details?.auditTrail?.length" class="space-y-2">
          <h6 class="text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant">
            Audit Trail
          </h6>
          <div class="space-y-1.5">
            <div
              v-for="entry in details.auditTrail"
              :key="entry.id"
              class="p-2.5 px-3.5 rounded-lg bg-surface-container-low border border-outline-variant/40 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/10 text-primary">{{ entry.action }}</span>
                <span class="font-bold text-on-surface">{{ entry.actorName }}</span>
                <span v-if="entry.notes" class="text-on-surface-variant truncate">{{ entry.notes }}</span>
              </div>
              <span class="text-[11px] font-mono text-on-surface-variant shrink-0">{{ formatDateTime(entry.createdAt) }}</span>
            </div>
          </div>
        </div>
      </template>
    </div>

    <template #footer>
      <router-link
        v-if="request?.actionType === 'PURCHASE_ORDER' && request?.entityId"
        :to="`/purchases/orders/${request.entityId}`"
        @click="onClose"
        class="mr-auto px-3.5 py-2 rounded-lg text-xs font-bold bg-surface-container-high hover:bg-surface-container-highest text-on-surface transition-colors flex items-center gap-1.5 no-underline border border-outline-variant/40"
      >
        <ExternalLink class="w-3.5 h-3.5" />
        <span>Open Full PO Page</span>
      </router-link>

      <button
        type="button"
        @click="onClose"
        class="px-4 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors cursor-pointer border-0"
      >
        Close
      </button>

      <template v-if="canApprove && request?.status === 'PENDING'">
        <button
          type="button"
          @click="$emit('reject', request)"
          class="px-4 py-2 text-xs font-bold rounded-lg bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 border border-rose-500/20 transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <X class="w-3.5 h-3.5" />
          <span>Reject</span>
        </button>

        <button
          type="button"
          @click="$emit('approve', request)"
          class="px-4.5 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer border-0 shadow-xs"
        >
          <CheckCircle2 class="w-3.5 h-3.5" />
          <span>Approve</span>
        </button>
      </template>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Modal from '../common/Modal.vue';
import type {
  MakerCheckerRequest,
  MakerCheckerRequestDetails,
  MakerCheckerSaleItemDetail
} from '../../models/types';
import {
  Info,
  AlertTriangle,
  ShieldAlert,
  Loader2,
  Package,
  ShoppingBag,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
  X
} from 'lucide-vue-next';

const props = defineProps<{
  isOpen: boolean;
  onClose: () => void;
  request: MakerCheckerRequest | null;
  details: MakerCheckerRequestDetails | null;
  isLoading: boolean;
  canApprove: boolean;
  actionLabel: string;
  currencyCode?: string;
}>();

defineEmits<{
  (e: 'approve', req: MakerCheckerRequest): void;
  (e: 'reject', req: MakerCheckerRequest): void;
}>();

const parsedPayload = computed<Record<string, any>>(() => {
  if (props.details?.parsedPayload && Object.keys(props.details.parsedPayload).length > 0) {
    return props.details.parsedPayload;
  }
  if (props.request?.payloadSnapshot) {
    try {
      const parsed = JSON.parse(props.request.payloadSnapshot);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // ignore invalid JSON
    }
  }
  return {};
});

const subtitleText = computed(() => {
  if (!props.request) return '';
  const parts = [props.request.requestNumber];
  if (props.request.branchName) parts.push(props.request.branchName);
  parts.push(formatDateTime(props.request.createdAt));
  return parts.join(' • ');
});

const resolvedReason = computed(() => {
  return (
    props.details?.reason ||
    parsedPayload.value.reason ||
    parsedPayload.value.notes ||
    props.details?.sale?.discountReason ||
    props.details?.stockTransfer?.notes ||
    props.details?.purchaseOrder?.notes ||
    props.request?.description ||
    'No additional reason provided by maker.'
  );
});

const isPoCancellation = computed(() => {
  return String(parsedPayload.value.operation || '').toUpperCase() === 'CANCEL_PURCHASE_ORDER';
});

const isShortfallReceipt = computed(() => {
  return String(parsedPayload.value.operation || '').toUpperCase() === 'CONFIRM_SHORTFALL_RECEIPT';
});

const shortfallItems = computed<any[]>(() => {
  const items = parsedPayload.value.receivedItems;
  return Array.isArray(items) ? items : [];
});

const discrepancyActionLabel = computed(() => {
  const action = String(parsedPayload.value.discrepancyAction || '').toUpperCase();
  switch (action) {
    case 'RETURN_TO_SOURCE': return 'Return Remainder to Source';
    case 'WRITE_OFF_SHRINKAGE': return 'Write Off Shrinkage (Lost / Damaged)';
    case 'KEEP_IN_TRANSIT': return 'Keep Remainder In Transit';
    default: return action || 'Keep In Transit';
  }
});

const isDamagedAdjustment = computed(() => {
  const t = props.details?.stockAdjustmentContext?.adjustmentType || parsedPayload.value.type;
  return String(t || '').toUpperCase() === 'DAMAGED';
});

const isStockDeduction = computed(() => {
  const t = String(props.details?.stockAdjustmentContext?.adjustmentType || parsedPayload.value.type || '').toUpperCase();
  return t === 'DAMAGED' || t === 'ADJUSTMENT';
});

const isSaleItemBelowCost = (item: MakerCheckerSaleItemDetail): boolean => {
  if ((item.profit ?? 0) < 0) return true;
  const cost = Number(item.unitCost ?? item.costPrice ?? 0);
  const price = Number(item.unitPrice ?? 0);
  return cost > 0 && price < cost;
};

const hasBelowCostSale = computed(() => {
  if (props.details?.sale?.isBelowCost) return true;
  if (parsedPayload.value.isBelowCost === true || parsedPayload.value.isBelowCost === 'true') return true;
  return Boolean(props.details?.sale?.items?.some(isSaleItemBelowCost));
});

const getSaleItemTotalDiscount = (item: MakerCheckerSaleItemDetail): number => {
  return (Number(item.discountAmount) || 0) + (Number(item.proratedCartDiscount) || 0);
};

const amountLabel = computed(() => {
  if (!props.request) return 'Amount';
  if (isPoCancellation.value) return 'Unreceived Amount';
  switch (props.request.actionType) {
    case 'SALE_DISCOUNT': return 'Discount Amount';
    case 'STOCK_ADJUSTMENT': return isDamagedAdjustment.value ? 'Financial Loss' : 'Stock Valuation';
    case 'PURCHASE_RETURN': return 'Refund / Credit Value';
    case 'STOCK_TRANSFER': return isShortfallReceipt.value ? 'Receipt Batch Value' : 'Transfer Value';
    default: return 'Request Amount';
  }
});

const actionBadgeClass = computed(() => {
  if (hasBelowCostSale.value || props.request?.actionType === 'SALE_REVERSAL') {
    return 'bg-rose-500/10 text-rose-700 border-rose-500/30';
  }
  if (isPoCancellation.value || isDamagedAdjustment.value) {
    return 'bg-orange-500/10 text-orange-800 border-orange-500/30';
  }
  return 'bg-amber-500/10 text-amber-800 border-amber-500/30';
});

const statusBadgeClass = computed(() => {
  switch (props.request?.status) {
    case 'APPROVED': return 'bg-emerald-500/15 text-emerald-700';
    case 'REJECTED': return 'bg-rose-500/15 text-rose-700';
    case 'CANCELLED': return 'bg-surface-container-high text-on-surface-variant';
    default: return 'bg-amber-500/15 text-amber-800';
  }
});

const HIDDEN_SNAPSHOT_KEYS = new Set([
  'saleId',
  'productId',
  'branchId',
  'locationId',
  'transferId',
  'sourceLocationId',
  'destinationLocationId',
  'customerId',
  'poNumber',
  'transferNumber',
  'operation',
  'reason',
  'notes',
  'type',
  'quantity',
  'costPrice',
  'sellingPrice',
  'valuationAmount',
  'previousStatus',
  'discrepancyAction',
  'totalExpectedRemaining',
  'totalProposedReceived',
  'totalShortfall',
  'receivedItems',
  'sourceLocationName',
  'destinationLocationName',
  'totalCostValue',
  'autoConfirm'
]);

const formatKeyLabel = (key: string): string => {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim();
};

const extraPayloadEntries = computed(() => {
  const payload = parsedPayload.value;
  if (!payload || typeof payload !== 'object') return [];
  return Object.entries(payload)
    .filter(([k, v]) => !HIDDEN_SNAPSHOT_KEYS.has(k) && v !== null && v !== undefined && String(v).trim() !== '')
    .map(([k, v]) => {
      const isMoneyKey = /(amount|total|price|cost|balance|limit|discount|subtotal|cash|tax|expense|valuation)/i.test(k) && !/percent/i.test(k);
      let displayVal = typeof v === 'object' ? JSON.stringify(v) : String(v);
      if (isMoneyKey && typeof v !== 'object' && v !== '' && !Number.isNaN(Number(v))) {
        displayVal = Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
      } else {
        displayVal = formatEmbeddedAmounts(displayVal);
      }
      return {
        key: k,
        label: formatKeyLabel(k),
        value: displayVal
      };
    });
});

const formatCurrency = (amount?: number | string | null): string => {
  const code = props.currencyCode || 'TZS';
  if (amount == null || amount === '') return `${code} 0`;
  const num = Number(amount);
  if (Number.isNaN(num)) return `${code} ${amount}`;
  return `${code} ${num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

const formatEmbeddedAmounts = (text?: string | null): string => {
  if (!text) return '';
  return text.replace(/\b(TZS|USD|EUR)\s+(\d+(?:\.\d+)?)\b/g, (_match, curr, numStr) => {
    const num = Number(numStr);
    if (!Number.isFinite(num)) return `${curr} ${numStr}`;
    const hasDecimal = numStr.includes('.');
    const formatted = num.toLocaleString('en-US', {
      minimumFractionDigits: hasDecimal ? 2 : 0,
      maximumFractionDigits: 2
    });
    return `${curr} ${formatted}`;
  });
};

const formatDateTime = (dateStr?: string): string => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
};
</script>
