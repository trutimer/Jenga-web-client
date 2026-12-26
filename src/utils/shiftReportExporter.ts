import type { ShiftDetail } from '../models/types';
import { formatCurrency } from '../models/mockData';
import { showToast } from '../services/toastService';

export interface ShiftPaymentStatsExport {
  cashAmount: number;
  cardAmount: number;
  mobileAmount: number;
  creditAmount: number;
  total: number;
  cashPct: number;
  cardPct: number;
  mobilePct: number;
  creditPct: number;
}

export interface ShiftCashSummaryExport {
  payIns: number;
  payOuts: number;
  cashDrops: number;
  payInCount: number;
  payOutCount: number;
}

export interface ShiftExpectedCashBreakdownExport {
  opening: number;
  cashSales: number;
  debtCash: number;
  payIns: number;
  payOuts: number;
  cashDrops: number;
  supplierCash: number;
  expectedCash: number;
}

export interface ShiftReportExportContext {
  detail: ShiftDetail;
  storeName: string;
  storeTin?: string;
  branchAddress?: string;
  branchPhone?: string;
  branchEmail?: string;
  generatedBy: string;
  currency?: 'TZS' | 'USD' | 'EUR';
  paymentStats: ShiftPaymentStatsExport;
  cashSummary: ShiftCashSummaryExport;
  expectedCashBreakdown: ShiftExpectedCashBreakdownExport;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return 'N/A';
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(iso));
  } catch {
    return String(iso);
  }
}

function formatTime(iso?: string | null): string {
  if (!iso) return 'N/A';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return String(iso);
  }
}

function formatMoney(amount: number | undefined | null, currency?: 'TZS' | 'USD' | 'EUR'): string {
  return formatCurrency(Number(amount) || 0, currency);
}

function getSaleStatusLabel(sale: any): string {
  if (sale?.hasPendingReversal || sale?.status === 'PENDING_APPROVAL') {
    return sale?.pendingReversalStage === 'CASHIER_APPROVAL'
      ? 'PENDING CASHIER'
      : 'PENDING APPROVAL';
  }
  const status = String(sale?.status || 'PAID').toUpperCase();
  return status === 'VOID' ? 'REVERSED' : status;
}

function formatSaleItemsSummary(sale: any): string {
  const items = Array.isArray(sale?.items) ? sale.items : [];
  if (items.length === 0) return '0 items';
  const summary = items
    .map((item: any) => `${item.productName || 'Product Item'} x${Number(item.quantity) || 1}`)
    .join(', ');
  return `${items.length} item${items.length === 1 ? '' : 's'} (${summary})`;
}

