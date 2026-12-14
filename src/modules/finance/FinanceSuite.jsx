import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Plus, Printer } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader, StatCard, StatusBadge } from '../../components/ui/CommonUI';
import { formatDateIN, formatINR } from '../../utils/formatters';
import { exportToExcel } from '../../utils/exportUtils';

export function IncomePage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const invoicesAll = useHotelStore((s) => s.invoices);

  const invoices = useMemo(
    () =>
      (activeBranchId === 'ALL' ? invoicesAll : invoicesAll.filter((i) => i.branchId === activeBranchId)).filter(
        (i) => i.status !== 'Cancelled'
      ),
    [invoicesAll, activeBranchId]
  );

  const byCategory = useMemo(() => {
    const map = {};
    invoices.forEach((i) => {
      map[i.billCategory] = (map[i.billCategory] || 0) + i.grandTotal;
    });
    return Object.entries(map);
  }, [invoices]);

  return (
    <div className="space-y-5">
      <PageHeader title="Income & Revenue Ledger" subtitle="Recognized revenue across Room, Restaurant, Room Service, Laundry & Banquet" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {byCategory.map(([cat, total]) => (
          <StatCard key={cat} title={cat} value={formatINR(total, false)} tone="blue" />
        ))}
      </div>
      <DataTable
        data={invoices}
        columns={[
          { key: 'invoiceNumber', label: 'Invoice #' },
          { key: 'invoiceDate', label: 'Date', render: (i) => formatDateIN(i.invoiceDate) },
          { key: 'billCategory', label: 'Income Head' },
          { key: 'guestName', label: 'Guest / Party' },
          { key: 'taxableValue', label: 'Taxable', align: 'right', render: (i) => formatINR(i.taxableValue) },
          { key: 'totalTax', label: 'GST', align: 'right', render: (i) => formatINR(i.totalTax) },
          { key: 'grandTotal', label: 'Total', align: 'right', render: (i) => <span className="font-semibold text-emerald-700">{formatINR(i.grandTotal)}</span> },
        ]}
      />
    </div>
  );
}

