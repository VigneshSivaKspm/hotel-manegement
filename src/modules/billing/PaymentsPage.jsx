import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatDateIN, formatINR } from '../../utils/formatters';
import { exportToExcel } from '../../utils/exportUtils';

export default function PaymentsPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const paymentsAll = useHotelStore((s) => s.payments);
  const [methodFilter, setMethodFilter] = useState('ALL');

  const payments = useMemo(() => {
    let list = activeBranchId === 'ALL' ? paymentsAll : paymentsAll.filter((p) => p.branchId === activeBranchId);
    if (methodFilter !== 'ALL') list = list.filter((p) => p.paymentMethod === methodFilter);
    return list;
  }, [paymentsAll, activeBranchId, methodFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payment Transactions & Receipts"
        subtitle="Complete ledger of all advance, partial, and full payments linked to invoices (Demo simulated)"
      />

      <DataTable
        data={payments}
        searchPlaceholder="Search receipt #, invoice #, guest name, TXN ref..."
        onExportExcel={(rows) => {
          exportToExcel(rows, 'Payments_Ledger.xlsx', 'Payments');
          toast.success('Payments exported to Excel');
        }}
        filters={
          <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="ALL">All Payment Methods</option>
            <option>UPI</option>
            <option>Cash</option>
            <option>Credit Card</option>
            <option>Debit Card</option>
            <option>Bank Transfer</option>
            <option>Corporate Credit</option>
          </select>
        }
        columns={[
          { key: 'receiptNumber', label: 'Receipt #', render: (p) => <span className="font-semibold text-slate-900">{p.receiptNumber}</span> },
          { key: 'paymentDate', label: 'Date', render: (p) => formatDateIN(p.paymentDate) },
          { key: 'invoiceNumber', label: 'Linked Invoice / Ref' },
          { key: 'guestName', label: 'Guest' },
          { key: 'paymentType', label: 'Type' },
          { key: 'paymentMethod', label: 'Method' },
          { key: 'referenceNumber', label: 'TXN Ref', render: (p) => <span className="font-mono text-xs">{p.referenceNumber}</span> },
          { key: 'amount', label: 'Amount', align: 'right', render: (p) => <span className="font-semibold text-emerald-700">{formatINR(p.amount)}</span> },
          { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status === 'Completed' ? 'Paid' : p.status} /> },
        ]}
      />
    </div>
  );
}
