import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarPlus, CheckCircle, Printer, XCircle } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { addDaysISO, diffNights, formatDateIN, formatINR, roundCurrency, todayISO } from '../../utils/formatters';
import { exportToExcel } from '../../utils/exportUtils';

const SOURCES = ['Website', 'Walk-In', 'Phone', 'Corporate', 'Travel Agency', 'MakeMyTrip (OTA)', 'Booking.com (OTA)', 'Group'];
const MEAL_PLANS = ['EP (Room Only)', 'CP (Breakfast)', 'MAP (Breakfast + Dinner)', 'AP (All Meals)'];

export default function ReservationsPage({ defaultMode = 'all' }) {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const branches = useHotelStore((s) => s.branches);
  const roomsAll = useHotelStore((s) => s.rooms);
  const reservationsAll = useHotelStore((s) => s.reservations);
  const addReservation = useHotelStore((s) => s.addReservation);
  const updateReservationStatus = useHotelStore((s) => s.updateReservationStatus);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(defaultMode === 'walkin' || defaultMode === 'group');
  const [previewRes, setPreviewRes] = useState(null);

  const defaultBranch = activeBranchId === 'ALL' ? branches[0]?.id : activeBranchId;
  const [form, setForm] = useState({
    branchId: defaultBranch,
    guestName: '',
    guestMobile: '',
    guestEmail: '',
    guestAddress: '',
    checkInDate: todayISO(),
    checkOutDate: addDaysISO(todayISO(), 2),
    adults: 2,
    children: 0,
    roomId: '',
    bookingSource: defaultMode === 'walkin' ? 'Walk-In' : defaultMode === 'group' ? 'Group' : 'Website',
    mealPlan: 'CP (Breakfast)',
    discount: 0,
    advancePayment: 0,
    paymentMethod: 'UPI',
    specialRequests: '',
  });

  const branchRooms = useMemo(
    () => roomsAll.filter((r) => r.branchId === (form.branchId || defaultBranch)),
    [roomsAll, form.branchId, defaultBranch]
  );

  const selectedRoom = branchRooms.find((r) => r.id === form.roomId) || branchRooms[0];

  const calc = useMemo(() => {
    const nights = diffNights(form.checkInDate, form.checkOutDate);
    const tariff = selectedRoom?.baseTariff || 3500;
    const roomCharges = nights * tariff;
    const disc = Number(form.discount) || 0;
    const taxable = Math.max(0, roomCharges - disc);
    const gstRate = selectedRoom?.gstRate || 12;
    const taxAmount = roundCurrency((taxable * gstRate) / 100);
    const totalAmount = roundCurrency(taxable + taxAmount);
    const advance = Number(form.advancePayment) || 0;
    const balanceRemaining = Math.max(0, roundCurrency(totalAmount - advance));
    return { nights, tariff, roomCharges, taxAmount, totalAmount, balanceRemaining };
  }, [form, selectedRoom]);

  const reservations = useMemo(() => {
    let list = activeBranchId === 'ALL' ? reservationsAll : reservationsAll.filter((r) => r.branchId === activeBranchId);
    if (defaultMode === 'group') list = list.filter((r) => r.bookingSource === 'Group' || r.numberOfRooms > 1);
    if (defaultMode === 'walkin') list = list.filter((r) => r.bookingSource === 'Walk-In');
    if (statusFilter !== 'ALL') list = list.filter((r) => r.status === statusFilter);
    return list;
  }, [reservationsAll, activeBranchId, statusFilter, defaultMode]);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!selectedRoom) {
      toast.error('Please select a room.');
      return;
    }
    const res = addReservation({
      branchId: form.branchId || defaultBranch,
      guestId: `GST-${Date.now().toString().slice(-4)}`,
      guestName: form.guestName,
      guestMobile: form.guestMobile,
      guestEmail: form.guestEmail,
      guestAddress: form.guestAddress,
      checkInDate: form.checkInDate,
      checkInTime: '14:00',
      checkOutDate: form.checkOutDate,
      checkOutTime: '11:00',
      adults: Number(form.adults),
      children: Number(form.children),
      roomCategory: selectedRoom.category,
      roomIds: [selectedRoom.id],
      roomNumbers: [selectedRoom.roomNumber],
      numberOfRooms: 1,
      bookingSource: form.bookingSource,
      roomTariff: calc.tariff,
      mealPlan: form.mealPlan,
      discount: Number(form.discount) || 0,
      advancePayment: Number(form.advancePayment) || 0,
      paymentMethod: form.paymentMethod,
      specialRequests: form.specialRequests,
      nights: calc.nights,
      roomCharges: calc.roomCharges,
      taxAmount: calc.taxAmount,
      totalAmount: calc.totalAmount,
      balanceRemaining: calc.balanceRemaining,
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Reservation ${res.reservation.id} confirmed!`);
    setModalOpen(false);
    setForm((f) => ({ ...f, guestName: '', guestMobile: '', guestEmail: '', specialRequests: '' }));
  };

  const columns = [
    { key: 'id', label: 'Res ID', render: (r) => <span className="font-semibold text-slate-900">{r.id}</span> },
    {
      key: 'guestName',
      label: 'Guest',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900">{r.guestName}</div>
          <div className="text-xs text-slate-500">{r.guestMobile}</div>
        </div>
      ),
    },
    { key: 'roomNumbers', label: 'Room', accessor: (r) => r.roomNumbers.join(', '), render: (r) => `${r.roomNumbers.join(', ')} (${r.roomCategory})` },
    { key: 'checkInDate', label: 'Check-In', render: (r) => formatDateIN(r.checkInDate) },
    { key: 'checkOutDate', label: 'Check-Out', render: (r) => formatDateIN(r.checkOutDate) },
    { key: 'bookingSource', label: 'Source' },
    { key: 'totalAmount', label: 'Total', align: 'right', render: (r) => <span className="font-semibold">{formatINR(r.totalAmount)}</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPreviewRes(r)}
            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
            title="Print Confirmation"
          >
            <Printer className="w-4 h-4" />
          </button>
          {r.status === 'Pending' && (
            <button
              onClick={() => {
                updateReservationStatus(r.id, 'Confirmed');
                toast.success('Reservation confirmed');
              }}
              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md"
              title="Confirm"
            >
              <CheckCircle className="w-4 h-4" />
            </button>
          )}
          {['Confirmed', 'Pending'].includes(r.status) && (
            <button
              onClick={() => {
                updateReservationStatus(r.id, 'Cancelled');
                toast.success('Reservation cancelled');
              }}
              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
              title="Cancel Booking"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const pageTitle =
    defaultMode === 'walkin'
      ? 'Walk-In Guest Bookings'
      : defaultMode === 'group'
      ? 'Group Bookings'
      : 'Reservation Management';

  return (
    <div className="space-y-5">
      <PageHeader
        title={pageTitle}
        subtitle="Manage advance, walk-in, corporate, group & OTA bookings with automatic overlap protection"
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" /> New Reservation
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={reservations}
        searchPlaceholder="Search by Res ID, guest name, mobile..."
        onExportExcel={(rows) => {
          exportToExcel(rows, 'Reservations_Export.xlsx', 'Reservations');
          toast.success('Reservations exported to Excel');
        }}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Pending">Pending</option>
            <option value="Checked-In">Checked-In</option>
            <option value="Checked-Out">Checked-Out</option>
            <option value="Cancelled">Cancelled</option>
            <option value="No-Show">No-Show</option>
          </select>
        }
      />

      {/* New Reservation Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Reservation" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Guest Full Name *</label>
              <input
                required
                value={form.guestName}
                onChange={(e) => setForm({ ...form, guestName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="e.g. Aarav Sharma"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
              <input
                required
                value={form.guestMobile}
                onChange={(e) => setForm({ ...form, guestMobile: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="+91 98XXXXXXXX"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.guestEmail}
                onChange={(e) => setForm({ ...form, guestEmail: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Booking Source</label>
              <select
                value={form.bookingSource}
                onChange={(e) => setForm({ ...form, bookingSource: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                {SOURCES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Check-In Date *</label>
              <input
                type="date"
                required
                value={form.checkInDate}
                onChange={(e) => setForm({ ...form, checkInDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Check-Out Date *</label>
              <input
                type="date"
                required
                value={form.checkOutDate}
                onChange={(e) => setForm({ ...form, checkOutDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Room *</label>
              <select
                value={form.roomId || selectedRoom?.id || ''}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                {branchRooms.map((rm) => (
                  <option key={rm.id} value={rm.id}>
                    Room {rm.roomNumber} — {rm.category} ({formatINR(rm.baseTariff, false)}/nt) [{rm.status}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meal Plan</label>
              <select
                value={form.mealPlan}
                onChange={(e) => setForm({ ...form, mealPlan: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                {MEAL_PLANS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Discount (₹)</label>
              <input
                type="number"
                min="0"
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Advance Payment (₹)</label>
              <input
                type="number"
                min="0"
                value={form.advancePayment}
                onChange={(e) => setForm({ ...form, advancePayment: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div><span className="text-slate-500">Nights:</span> <strong className="text-slate-900">{calc.nights}</strong></div>
            <div><span className="text-slate-500">Room Charges:</span> <strong className="text-slate-900">{formatINR(calc.roomCharges)}</strong></div>
            <div><span className="text-slate-500">GST:</span> <strong className="text-slate-900">{formatINR(calc.taxAmount)}</strong></div>
            <div><span className="text-slate-500">Grand Total:</span> <strong className="text-blue-700">{formatINR(calc.totalAmount)}</strong></div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold bg-[#2563EB] text-white rounded-lg hover:bg-blue-700">
              Confirm Reservation
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Booking Confirmation Modal */}
      <Modal open={Boolean(previewRes)} onClose={() => setPreviewRes(null)} title="Booking Confirmation Voucher" size="md">
        {previewRes && (
          <div className="space-y-4 text-sm">
            <div className="p-4 border border-slate-200 rounded-xl space-y-2">
              <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                <div>
                  <div className="font-bold text-lg text-slate-900">GRAND ELITE HOTEL</div>
                  <div className="text-xs text-slate-500">Reservation Confirmation</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-blue-600">{previewRes.id}</div>
                  <StatusBadge status={previewRes.status} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-2">
                <div><strong>Guest:</strong> {previewRes.guestName}</div>
                <div><strong>Mobile:</strong> {previewRes.guestMobile}</div>
                <div><strong>Check-In:</strong> {formatDateIN(previewRes.checkInDate)} (14:00)</div>
                <div><strong>Check-Out:</strong> {formatDateIN(previewRes.checkOutDate)} (11:00)</div>
                <div><strong>Room:</strong> {previewRes.roomNumbers.join(', ')} ({previewRes.roomCategory})</div>
                <div><strong>Meal Plan:</strong> {previewRes.mealPlan}</div>
                <div><strong>Total Amount:</strong> {formatINR(previewRes.totalAmount)}</div>
                <div><strong>Advance Paid:</strong> {formatINR(previewRes.advancePayment)}</div>
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white rounded-lg text-xs font-semibold">
                <Printer className="w-4 h-4" /> Print Confirmation
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