export function ExpensesPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const expensesAll = useHotelStore((s) => s.expenses);
  const addExpense = useHotelStore((s) => s.addExpense);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    category: 'Food Purchases', description: '', amount: 0, paymentMode: 'Bank Transfer', supplierName: '',
  });

  const expenses = useMemo(
    () => (activeBranchId === 'ALL' ? expensesAll : expensesAll.filter((e) => e.branchId === activeBranchId)),
    [expensesAll, activeBranchId]
  );

  const handleAdd = (e) => {
    e.preventDefault();
    addExpense({
      branchId: activeBranchId === 'ALL' ? 'br-blr' : activeBranchId,
      ...form,
      amount: Number(form.amount),
    });
    toast.success('Expense voucher recorded!');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expense Management"
        subtitle="Track operational expenses across salaries, utilities, purchases, maintenance & marketing"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> Record Expense
          </button>
        }
      />

      <DataTable
        data={expenses}
        onExportExcel={(rows) => {
          exportToExcel(rows, 'Expenses_Report.xlsx', 'Expenses');
          toast.success('Expenses exported to Excel');
        }}
        columns={[
          { key: 'id', label: 'Voucher #', render: (e) => <span className="font-semibold">{e.id}</span> },
          { key: 'date', label: 'Date', render: (e) => formatDateIN(e.date) },
          { key: 'category', label: 'Category' },
          { key: 'description', label: 'Description' },
          { key: 'paymentMode', label: 'Mode' },
          { key: 'amount', label: 'Amount', align: 'right', render: (e) => <span className="font-semibold text-red-600">{formatINR(e.amount)}</span> },
          { key: 'approvalStatus', label: 'Status', render: (e) => <StatusBadge status={e.approvalStatus === 'Approved' ? 'Paid' : 'Pending'} /> },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Operational Expense" size="sm">
        <form onSubmit={handleAdd} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
              <option>Employee Salaries</option>
              <option>Electricity</option>
              <option>Water</option>
              <option>Internet</option>
              <option>Rent</option>
              <option>Food Purchases</option>
              <option>Housekeeping Supplies</option>
              <option>Maintenance</option>
              <option>Transportation</option>
              <option>Marketing</option>
              <option>Other Expenses</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
            <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹) *</label>
              <input type="number" min="1" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
              <select value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>Bank Transfer</option>
                <option>Cash</option>
                <option>UPI</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Save Expense</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CashRegisterPage() {
  const cashShifts = useHotelStore((s) => s.cashShifts);
  const closeCashShift = useHotelStore((s) => s.closeCashShift);
  const [actualCash, setActualCash] = useState(cashShifts[0]?.expectedClosingCash || 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cash Register & Cashier Shift Closing"
        subtitle="Reconcile opening balance, cash/UPI/card collections, cash expenses & physical closing cash"
        actions={
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg no-print">
            <Printer className="w-4 h-4" /> Print Shift Report
          </button>
        }
      />

      {cashShifts.map((sh) => {
        const variance = Number(actualCash) - sh.expectedClosingCash;
        return (
          <div key={sh.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Shift {sh.id} — {sh.cashierName}</h3>
                <p className="text-xs text-slate-500">Business Date: {formatDateIN(sh.date)}</p>
              </div>
              <StatusBadge status={sh.status === 'Open' ? 'Active' : 'Paid'} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg"><div>Opening Cash</div><div className="text-base font-bold mt-1">{formatINR(sh.openingCash)}</div></div>
              <div className="p-3 bg-emerald-50 rounded-lg"><div>Cash Sales</div><div className="text-base font-bold text-emerald-700 mt-1">{formatINR(sh.cashSales)}</div></div>
              <div className="p-3 bg-blue-50 rounded-lg"><div>UPI & Card Collections</div><div className="text-base font-bold text-blue-700 mt-1">{formatINR(sh.upiCollections + sh.cardCollections)}</div></div>
              <div className="p-3 bg-red-50 rounded-lg"><div>Cash Expenses</div><div className="text-base font-bold text-red-700 mt-1">{formatINR(sh.cashExpenses)}</div></div>
            </div>

            <div className="flex flex-wrap items-end gap-4 pt-2 border-t border-slate-200 text-sm">
              <div>
                <div className="text-xs text-slate-500">Expected Closing Cash</div>
                <div className="text-lg font-bold text-slate-900">{formatINR(sh.expectedClosingCash)}</div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Actual Physical Cash (₹)</label>
                <input
                  type="number"
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  disabled={sh.status === 'Closed'}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg w-40"
                />
              </div>
              <div>
                <div className="text-xs text-slate-500">Shortage / Excess</div>
                <div className={`text-sm font-bold ${variance === 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {variance === 0 ? 'Balanced (₹0)' : formatINR(variance)}
                </div>
              </div>
              {sh.status === 'Open' && (
                <button
                  onClick={() => {
                    closeCashShift(sh.id, actualCash);
                    toast.success(`Shift ${sh.id} closed!`);
                  }}
                  className="ml-auto px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-blue-700 no-print"
                >
                  Close Shift
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AccountsLedgerPage({ mode = 'pl' }) {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const invoicesAll = useHotelStore((s) => s.invoices);
  const expensesAll = useHotelStore((s) => s.expenses);
  const suppliers = useHotelStore((s) => s.suppliers);
  const paymentsAll = useHotelStore((s) => s.payments);

  const invoices = useMemo(
    () => (activeBranchId === 'ALL' ? invoicesAll : invoicesAll.filter((i) => i.branchId === activeBranchId)).filter((i) => i.status !== 'Cancelled'),
    [invoicesAll, activeBranchId]
  );
  const expenses = useMemo(
    () => (activeBranchId === 'ALL' ? expensesAll : expensesAll.filter((e) => e.branchId === activeBranchId)),
    [expensesAll, activeBranchId]
  );

  const totalRecognizedRevenue = invoices.reduce((s, i) => s + i.grandTotal, 0);
  const totalCollectedPayments = paymentsAll.reduce((s, p) => s + p.amount, 0);
  const totalReceivable = invoices.reduce((s, i) => s + (i.balanceDue || 0), 0);
  const totalPayable = suppliers.reduce((s, sup) => s + (sup.outstandingBalance || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalGST = invoices.reduce((s, i) => s + (i.totalTax || 0), 0);
  const netProfit = totalRecognizedRevenue - totalExpenses;

  return (
    <div className="space-y-5">
      <PageHeader
        title={
          mode === 'receivable'
            ? 'Accounts Receivable'
            : mode === 'payable'
            ? 'Accounts Payable'
            : mode === 'tax'
            ? 'GST Tax Summary Report'
            : 'Profit & Loss & General Ledger (Demo)'
        }
        subtitle="Demonstration operational accounting report — not a substitute for statutory GST filing or audited financial statements"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Recognized Revenue" value={formatINR(totalRecognizedRevenue, false)} subtitle="Invoiced gross total" tone="blue" />
        <StatCard title="Collected Payments" value={formatINR(totalCollectedPayments, false)} subtitle="Cash/UPI/Card received" tone="emerald" />
        <StatCard title="Accounts Receivable" value={formatINR(totalReceivable, false)} subtitle="Guest & corporate dues" tone="amber" />
        <StatCard title="Accounts Payable" value={formatINR(totalPayable, false)} subtitle="Supplier outstanding" tone="red" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3 text-sm">
        <h3 className="font-bold text-slate-900 border-b border-slate-200 pb-2">
          Demonstration Financial Summary
        </h3>
        <div className="flex justify-between py-1.5 border-b border-slate-100"><span>Gross Invoiced Revenue</span><strong>{formatINR(totalRecognizedRevenue)}</strong></div>
        <div className="flex justify-between py-1.5 border-b border-slate-100"><span>Collected Output GST (CGST + SGST + IGST)</span><strong>{formatINR(totalGST)}</strong></div>
        <div className="flex justify-between py-1.5 border-b border-slate-100"><span>Total Operational Expenses</span><strong className="text-red-600">-{formatINR(totalExpenses)}</strong></div>
        <div className="flex justify-between py-2 text-base font-bold">
          <span>Estimated Net Operating Profit</span>
          <span className={netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'}>{formatINR(netProfit)}</span>
        </div>
      </div>
    </div>
  );
}

export function DailyClosingPage() {
  const reservations = useHotelStore((s) => s.reservations);
  const invoices = useHotelStore((s) => s.invoices);
  const kitchenOrders = useHotelStore((s) => s.kitchenOrders);
  const [closed, setClosed] = useState(false);

  const unsettledBills = invoices.filter((i) => i.balanceDue > 0 && i.status !== 'Cancelled').length;
  const openKOTs = kitchenOrders.filter((k) => !['Served', 'Cancelled'].includes(k.status)).length;
  const activeStays = reservations.filter((r) => r.status === 'Checked-In').length;

  return (
    <div className="space-y-5">
      <PageHeader title="Night Audit & Daily Business Closing" subtitle="Pre-closing audit checks to prevent duplicate nightly room charges and unsettled folios" />

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-xs max-w-2xl">
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span>Active Checked-In Folios (Nightly Tariff Check)</span>
            <span className="font-bold text-slate-900">{activeStays} active rooms</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-200">
            <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-600" /> Unsettled / Partial Invoices</span>
            <span className="font-bold text-amber-800">{unsettledBills} invoices</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-200">
            <span>Open Restaurant KOT Orders</span>
            <span className="font-bold text-blue-800">{openKOTs} open KOTs</span>
          </div>
        </div>

        <button
          onClick={() => {
            setClosed(true);
            toast.success('Night Audit & Daily Business Closing completed!');
          }}
          disabled={closed}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F172A] text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" /> {closed ? 'Business Day Closed' : 'Complete Night Audit & Close Day'}
        </button>
      </div>
    </div>
  );
}