function buildShiftMeta(ctx: ShiftReportExportContext) {
  const { detail } = ctx;
  const shift = detail.shift;
  const summary = detail.summary;
  const status = String(shift?.status || summary?.status || 'OPEN').toUpperCase();
  const isClosed = status === 'CLOSED';
  const branchName = summary?.branchName || shift?.branchName || 'N/A';
  const cashierName = summary?.cashierName || shift?.cashierName || 'N/A';
  const shortShiftId = shift?.id ? `#${shift.id.substring(0, 8).toUpperCase()}` : 'N/A';
  const actualCash = summary?.actualCash ?? shift?.actualCash;
  const discrepancy = Number(summary?.totalDiscrepancy ?? shift?.discrepancy ?? 0);
  const discrepancyStatus =
    discrepancy === 0 ? 'Balanced' : discrepancy < 0 ? 'Shortage' : 'Overage';
  const debtCollections = detail.customerPayments || [];
  const totalDebtCollected = debtCollections.reduce(
    (sum, cp) => sum + (Number(cp.amount) || 0),
    0
  );
  const cashToDrawerDebt = Number(summary?.customerCashPayments) || 0;
  const sales = detail.sales || [];
  const cashMovements = detail.cashMovements || [];

  return {
    shift,
    summary,
    status,
    isClosed,
    branchName,
    cashierName,
    shortShiftId,
    actualCash,
    discrepancy,
    discrepancyStatus,
    debtCollections,
    totalDebtCollected,
    cashToDrawerDebt,
    sales,
    cashMovements,
    fileBase: `JENGA-SHIFT-REPORT-${shortShiftId.replace('#', '')}-${new Date().toISOString().split('T')[0]}`
  };
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportShiftToCSV(ctx: ShiftReportExportContext): void {
  const m = buildShiftMeta(ctx);
  const c = ctx.currency;
  const lines: (string | number)[][] = [];

  lines.push(['SHIFT DETAIL REPORT']);
  lines.push(['Store Name', ctx.storeName]);
  lines.push(['Branch', m.branchName]);
  lines.push(['Cashier', m.cashierName]);
  lines.push(['Shift ID', m.shift?.id || 'N/A']);
  lines.push(['Status', m.status]);
  if (m.shift?.terminalId) lines.push(['Terminal ID', m.shift.terminalId]);
  lines.push(['Opened At', formatDateTime(m.shift?.openedAt || m.summary?.openedAt)]);
  lines.push(['Closed At', m.shift?.closedAt ? formatDateTime(m.shift.closedAt) : 'Still Active']);
  if (m.shift?.notes) lines.push(['Shift Notes', m.shift.notes]);
  lines.push(['Generated By', ctx.generatedBy]);
  lines.push(['Generated At', new Date().toLocaleString()]);
  lines.push([]);

  lines.push(['SHIFT SUMMARY & METRICS']);
  lines.push(['Metric', 'Value']);
  lines.push(['Opening Cash', formatMoney(m.summary.openingCash, c)]);
  lines.push([`Total Sales (${m.summary.totalTransactions} sales)`, formatMoney(m.summary.totalSales, c)]);
  lines.push(['Gross Profit', formatMoney(m.summary.grossProfit, c)]);
  lines.push(['Expected Cash', formatMoney(m.summary.expectedCash, c)]);
  lines.push([`Pay Ins (${ctx.cashSummary.payInCount})`, `+${formatMoney(ctx.cashSummary.payIns, c)}`]);
  lines.push([`Pay Outs (${ctx.cashSummary.payOutCount})`, `-${formatMoney(ctx.cashSummary.payOuts, c)}`]);
  if (ctx.cashSummary.cashDrops > 0) {
    lines.push(['Cash Drops', `-${formatMoney(ctx.cashSummary.cashDrops, c)}`]);
  }
  lines.push(['Debt Cash to Drawer', `+${formatMoney(m.cashToDrawerDebt, c)}`]);
  if (m.isClosed || m.actualCash != null) {
    lines.push(['Actual Cash', m.actualCash != null ? formatMoney(m.actualCash, c) : '-']);
    lines.push([`Discrepancy (${m.discrepancyStatus})`, formatMoney(m.discrepancy, c)]);
  }
  lines.push([]);

  lines.push(['EXPECTED CASH BREAKDOWN']);
  lines.push(['Component', 'Amount']);
  lines.push(['Opening Cash', formatMoney(ctx.expectedCashBreakdown.opening, c)]);
  lines.push(['Cash Sales', `+${formatMoney(ctx.expectedCashBreakdown.cashSales, c)}`]);
  lines.push(['Customer Debt Collections (Cash)', `+${formatMoney(ctx.expectedCashBreakdown.debtCash, c)}`]);
  lines.push(['Pay Ins', `+${formatMoney(ctx.expectedCashBreakdown.payIns, c)}`]);
  lines.push(['Pay Outs', `-${formatMoney(ctx.expectedCashBreakdown.payOuts, c)}`]);
  if (ctx.expectedCashBreakdown.cashDrops > 0) {
    lines.push(['Cash Drops', `-${formatMoney(ctx.expectedCashBreakdown.cashDrops, c)}`]);
  }
  if (ctx.expectedCashBreakdown.supplierCash > 0) {
    lines.push(['Supplier Cash Payments', `-${formatMoney(ctx.expectedCashBreakdown.supplierCash, c)}`]);
  }
  lines.push(['Expected Cash', formatMoney(ctx.expectedCashBreakdown.expectedCash, c)]);
  lines.push([]);

  lines.push(['PAYMENT METHODS BREAKDOWN']);
  lines.push(['Payment Method', 'Amount', 'Share']);
  lines.push(['Cash Sales', formatMoney(ctx.paymentStats.cashAmount, c), `${ctx.paymentStats.cashPct.toFixed(1)}%`]);
  lines.push(['Card / Bank', formatMoney(ctx.paymentStats.cardAmount, c), `${ctx.paymentStats.cardPct.toFixed(1)}%`]);
  lines.push(['Mobile Money', formatMoney(ctx.paymentStats.mobileAmount, c), `${ctx.paymentStats.mobilePct.toFixed(1)}%`]);
  lines.push(['On Credit', formatMoney(ctx.paymentStats.creditAmount, c), `${ctx.paymentStats.creditPct.toFixed(1)}%`]);
  lines.push([]);

  lines.push(['SHIFT SALES REPORT']);
  lines.push(['Time', 'Receipt #', 'Items', 'Payment Method', 'Status', 'Grand Total']);
  if (m.sales.length === 0) {
    lines.push(['No sales recorded for this shift.']);
  } else {
    for (const sale of m.sales) {
      lines.push([
        formatDateTime(sale.createdAt),
        `#${String(sale.id || '').substring(0, 8).toUpperCase()}`,
        formatSaleItemsSummary(sale),
        sale.paymentMethod || 'N/A',
        getSaleStatusLabel(sale),
        formatMoney(sale.totalAmount, c)
      ]);
    }
  }
  lines.push([]);

  lines.push(['CUSTOMER DEBT COLLECTIONS']);
  lines.push(['Date & Time', 'Payment #', 'Customer', 'Payment Method', 'Amount']);
  if (m.debtCollections.length === 0) {
    lines.push(['No customer debt collections recorded for this shift.']);
  } else {
    for (const cp of m.debtCollections) {
      lines.push([
        formatDateTime(cp.paymentDate),
        cp.paymentNumber || '-',
        cp.customerName || 'Customer',
        cp.paymentMethod || 'N/A',
        `+${formatMoney(cp.amount, c)}`
      ]);
    }
    lines.push(['Total Debt Collections', '', '', `Cash to Drawer: +${formatMoney(m.cashToDrawerDebt, c)}`, `+${formatMoney(m.totalDebtCollected, c)}`]);
  }
  lines.push([]);

  lines.push(['SHIFT CASH MOVEMENTS AUDIT LOG']);
  lines.push(['Date & Time', 'Type', 'Reason', 'Amount']);
  if (m.cashMovements.length === 0) {
    lines.push(['No cash movements recorded for this shift.']);
  } else {
    for (const mv of m.cashMovements) {
      const isPositive = mv.type === 'CASH_IN' || mv.type === 'PAY_IN';
      lines.push([
        formatDateTime(mv.createdAt),
        mv.type,
        mv.reason || '-',
        `${isPositive ? '+' : '-'}${formatMoney(mv.amount, c)}`
      ]);
    }
  }

  const csvBody = lines
    .map(row => row.map(val => `"${String(val ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${m.fileBase}.csv`);
}

export function exportShiftToExcelHtml(ctx: ShiftReportExportContext): void {
  const m = buildShiftMeta(ctx);
  const c = ctx.currency;

  const kpiCards: { label: string; value: string }[] = [
    { label: 'Opening Cash', value: formatMoney(m.summary.openingCash, c) },
    { label: `Total Sales (${m.summary.totalTransactions})`, value: formatMoney(m.summary.totalSales, c) },
    { label: 'Gross Profit', value: formatMoney(m.summary.grossProfit, c) },
    { label: 'Expected Cash', value: formatMoney(m.summary.expectedCash, c) },
    { label: `Pay Ins (${ctx.cashSummary.payInCount})`, value: `+${formatMoney(ctx.cashSummary.payIns, c)}` },
    { label: `Pay Outs (${ctx.cashSummary.payOutCount})`, value: `-${formatMoney(ctx.cashSummary.payOuts, c)}` },
  ];
  if (m.isClosed || m.actualCash != null) {
    kpiCards.push({ label: 'Actual Cash', value: m.actualCash != null ? formatMoney(m.actualCash, c) : '-' });
    kpiCards.push({ label: `Discrepancy (${m.discrepancyStatus})`, value: formatMoney(m.discrepancy, c) });
  }

  const salesRowsHtml = m.sales.length === 0
    ? `<tr><td colspan="6" style="padding: 10px; text-align: center; color: #64748b; font-style: italic; border: 1px solid #e2e8f0;">No sales recorded for this shift.</td></tr>`
    : m.sales.map((sale: any, idx: number) => `
      <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px;">${escapeHtml(formatDateTime(sale.createdAt))}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px; font-family: monospace; font-weight: bold;">#${escapeHtml(String(sale.id || '').substring(0, 8).toUpperCase())}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px;">${escapeHtml(formatSaleItemsSummary(sale))}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px;">${escapeHtml(sale.paymentMethod || 'N/A')}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px; font-weight: bold;">${escapeHtml(getSaleStatusLabel(sale))}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px; font-family: monospace; font-weight: bold; text-align: right;">${escapeHtml(formatMoney(sale.totalAmount, c))}</td>
      </tr>
    `).join('');

  const debtRowsHtml = m.debtCollections.length === 0
    ? `<tr><td colspan="5" style="padding: 10px; text-align: center; color: #64748b; font-style: italic; border: 1px solid #e2e8f0;">No customer debt collections recorded for this shift.</td></tr>`
    : m.debtCollections.map((cp: any, idx: number) => `
      <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px;">${escapeHtml(formatDateTime(cp.paymentDate))}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px; font-family: monospace; font-weight: bold;">${escapeHtml(cp.paymentNumber || '-')}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px;">${escapeHtml(cp.customerName || 'Customer')}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px;">${escapeHtml(cp.paymentMethod || 'N/A')}</td>
        <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px; font-family: monospace; font-weight: bold; text-align: right; color: #059669;">+${escapeHtml(formatMoney(cp.amount, c))}</td>
      </tr>
    `).join('');

  const movementRowsHtml = m.cashMovements.length === 0
    ? `<tr><td colspan="4" style="padding: 10px; text-align: center; color: #64748b; font-style: italic; border: 1px solid #e2e8f0;">No cash movements recorded for this shift.</td></tr>`
    : m.cashMovements.map((mv: any, idx: number) => {
      const isPositive = mv.type === 'CASH_IN' || mv.type === 'PAY_IN';
      return `
        <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
          <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px;">${escapeHtml(formatDateTime(mv.createdAt))}</td>
          <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px; font-weight: bold;">${escapeHtml(mv.type)}</td>
          <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px;">${escapeHtml(mv.reason || '-')}</td>
          <td style="border: 1px solid #e2e8f0; padding: 7px; font-size: 10px; font-family: monospace; font-weight: bold; text-align: right; color: ${isPositive ? '#059669' : '#d97706'};">${isPositive ? '+' : '-'}${escapeHtml(formatMoney(mv.amount, c))}</td>
        </tr>
      `;
    }).join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <style>body { font-family: sans-serif; color: #0f172a; }</style>
    </head>
    <body>
      <table style="border: none;">
        <tr><td colspan="6" style="font-size: 18px; font-weight: bold; color: #F4511E;">${escapeHtml(ctx.storeName)}</td></tr>
        <tr><td colspan="6" style="font-size: 11px; color: #475569;">
          Branch: ${escapeHtml(m.branchName)}${ctx.storeTin ? ` | TIN: ${escapeHtml(ctx.storeTin)}` : ''}${ctx.branchPhone ? ` | Tel: ${escapeHtml(ctx.branchPhone)}` : ''}
        </td></tr>
        <tr><td colspan="6" style="font-size: 14px; font-weight: bold; padding-top: 8px;">Shift Detail Report (${escapeHtml(m.shortShiftId)} - ${escapeHtml(m.status)})</td></tr>
        <tr><td colspan="6" style="font-size: 10px; color: #475569;">
          Cashier: ${escapeHtml(m.cashierName)} | Opened: ${escapeHtml(formatDateTime(m.shift?.openedAt || m.summary?.openedAt))} | Closed: ${escapeHtml(m.shift?.closedAt ? formatDateTime(m.shift.closedAt) : 'Still Active')}
        </td></tr>
        ${m.shift?.terminalId ? `<tr><td colspan="6" style="font-size: 10px; color: #64748b;">Terminal: ${escapeHtml(m.shift.terminalId)}</td></tr>` : ''}
        ${m.shift?.notes ? `<tr><td colspan="6" style="font-size: 10px; color: #64748b;">Notes: ${escapeHtml(m.shift.notes)}</td></tr>` : ''}
      </table>

      <br>
      <table style="border-collapse: collapse; width: 100%;">
        <tr><th colspan="2" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 11px;">SHIFT METRICS &amp; RECONCILIATION</th></tr>
        ${kpiCards.map(k => `
          <tr>
            <td style="border: 1px solid #e2e8f0; padding: 6px 8px; font-size: 10px; font-weight: bold; color: #475569;">${escapeHtml(k.label)}</td>
            <td style="border: 1px solid #e2e8f0; padding: 6px 8px; font-size: 11px; font-family: monospace; font-weight: bold; text-align: right;">${escapeHtml(k.value)}</td>
          </tr>
        `).join('')}
      </table>

      <br>
      <table style="border-collapse: collapse; width: 100%;">
        <tr><th colspan="3" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 11px;">PAYMENT METHODS BREAKDOWN</th></tr>
        <tr>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Method</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: right;">Amount</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: right;">Share</th>
        </tr>
        <tr><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px;">Cash Sales</td><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px; font-family: monospace; text-align: right;">${escapeHtml(formatMoney(ctx.paymentStats.cashAmount, c))}</td><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px; text-align: right;">${ctx.paymentStats.cashPct.toFixed(1)}%</td></tr>
        <tr><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px;">Card / Bank</td><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px; font-family: monospace; text-align: right;">${escapeHtml(formatMoney(ctx.paymentStats.cardAmount, c))}</td><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px; text-align: right;">${ctx.paymentStats.cardPct.toFixed(1)}%</td></tr>
        <tr><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px;">Mobile Money</td><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px; font-family: monospace; text-align: right;">${escapeHtml(formatMoney(ctx.paymentStats.mobileAmount, c))}</td><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px; text-align: right;">${ctx.paymentStats.mobilePct.toFixed(1)}%</td></tr>
        <tr><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px;">On Credit</td><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px; font-family: monospace; text-align: right;">${escapeHtml(formatMoney(ctx.paymentStats.creditAmount, c))}</td><td style="border: 1px solid #e2e8f0; padding: 6px; font-size: 10px; text-align: right;">${ctx.paymentStats.creditPct.toFixed(1)}%</td></tr>
      </table>

      <br>
      <table style="border-collapse: collapse; width: 100%;">
        <tr><th colspan="6" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 11px;">SHIFT SALES REPORT (${m.sales.length})</th></tr>
        <tr>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Time</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Receipt #</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Items</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Payment</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Status</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: right;">Grand Total</th>
        </tr>
        ${salesRowsHtml}
      </table>

      <br>
      <table style="border-collapse: collapse; width: 100%;">
        <tr><th colspan="5" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 11px;">CUSTOMER DEBT COLLECTIONS (Cash to Drawer: +${escapeHtml(formatMoney(m.cashToDrawerDebt, c))})</th></tr>
        <tr>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Date &amp; Time</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Payment #</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Customer</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Payment Method</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: right;">Amount</th>
        </tr>
        ${debtRowsHtml}
      </table>

      <br>
      <table style="border-collapse: collapse; width: 100%;">
        <tr><th colspan="4" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 11px;">SHIFT CASH MOVEMENTS AUDIT LOG (${m.cashMovements.length})</th></tr>
        <tr>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Date &amp; Time</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Type</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: left;">Reason</th>
          <th style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; text-align: right;">Amount</th>
        </tr>
        ${movementRowsHtml}
      </table>

      <br>
      <span style="font-size: 9px; color: #64748b;">Generated by ${escapeHtml(ctx.generatedBy)} on ${escapeHtml(new Date().toLocaleString())}</span>
    </body>
    </html>
  `;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  triggerDownload(blob, `${m.fileBase}.xls`);
}

export function exportShiftToPDF(ctx: ShiftReportExportContext): void {
  const m = buildShiftMeta(ctx);
  const c = ctx.currency;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const discrepancyClass =
    m.discrepancy === 0 ? 'text-emerald' : m.discrepancy < 0 ? 'text-rose' : 'text-amber';

  const kpis: { label: string; value: string; sub?: string; valueClass?: string }[] = [
    { label: 'Opening Cash', value: formatMoney(m.summary.openingCash, c) },
    { label: 'Total Sales', value: formatMoney(m.summary.totalSales, c), sub: `${m.summary.totalTransactions} sales`, valueClass: 'text-primary' },
    { label: 'Gross Profit', value: formatMoney(m.summary.grossProfit, c), valueClass: 'text-emerald' },
    {
      label: 'Expected Cash',
      value: formatMoney(m.summary.expectedCash, c),
      sub: m.cashToDrawerDebt > 0 ? `+${formatMoney(m.cashToDrawerDebt, c)} Debt Cash` : undefined
    },
    { label: 'Pay Ins', value: `+${formatMoney(ctx.cashSummary.payIns, c)}`, sub: `${ctx.cashSummary.payInCount} entries`, valueClass: 'text-emerald' },
    { label: 'Pay Outs', value: `-${formatMoney(ctx.cashSummary.payOuts, c)}`, sub: `${ctx.cashSummary.payOutCount} entries`, valueClass: 'text-rose' }
  ];

  if (m.isClosed || m.actualCash != null) {
    kpis.push({
      label: 'Actual Cash',
      value: m.actualCash != null ? formatMoney(m.actualCash, c) : '-'
    });
    kpis.push({
      label: 'Discrepancy',
      value: formatMoney(m.discrepancy, c),
      sub: m.discrepancyStatus,
      valueClass: discrepancyClass
    });
  }

  const salesRowsHtml = m.sales.length === 0
    ? `<tr><td colspan="6" class="empty-cell">No sales recorded for this shift.</td></tr>`
    : m.sales.map((sale: any) => {
      const isVoid = String(sale.status || '').toUpperCase() === 'VOID';
      return `
        <tr>
          <td class="mono">${escapeHtml(formatTime(sale.createdAt))}</td>
          <td class="mono font-bold">#${escapeHtml(String(sale.id || '').substring(0, 8).toUpperCase())}</td>
          <td>${escapeHtml(formatSaleItemsSummary(sale))}</td>
          <td>${escapeHtml(sale.paymentMethod || 'N/A')}</td>
          <td><span class="pill">${escapeHtml(getSaleStatusLabel(sale))}</span></td>
          <td class="mono font-bold text-right ${isVoid ? 'strike' : 'text-primary'}">${escapeHtml(formatMoney(sale.totalAmount, c))}</td>
        </tr>
      `;
    }).join('');

  const debtRowsHtml = m.debtCollections.length === 0
    ? `<tr><td colspan="5" class="empty-cell">No customer debt collections recorded for this shift.</td></tr>`
    : m.debtCollections.map((cp: any) => `
      <tr>
        <td class="mono">${escapeHtml(formatDateTime(cp.paymentDate))}</td>
        <td class="mono font-bold">${escapeHtml(cp.paymentNumber || '-')}</td>
        <td>${escapeHtml(cp.customerName || 'Customer')}</td>
        <td><span class="pill">${escapeHtml(cp.paymentMethod || 'N/A')}</span></td>
        <td class="mono font-bold text-right text-emerald">+${escapeHtml(formatMoney(cp.amount, c))}</td>
      </tr>
    `).join('');

  const movementRowsHtml = m.cashMovements.length === 0
    ? `<tr><td colspan="4" class="empty-cell">No cash movements recorded for this shift.</td></tr>`
    : m.cashMovements.map((mv: any) => {
      const isPositive = mv.type === 'CASH_IN' || mv.type === 'PAY_IN';
      return `
        <tr>
          <td class="mono">${escapeHtml(formatDateTime(mv.createdAt))}</td>
          <td><span class="pill">${escapeHtml(mv.type)}</span></td>
          <td>${escapeHtml(mv.reason || '-')}</td>
          <td class="mono font-bold text-right ${isPositive ? 'text-emerald' : 'text-amber'}">${isPositive ? '+' : '-'}${escapeHtml(formatMoney(mv.amount, c))}</td>
        </tr>
      `;
    }).join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Shift Report ${escapeHtml(m.shortShiftId)}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 0;
            font-size: 10.5px;
            line-height: 1.45;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .header-container {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 12px;
            margin-bottom: 14px;
          }
          .store-name { font-weight: 900; font-size: 18px; color: #F4511E; letter-spacing: -0.4px; }
          .sub-info { font-size: 9.5px; color: #475569; margin-top: 3px; }
          .branch-block { text-align: right; font-size: 9.5px; color: #475569; }
          .title-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 10px 12px;
          }
          .report-title { font-size: 15px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 0.2px; }
          .meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px 16px; font-size: 10px; color: #334155; margin-top: 6px; }
          .status-badge {
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
            border: 1px solid ${m.isClosed ? '#cbd5e1' : '#6ee7b7'};
            background: ${m.isClosed ? '#f1f5f9' : '#d1fae5'};
            color: ${m.isClosed ? '#334155' : '#065f46'};
          }
          .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-bottom: 14px;
          }
          .kpi-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 8px 10px;
          }
          .kpi-label { font-size: 8.5px; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.4px; }
          .kpi-value { font-size: 12px; font-weight: 800; font-family: monospace; margin-top: 3px; color: #0f172a; }
          .kpi-sub { font-size: 8.5px; color: #64748b; margin-top: 2px; font-weight: 600; }
          .split-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; }
          .panel { border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
          .panel-head { background: #f1f5f9; padding: 7px 10px; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #334155; border-bottom: 1px solid #cbd5e1; display: flex; justify-content: space-between; }
          .section { margin-bottom: 14px; break-inside: avoid; }
          table { width: 100%; border-collapse: collapse; }
          th { background: #f8fafc; text-align: left; font-weight: 800; color: #475569; border-bottom: 1px solid #cbd5e1; padding: 6px 8px; font-size: 8.5px; text-transform: uppercase; }
          td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; font-size: 9.5px; color: #1e293b; vertical-align: top; }
          tr:last-child td { border-bottom: none; }
          .mono { font-family: monospace; }
          .font-bold { font-weight: 700; }
          .text-right { text-align: right; }
          .text-primary { color: #F4511E; }
          .text-emerald { color: #059669; }
          .text-rose { color: #dc2626; }
          .text-amber { color: #d97706; }
          .strike { text-decoration: line-through; opacity: 0.55; }
          .empty-cell { text-align: center; color: #64748b; font-style: italic; padding: 12px; }
          .pill { display: inline-block; padding: 1px 6px; border-radius: 999px; background: #f1f5f9; font-size: 8.5px; font-weight: 700; text-transform: uppercase; }
          .notes-box { margin-bottom: 12px; padding: 8px 10px; border-radius: 8px; border: 1px solid #e2e8f0; background: #fffbeb; font-size: 9.5px; color: #78350f; }
          .footer { margin-top: 14px; border-top: 1px solid #e2e8f0; padding-top: 6px; font-size: 8.5px; color: #94a3b8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header-container">
          <div>
            <div class="store-name">${escapeHtml(ctx.storeName)}</div>
            <div class="sub-info">
              ${ctx.storeTin ? `TIN: ${escapeHtml(ctx.storeTin)}` : ''}
              ${ctx.storeTin && ctx.branchPhone ? ' &bull; ' : ''}
              ${ctx.branchPhone ? `Tel: ${escapeHtml(ctx.branchPhone)}` : ''}
            </div>
          </div>
          <div class="branch-block">
            <strong>Branch: ${escapeHtml(m.branchName)}</strong><br>
            ${ctx.branchAddress ? `${escapeHtml(ctx.branchAddress)}<br>` : ''}
            ${ctx.branchEmail ? escapeHtml(ctx.branchEmail) : ''}
          </div>
        </div>

        <div class="title-row">
          <div style="flex: 1;">
            <h1 class="report-title">Shift Detail Report &bull; ${escapeHtml(m.shortShiftId)}</h1>
            <div class="meta-grid">
              <div><strong>Cashier:</strong> ${escapeHtml(m.cashierName)}</div>
              <div><strong>Branch:</strong> ${escapeHtml(m.branchName)}</div>
              <div><strong>Opened:</strong> ${escapeHtml(formatDateTime(m.shift?.openedAt || m.summary?.openedAt))}</div>
              <div><strong>Closed:</strong> ${escapeHtml(m.shift?.closedAt ? formatDateTime(m.shift.closedAt) : 'Still Active')}</div>
              ${m.shift?.terminalId ? `<div><strong>Terminal:</strong> ${escapeHtml(m.shift.terminalId)}</div>` : ''}
              <div><strong>Shift ID:</strong> <span class="mono">${escapeHtml(m.shift?.id || 'N/A')}</span></div>
            </div>
          </div>
          <span class="status-badge">${escapeHtml(m.status)}</span>
        </div>

        ${m.shift?.notes ? `<div class="notes-box"><strong>Shift Notes:</strong> ${escapeHtml(m.shift.notes)}</div>` : ''}

        <div class="kpi-grid">
          ${kpis.map(k => `
            <div class="kpi-card">
              <div class="kpi-label">${escapeHtml(k.label)}</div>
              <div class="kpi-value ${k.valueClass || ''}">${escapeHtml(k.value)}</div>
              ${k.sub ? `<div class="kpi-sub">${escapeHtml(k.sub)}</div>` : ''}
            </div>
          `).join('')}
        </div>

        <div class="split-grid">
          <div class="panel">
            <div class="panel-head"><span>Payment Breakdown</span></div>
            <table>
              <tr><td>Cash Sales</td><td class="mono font-bold text-right">${escapeHtml(formatMoney(ctx.paymentStats.cashAmount, c))}</td><td class="mono text-right">${ctx.paymentStats.cashPct.toFixed(1)}%</td></tr>
              <tr><td>Card / Bank</td><td class="mono font-bold text-right">${escapeHtml(formatMoney(ctx.paymentStats.cardAmount, c))}</td><td class="mono text-right">${ctx.paymentStats.cardPct.toFixed(1)}%</td></tr>
              <tr><td>Mobile Money</td><td class="mono font-bold text-right">${escapeHtml(formatMoney(ctx.paymentStats.mobileAmount, c))}</td><td class="mono text-right">${ctx.paymentStats.mobilePct.toFixed(1)}%</td></tr>
              <tr><td>On Credit</td><td class="mono font-bold text-right">${escapeHtml(formatMoney(ctx.paymentStats.creditAmount, c))}</td><td class="mono text-right">${ctx.paymentStats.creditPct.toFixed(1)}%</td></tr>
            </table>
          </div>

          <div class="panel">
            <div class="panel-head"><span>Expected Cash Formula</span></div>
            <table>
              <tr><td>Opening Cash</td><td class="mono font-bold text-right">${escapeHtml(formatMoney(ctx.expectedCashBreakdown.opening, c))}</td></tr>
              <tr><td>Cash Sales</td><td class="mono font-bold text-right text-emerald">+${escapeHtml(formatMoney(ctx.expectedCashBreakdown.cashSales, c))}</td></tr>
              <tr><td>Debt Collections (Cash)</td><td class="mono font-bold text-right text-emerald">+${escapeHtml(formatMoney(ctx.expectedCashBreakdown.debtCash, c))}</td></tr>
              <tr><td>Pay Ins</td><td class="mono font-bold text-right text-emerald">+${escapeHtml(formatMoney(ctx.expectedCashBreakdown.payIns, c))}</td></tr>
              <tr><td>Pay Outs</td><td class="mono font-bold text-right text-rose">-${escapeHtml(formatMoney(ctx.expectedCashBreakdown.payOuts, c))}</td></tr>
              ${ctx.expectedCashBreakdown.cashDrops > 0 ? `<tr><td>Cash Drops</td><td class="mono font-bold text-right text-rose">-${escapeHtml(formatMoney(ctx.expectedCashBreakdown.cashDrops, c))}</td></tr>` : ''}
              ${ctx.expectedCashBreakdown.supplierCash > 0 ? `<tr><td>Supplier Cash Payments</td><td class="mono font-bold text-right text-rose">-${escapeHtml(formatMoney(ctx.expectedCashBreakdown.supplierCash, c))}</td></tr>` : ''}
              <tr><td><strong>Expected Cash</strong></td><td class="mono font-bold text-right text-primary">${escapeHtml(formatMoney(ctx.expectedCashBreakdown.expectedCash, c))}</td></tr>
            </table>
          </div>
        </div>

        <div class="panel section">
          <div class="panel-head">
            <span>Shift Sales Report</span>
            <span>${m.sales.length} transaction${m.sales.length === 1 ? '' : 's'}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Receipt #</th>
                <th>Items</th>
                <th>Payment</th>
                <th>Status</th>
                <th class="text-right">Grand Total</th>
              </tr>
            </thead>
            <tbody>${salesRowsHtml}</tbody>
          </table>
        </div>

        <div class="panel section">
          <div class="panel-head">
            <span>Customer Debt Collections</span>
            <span class="text-emerald">Cash to Drawer: +${escapeHtml(formatMoney(m.cashToDrawerDebt, c))}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Payment #</th>
                <th>Customer</th>
                <th>Payment Method</th>
                <th class="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>${debtRowsHtml}</tbody>
          </table>
        </div>

        <div class="panel section">
          <div class="panel-head">
            <span>Shift Cash Movements Audit Log</span>
            <span>${m.cashMovements.length} movement${m.cashMovements.length === 1 ? '' : 's'}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Type</th>
                <th>Reason</th>
                <th class="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>${movementRowsHtml}</tbody>
          </table>
        </div>

        <div class="footer">
          <span>${escapeHtml(ctx.storeName)} (${escapeHtml(m.branchName)}) &bull; Shift ${escapeHtml(m.shortShiftId)}</span>
          <span>Generated by ${escapeHtml(ctx.generatedBy)} on ${escapeHtml(new Date().toLocaleString())}</span>
        </div>
      </body>
    </html>
  `;

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    showToast('Failed to initialize PDF print preview.', 'error');
    document.body.removeChild(iframe);
    return;
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  setTimeout(() => {
    try {
      if (iframe.contentWindow) {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      }
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 500);
    }
  }, 300);
}
