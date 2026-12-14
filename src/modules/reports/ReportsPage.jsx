import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, PageHeader, StatCard } from '../../components/ui/CommonUI';
import { formatDateIN, formatINR } from '../../utils/formatters';
import { downloadReportPDF, exportToCSV, exportToExcel } from '../../utils/exportUtils';

const TABS = [
  { id: 'sales', label: 'Sales Reports' },
  { id: 'occupancy', label: 'Room Occupancy' },
  { id: 'reservations', label: 'Reservation Trends' },
  { id: 'revenue', label: 'Revenue & GST' },
  { id: 'restaurant', label: 'Restaurant Reports' },
  { id: 'inventory', label: 'Inventory Valuation' },
  { id: 'guests', label: 'Guest & Repeat Reports' },
  { id: 'financial', label: 'Branch & Financial' },
];

export default function ReportsPage({ initialTab = 'sales' }) {
  const [tab, setTab] = useState(initialTab);
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const branches = useHotelStore((s) => s.branches);
  const roomsAll = useHotelStore((s) => s.rooms);
  const reservationsAll = useHotelStore((s) => s.reservations);
  const invoicesAll = useHotelStore((s) => s.invoices);
  const inventoryAll = useHotelStore((s) => s.inventory);
  const guestsAll = useHotelStore((s) => s.guests);
  const expensesAll = useHotelStore((s) => s.expenses);
  const settings = useHotelStore((s) => s.settings);

  const byBranch = (arr) => (activeBranchId === 'ALL' ? arr : arr.filter((x) => x.branchId === activeBranchId));

  const rooms = useMemo(() => byBranch(roomsAll), [roomsAll, activeBranchId]);
  const reservations = useMemo(() => byBranch(reservationsAll), [reservationsAll, activeBranchId]);
  const invoices = useMemo(() => byBranch(invoicesAll).filter((i) => i.status !== 'Cancelled'), [invoicesAll, activeBranchId]);
  const inventory = useMemo(() => byBranch(inventoryAll), [inventoryAll, activeBranchId]);
  const guests = useMemo(() => byBranch(guestsAll), [guestsAll, activeBranchId]);
  const expenses = useMemo(() => byBranch(expensesAll), [expensesAll, activeBranchId]);

  // Hotel Performance KPIs
  const kpis = useMemo(() => {
    const totalRooms = rooms.length || 1;
    const occupied = rooms.filter((r) => r.status === 'Occupied').length;
    const occupancyRate = Math.round((occupied / totalRooms) * 100);
    const roomInvoices = invoices.filter((i) => i.billCategory === 'Room Bill');
    const totalRoomRev = roomInvoices.reduce((s, i) => s + i.grandTotal, 0);
    const adr = roomInvoices.length ? Math.round(totalRoomRev / roomInvoices.length) : 4200;
    const revPar = Math.round((adr * occupancyRate) / 100);
    const avgStay = reservations.length
      ? (reservations.reduce((s, r) => s + (r.nights || 1), 0) / reservations.length).toFixed(1)
      : '2.0';
    const cancelledCount = reservations.filter((r) => r.status === 'Cancelled').length;
    const cancelRate = reservations.length ? Math.round((cancelledCount / reservations.length) * 100) : 0;

    return { occupancyRate, adr, revPar, avgStay, cancelRate };
  }, [rooms, invoices, reservations]);

  const activeDataset = useMemo(() => {
    switch (tab) {
      case 'occupancy':
        return {
          title: 'Room Occupancy & Tariff Report',
          columns: [
            { key: 'roomNumber', label: 'Room #' },
            { key: 'category', label: 'Category' },
            { key: 'floor', label: 'Floor' },
            { key: 'baseTariff', label: 'Base Tariff', align: 'right', render: (r) => formatINR(r.baseTariff) },
            { key: 'status', label: 'Status' },
          ],
          rows: rooms,
        };
      case 'reservations':
        return {
          title: 'Reservation & Booking Source Report',
          columns: [
            { key: 'id', label: 'Res #' },
            { key: 'guestName', label: 'Guest' },
            { key: 'bookingSource', label: 'Source' },
            { key: 'checkInDate', label: 'Check-In', render: (r) => formatDateIN(r.checkInDate) },
            { key: 'nights', label: 'Nights', align: 'right' },
            { key: 'totalAmount', label: 'Value', align: 'right', render: (r) => formatINR(r.totalAmount) },
            { key: 'status', label: 'Status' },
          ],
          rows: reservations,
        };
      case 'restaurant':
        return {
          title: 'Restaurant & Room Service Sales Report',
          columns: [
            { key: 'invoiceNumber', label: 'Bill #' },
            { key: 'invoiceDate', label: 'Date', render: (i) => formatDateIN(i.invoiceDate) },
            { key: 'billCategory', label: 'Outlet' },
            { key: 'guestName', label: 'Customer' },
            { key: 'grandTotal', label: 'Amount', align: 'right', render: (i) => formatINR(i.grandTotal) },
          ],
          rows: invoices.filter((i) => i.billCategory === 'Restaurant Bill' || i.billCategory === 'Room Service'),
        };
      case 'inventory':
        return {
          title: 'Inventory Stock Valuation Report',
          columns: [
            { key: 'sku', label: 'SKU' },
            { key: 'name', label: 'Product' },
            { key: 'category', label: 'Category' },
            { key: 'currentStock', label: 'Stock', align: 'right' },
            { key: 'purchasePrice', label: 'Unit Cost', align: 'right', render: (p) => formatINR(p.purchasePrice) },
            { key: 'val', label: 'Valuation', align: 'right', render: (p) => formatINR(p.currentStock * p.purchasePrice) },
          ],
          rows: inventory,
        };
      case 'guests':
        return {
          title: 'Guest History & Repeat Customers Report',
          columns: [
            { key: 'id', label: 'Guest ID' },
            { key: 'fullName', label: 'Name' },
            { key: 'segment', label: 'Segment' },
            { key: 'previousVisits', label: 'Visits', align: 'right' },
            { key: 'totalSpending', label: 'Total Spend', align: 'right', render: (g) => formatINR(g.totalSpending) },
            { key: 'loyaltyPoints', label: 'Points', align: 'right' },
          ],
          rows: guests,
        };
      case 'financial':
        return {
          title: 'Branch Performance & Financial Summary',
          columns: [
            { key: 'name', label: 'Branch' },
            { key: 'gstin', label: 'GSTIN' },
            {
              key: 'rev',
              label: 'Revenue',
              align: 'right',
              render: (b) => formatINR(invoicesAll.filter((i) => i.branchId === b.id).reduce((s, i) => s + i.grandTotal, 0)),
            },
            {
              key: 'exp',
              label: 'Expenses',
              align: 'right',
              render: (b) => formatINR(expensesAll.filter((e) => e.branchId === b.id).reduce((s, e) => s + e.amount, 0)),
            },
          ],
          rows: branches,
        };
      default:
        return {
          title: 'Sales, Revenue & GST Summary Report',
          columns: [
            { key: 'invoiceNumber', label: 'Invoice #' },
            { key: 'invoiceDate', label: 'Date', render: (i) => formatDateIN(i.invoiceDate) },
            { key: 'billCategory', label: 'Category' },
            { key: 'taxableValue', label: 'Taxable', align: 'right', render: (i) => formatINR(i.taxableValue) },
            { key: 'totalTax', label: 'GST', align: 'right', render: (i) => formatINR(i.totalTax) },
            { key: 'grandTotal', label: 'Total', align: 'right', render: (i) => formatINR(i.grandTotal) },
          ],
          rows: invoices,
        };
    }
  }, [tab, rooms, reservations, invoices, inventory, guests, branches, invoicesAll, expensesAll, expenses]);

  const handleExportPDF = () => {
    const cols = activeDataset.columns.map((c) => c.label);
    const rows = activeDataset.rows.slice(0, 100).map((r) =>
      activeDataset.columns.map((c) => (c.key && r[c.key] != null ? String(r[c.key]) : '—'))
    );
    downloadReportPDF(activeDataset.title, cols, rows, `${tab}_report.pdf`, settings);
    toast.success('PDF Report downloaded!');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Business Analytics & Reports"
        subtitle="Hotel KPIs (Occupancy, ADR, RevPAR, ALOS, Cancellation Rate) with PDF, CSV & Excel exports"
        actions={
          <div className="flex flex-wrap gap-2">
            <button onClick={handleExportPDF} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] text-white text-xs font-semibold rounded-lg cursor-pointer">
              <Download className="w-3.5 h-3.5" /> PDF
            </button>
            <button
              onClick={() => {
                exportToCSV(activeDataset.rows, `${tab}_report.csv`);
                toast.success('CSV exported!');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
            </button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white text-slate-700 text-xs font-semibold rounded-lg cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        }
      />

      {/* Hospitality KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard title="Occupancy Rate" value={`${kpis.occupancyRate}%`} tone="blue" />
        <StatCard title="ADR (Avg Daily Rate)" value={formatINR(kpis.adr, false)} tone="navy" />
        <StatCard title="RevPAR" value={formatINR(kpis.revPar, false)} tone="emerald" />
        <StatCard title="Avg Length of Stay" value={`${kpis.avgStay} Nights`} tone="purple" />
        <StatCard title="Cancellation Rate" value={`${kpis.cancelRate}%`} tone="amber" />
      </div>

      {/* Report Category Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-2 rounded-xl border border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === t.id ? 'bg-[#2563EB] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <DataTable
        data={activeDataset.rows}
        columns={activeDataset.columns}
        onExportExcel={(rows) => {
          exportToExcel(rows, `${tab}_report.xlsx`, 'Report');
          toast.success('Excel exported!');
        }}
      />
    </div>
  );
}
