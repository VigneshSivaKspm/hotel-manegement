import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowRightLeft, LogIn, Printer, UserCheck } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { addDaysISO, formatDateIN, formatINR, maskIdNumber, todayISO } from '../../utils/formatters';

export default function CheckInPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const branches = useHotelStore((s) => s.branches);
  const roomsAll = useHotelStore((s) => s.rooms);
  const reservationsAll = useHotelStore((s) => s.reservations);
  const checkInsAll = useHotelStore((s) => s.checkIns);
  const performCheckIn = useHotelStore((s) => s.performCheckIn);
  const transferRoom = useHotelStore((s) => s.transferRoom);

  const [tab, setTab] = useState('pending'); // pending | walkin | active
  const [selectedRes, setSelectedRes] = useState(null);
  const [transferTarget, setTransferTarget] = useState(null);
  const [newRoomId, setNewRoomId] = useState('');
  const [regCard, setRegCard] = useState(null);

  const defaultBranch = activeBranchId === 'ALL' ? branches[0]?.id : activeBranchId;

  const [walkInForm, setWalkInForm] = useState({
    guestName: '',
    guestMobile: '',
    roomId: '',
    expectedCheckOutDate: addDaysISO(todayISO(), 1),
    idProofType: 'Aadhaar Card',
    idProofNumber: '',
    accompanyingGuests: '',
    advancePaid: 0,
    paymentMethod: 'UPI',
  });

  const [checkInForm, setCheckInForm] = useState({
    roomId: '',
    idProofType: 'Aadhaar Card',
    idProofNumber: '',
    accompanyingGuests: '',
    advancePaid: 0,
    paymentMethod: 'UPI',
  });

  const pendingReservations = useMemo(
    () =>
      reservationsAll.filter(
        (r) =>
          (activeBranchId === 'ALL' || r.branchId === activeBranchId) &&
          ['Confirmed', 'Pending'].includes(r.status)
      ),
    [reservationsAll, activeBranchId]
  );

  const activeCheckIns = useMemo(
    () =>
      checkInsAll.filter(
        (c) => (activeBranchId === 'ALL' || c.branchId === activeBranchId) && c.status === 'Active'
      ),
    [checkInsAll, activeBranchId]
  );

  const availableRooms = useMemo(
    () =>
      roomsAll.filter(
        (r) =>
          (activeBranchId === 'ALL' || r.branchId === activeBranchId) &&
          ['Available', 'Reserved'].includes(r.status)
      ),
    [roomsAll, activeBranchId]
  );

  const openResCheckIn = (res) => {
    setSelectedRes(res);
    setCheckInForm({
      roomId: res.roomIds[0] || availableRooms[0]?.id || '',
      idProofType: 'Aadhaar Card',
      idProofNumber: '',
      accompanyingGuests: '',
      advancePaid: 0,
      paymentMethod: 'UPI',
    });
  };

  const handleConfirmResCheckIn = (e) => {
    e.preventDefault();
    const res = performCheckIn({
      reservationId: selectedRes.id,
      branchId: selectedRes.branchId,
      guestId: selectedRes.guestId,
      guestName: selectedRes.guestName,
      guestMobile: selectedRes.guestMobile,
      roomId: checkInForm.roomId,
      accompanyingGuests: checkInForm.accompanyingGuests,
      idProofType: checkInForm.idProofType,
      idProofMasked: maskIdNumber(checkInForm.idProofNumber || '4521'),
      advancePaid: Number(checkInForm.advancePaid) + (selectedRes.advancePayment || 0),
      paymentMethod: checkInForm.paymentMethod,
      expectedCheckOutDate: selectedRes.checkOutDate,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`${selectedRes.guestName} checked into Room ${res.checkIn.roomNumber}`);
    setSelectedRes(null);
    setRegCard(res.checkIn);
  };

  const handleWalkInSubmit = (e) => {
    e.preventDefault();
    const rmId = walkInForm.roomId || availableRooms[0]?.id;
    const res = performCheckIn({
      branchId: defaultBranch,
      guestName: walkInForm.guestName,
      guestMobile: walkInForm.guestMobile,
      roomId: rmId,
      accompanyingGuests: walkInForm.accompanyingGuests,
      idProofType: walkInForm.idProofType,
      idProofMasked: maskIdNumber(walkInForm.idProofNumber || '9821'),
      advancePaid: walkInForm.advancePaid,
      paymentMethod: walkInForm.paymentMethod,
      expectedCheckOutDate: walkInForm.expectedCheckOutDate,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Walk-in guest ${walkInForm.guestName} checked into Room ${res.checkIn.roomNumber}`);
    setWalkInForm({
      guestName: '',
      guestMobile: '',
      roomId: '',
      expectedCheckOutDate: addDaysISO(todayISO(), 1),
      idProofType: 'Aadhaar Card',
      idProofNumber: '',
      accompanyingGuests: '',
      advancePaid: 0,
      paymentMethod: 'UPI',
    });
    setRegCard(res.checkIn);
  };

  const handleTransfer = () => {
    if (!transferTarget || !newRoomId) return;
    const res = transferRoom(transferTarget.id, newRoomId);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Guest transferred to new room!`);
    setTransferTarget(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Check-In & Guest Registration"
        subtitle="Fast reception check-in for confirmed reservations, walk-in guests, and room transfers"
        actions={
          <div className="flex gap-2">
            {[
              { id: 'pending', label: `Confirmed Arrivals (${pendingReservations.length})` },
              { id: 'walkin', label: 'Quick Walk-In Check-In' },
              { id: 'active', label: `In-House Guests (${activeCheckIns.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  tab === t.id ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      {tab === 'pending' && (
        <DataTable
          data={pendingReservations}
          searchPlaceholder="Search reservation ID, guest name, mobile..."
          columns={[
            { key: 'id', label: 'Res ID', render: (r) => <span className="font-semibold">{r.id}</span> },
            { key: 'guestName', label: 'Guest', render: (r) => <div><div className="font-medium">{r.guestName}</div><div className="text-xs text-slate-500">{r.guestMobile}</div></div> },
            { key: 'roomNumbers', label: 'Assigned Room', accessor: (r) => r.roomNumbers.join(', '), render: (r) => `${r.roomNumbers.join(', ')} (${r.roomCategory})` },
            { key: 'checkInDate', label: 'Check-In', render: (r) => formatDateIN(r.checkInDate) },
            { key: 'advancePayment', label: 'Advance', align: 'right', render: (r) => formatINR(r.advancePayment) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'act',
              label: 'Action',
              render: (r) => (
                <button
                  onClick={() => openResCheckIn(r)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" /> Check-In
                </button>
              ),
            },
          ]}
        />
      )}

      {tab === 'walkin' && (
        <form onSubmit={handleWalkInSubmit} className="bg-white rounded-xl border border-slate-200 p-6 max-w-3xl space-y-4 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-600" /> Walk-In Direct Check-In
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Guest Name *</label>
              <input required value={walkInForm.guestName} onChange={(e) => setWalkInForm({ ...walkInForm, guestName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
              <input required value={walkInForm.guestMobile} onChange={(e) => setWalkInForm({ ...walkInForm, guestMobile: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Available Room *</label>
              <select value={walkInForm.roomId || availableRooms[0]?.id || ''} onChange={(e) => setWalkInForm({ ...walkInForm, roomId: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                {availableRooms.filter((r) => r.status === 'Available').map((r) => (
                  <option key={r.id} value={r.id}>Room {r.roomNumber} — {r.category} ({formatINR(r.baseTariff, false)}/nt)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Check-Out Date</label>
              <input type="date" value={walkInForm.expectedCheckOutDate} onChange={(e) => setWalkInForm({ ...walkInForm, expectedCheckOutDate: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ID Proof Type</label>
              <select value={walkInForm.idProofType} onChange={(e) => setWalkInForm({ ...walkInForm, idProofType: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>Aadhaar Card</option>
                <option>Passport</option>
                <option>Driving License</option>
                <option>Voter ID</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ID Number (Masked on save)</label>
              <input required value={walkInForm.idProofNumber} onChange={(e) => setWalkInForm({ ...walkInForm, idProofNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="e.g. 1234 5678 9012" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Advance Collected (₹)</label>
              <input type="number" min="0" value={walkInForm.advancePaid} onChange={(e) => setWalkInForm({ ...walkInForm, advancePaid: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
              <select value={walkInForm.paymentMethod} onChange={(e) => setWalkInForm({ ...walkInForm, paymentMethod: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>UPI</option>
                <option>Cash</option>
                <option>Credit Card</option>
                <option>Debit Card</option>
              </select>
            </div>
          </div>
          <div className="pt-2">
            <button type="submit" className="px-5 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 cursor-pointer">
              Complete Walk-In Check-In
            </button>
          </div>
        </form>
      )}

      {tab === 'active' && (
        <DataTable
          data={activeCheckIns}
          searchPlaceholder="Search in-house guest, room number..."
          columns={[
            { key: 'id', label: 'Folio ID', render: (c) => <span className="font-semibold">{c.id}</span> },
            { key: 'roomNumber', label: 'Room', render: (c) => <span className="font-bold text-slate-900">{c.roomNumber} ({c.roomCategory})</span> },
            { key: 'guestName', label: 'Guest', render: (c) => <div><div className="font-medium">{c.guestName}</div><div className="text-xs text-slate-500">{c.guestMobile}</div></div> },
            { key: 'checkInDate', label: 'Checked-In', render: (c) => `${formatDateIN(c.checkInDate)} ${c.checkInTime}` },
            { key: 'expectedCheckOutDate', label: 'Exp. Check-Out', render: (c) => formatDateIN(c.expectedCheckOutDate) },
            { key: 'advancePaid', label: 'Advance', align: 'right', render: (c) => formatINR(c.advancePaid) },
            {
              key: 'act',
              label: 'Actions',
              render: (c) => (
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      setTransferTarget(c);
                      setNewRoomId(availableRooms.find((r) => r.status === 'Available')?.id || '');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-md"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" /> Transfer
                  </button>
                  <button
                    onClick={() => setRegCard(c)}
                    className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                    title="Registration Card"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {/* Reservation Check-In Modal */}
      <Modal open={Boolean(selectedRes)} onClose={() => setSelectedRes(null)} title="Verify & Complete Check-In" size="md">
        {selectedRes && (
          <form onSubmit={handleConfirmResCheckIn} className="space-y-4 text-sm">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
              <div><strong>Guest:</strong> {selectedRes.guestName} ({selectedRes.guestMobile})</div>
              <div className="mt-1"><strong>Reservation:</strong> {selectedRes.id} • Advance Already Paid: {formatINR(selectedRes.advancePayment)}</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Room</label>
              <select value={checkInForm.roomId} onChange={(e) => setCheckInForm({ ...checkInForm, roomId: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>Room {r.roomNumber} — {r.category} [{r.status}]</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ID Proof Type</label>
                <select value={checkInForm.idProofType} onChange={(e) => setCheckInForm({ ...checkInForm, idProofType: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                  <option>Aadhaar Card</option>
                  <option>Passport</option>
                  <option>Driving License</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ID Number *</label>
                <input required value={checkInForm.idProofNumber} onChange={(e) => setCheckInForm({ ...checkInForm, idProofNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="Last 4 or full" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Advance (₹)</label>
                <input type="number" min="0" value={checkInForm.advancePaid} onChange={(e) => setCheckInForm({ ...checkInForm, advancePaid: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
                <select value={checkInForm.paymentMethod} onChange={(e) => setCheckInForm({ ...checkInForm, paymentMethod: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                  <option>UPI</option>
                  <option>Cash</option>
                  <option>Credit Card</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelectedRes(null)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700">Confirm Check-In</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Room Transfer Modal */}
      <Modal open={Boolean(transferTarget)} onClose={() => setTransferTarget(null)} title="Room Transfer / Upgrade" size="sm">
        {transferTarget && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600">Transfer <strong>{transferTarget.guestName}</strong> from Room <strong>{transferTarget.roomNumber}</strong> to:</p>
            <select value={newRoomId} onChange={(e) => setNewRoomId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
              {availableRooms.filter((r) => r.status === 'Available').map((r) => (
                <option key={r.id} value={r.id}>Room {r.roomNumber} — {r.category} ({formatINR(r.baseTariff, false)}/nt)</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setTransferTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
              <button onClick={handleTransfer} className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg">Confirm Transfer</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Guest Registration Card Modal */}
      <Modal open={Boolean(regCard)} onClose={() => setRegCard(null)} title="Guest Registration Card (GRC)" size="md">
        {regCard && (
          <div className="space-y-4 text-xs">
            <div className="p-4 border border-slate-300 rounded-xl space-y-2">
              <div className="text-base font-bold text-slate-900">GRAND ELITE HOTEL — Guest Registration Card</div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                <div><strong>Folio ID:</strong> {regCard.id}</div>
                <div><strong>Room:</strong> {regCard.roomNumber} ({regCard.roomCategory})</div>
                <div><strong>Guest Name:</strong> {regCard.guestName}</div>
                <div><strong>Mobile:</strong> {regCard.guestMobile}</div>
                <div><strong>ID Proof:</strong> {regCard.idProofType} ({regCard.idProofMasked})</div>
                <div><strong>Check-In:</strong> {formatDateIN(regCard.checkInDate)} {regCard.checkInTime}</div>
                <div><strong>Exp. Check-Out:</strong> {formatDateIN(regCard.expectedCheckOutDate)}</div>
                <div><strong>Advance Paid:</strong> {formatINR(regCard.advancePaid)}</div>
              </div>
              <div className="pt-6 flex justify-between text-slate-500">
                <span>Receptionist Signature</span>
                <span>Guest Signature</span>
              </div>
            </div>
            <div className="flex justify-end no-print">
              <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold">
                <Printer className="w-4 h-4" /> Print GRC
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
