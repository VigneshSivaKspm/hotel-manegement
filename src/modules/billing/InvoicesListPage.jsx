import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CreditCard, Download, XCircle } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatDateIN, formatINR } from '../../utils/formatters';
import { downloadInvoicePDF, exportToExcel } from '../../utils/exportUtils';

export default function InvoicesListPage({ mode = 'all' }) {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const invoicesAll = useHotelStore((s) => s.invoices);
  const settings = useHotelStore((s) => s.settings);
  const recordPayment = useHotelStore((s) => s.recordPayment);
  const cancelInvoice = useHotelStore((s) => s.cancelInvoice);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [payModalInv, setPayModalInv] = useState(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('UPI');
  const [cancelInv, setCancelInv] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const invoices = useMemo(() => {
    let list = activeBranchId === 'ALL' ? invoicesAll : invoicesAll.filter((i) => i.branchId === activeBranchId);
    if (mode === 'credit') list = list.filter((i) => i.balanceDue > 0 && i.status !== 'Cancelled');
    if (mode === 'credit-notes') list = list.filter((i) => i.invoiceType === 'Credit Note');
    if (mode === 'refunds') list = list.filter((i) => i.invoiceType === 'Refund Receipt');
    if (statusFilter !== 'ALL') list = list.filter((i) => i.status === statusFilter);
    return list;
  }, [invoicesAll, activeBranchId, mode, statusFilter]);

  const handlePaySubmit = (e) => {
    e.preventDefault();
    const res = recordPayment({
      invoiceId: payModalInv.id,
      amount: payAmount,
      paymentMethod: payMethod,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Payment ${res.payment.receiptNumber} recorded!`);
    setPayModalInv(null);
  };

  const handleCancelSubmit = (e) => {
    e.preventDefault();
    cancelInvoice(cancelInv.id, cancelReason);
    toast.success(`Invoice ${cancelInv.invoiceNumber} cancelled (record preserved).`);
    setCancelInv(null);
    setCancelReason('');
  };

  const title =
    mode === 'credit'
      ? 'Credit Bills & Pending Balances'
      : mode === 'credit-notes'
      ? 'Credit Notes'
      : mode === 'refunds'
      ? 'Refund Receipts'
      : 'All Invoices & Bills';

  return (
    <div className="space-y-5">
      <PageHeader title={title} subtitle="View, download PDF, collect pending balances, or cancel invoices with audit trail" />

      <DataTable
        data={invoices}
        searchPlaceholder="Search invoice #, guest name, room..."
        onExportExcel={(rows) => {
          exportToExcel(rows, 'Invoices_Export.xlsx', 'Invoices');
          toast.success('Invoices exported to Excel');
        }}
        filters={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="ALL">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Credit">Credit</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        }
        columns={[
          { key: 'invoiceNumber', label: 'Invoice #', render: (i) => <span className="font-semibold text-slate-900">{i.invoiceNumber}</span> },
          { key: 'invoiceDate', label: 'Date', render: (i) => formatDateIN(i.invoiceDate) },
          { key: 'guestName', label: 'Guest / Customer' },
          { key: 'billCategory', label: 'Category' },
          { key: 'grandTotal', label: 'Grand Total', align: 'right', render: (i) => <span className="font-semibold">{formatINR(i.grandTotal)}</span> },
          { key: 'balanceDue', label: 'Balance Due', align: 'right', render: (i) => <span className={i.balanceDue > 0 ? 'text-red-600 font-semibold' : 'text-emerald-600'}>{formatINR(i.balanceDue)}</span> },
          { key: 'status', label: 'Status', render: (i) => <StatusBadge status={i.status} /> },
          {
            key: 'act',
            label: 'Actions',
            render: (i) => (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => downloadInvoicePDF(i, settings)}
                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                  title="Download PDF"
                >
                  <Download className="w-4 h-4" />
                </button>
                {i.balanceDue > 0 && i.status !== 'Cancelled' && (
                  <button
                    onClick={() => {
                      setPayModalInv(i);
                      setPayAmount(i.balanceDue);
                    }}
                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md"
                    title="Record Payment"
                  >
                    <CreditCard className="w-4 h-4" />
                  </button>
                )}
                {i.status !== 'Cancelled' && (
                  <button
                    onClick={() => setCancelInv(i)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                    title="Cancel Invoice"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />

      {/* Record Payment Modal */}
      <Modal open={Boolean(payModalInv)} onClose={() => setPayModalInv(null)} title={`Collect Payment — ${payModalInv?.invoiceNumber}`} size="sm">
        {payModalInv && (
          <form onSubmit={handlePaySubmit} className="space-y-4 text-sm">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
              <div><strong>Guest:</strong> {payModalInv.guestName}</div>
              <div><strong>Balance Due:</strong> <span className="text-red-600 font-bold">{formatINR(payModalInv.balanceDue)}</span></div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
              <input type="number" step="0.01" min="1" max={payModalInv.balanceDue} required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>UPI</option>
                <option>Cash</option>
                <option>Credit Card</option>
                <option>Debit Card</option>
                <option>Bank Transfer</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModalInv(null)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-lg">Record Payment</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Cancel Invoice Modal */}
      <Modal open={Boolean(cancelInv)} onClose={() => setCancelInv(null)} title={`Cancel Invoice ${cancelInv?.invoiceNumber}`} size="sm">
        <form onSubmit={handleCancelSubmit} className="space-y-4 text-sm">
          <p className="text-xs text-slate-600">Cancelled invoices are preserved in the audit trail and never deleted.</p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cancellation Reason *</label>
            <input required value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="e.g. Duplicate entry or guest tariff revision" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCancelInv(null)} className="px-4 py-2 border border-slate-300 rounded-lg">Back</button>
            <button type="submit" className="px-4 py-2 bg-red-600 text-white font-semibold rounded-lg">Confirm Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
