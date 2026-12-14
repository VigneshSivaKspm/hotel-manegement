import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, UserPlus } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatINR } from '../../utils/formatters';
import { exportToExcel } from '../../utils/exportUtils';

export default function GuestsPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const guestsAll = useHotelStore((s) => s.guests);
  const reservations = useHotelStore((s) => s.reservations);
  const addGuest = useHotelStore((s) => s.addGuest);

  const [segmentFilter, setSegmentFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewGuest, setViewGuest] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    address: '',
    nationality: 'Indian',
    idProofType: 'Aadhaar Card',
    idProofNumber: '',
    companyName: '',
    companyGstin: '',
    segment: 'Leisure',
    preferences: '',
  });

  const guests = useMemo(() => {
    let list = activeBranchId === 'ALL' ? guestsAll : guestsAll.filter((g) => g.branchId === activeBranchId);
    if (segmentFilter !== 'ALL') list = list.filter((g) => g.segment === segmentFilter);
    return list;
  }, [guestsAll, activeBranchId, segmentFilter]);

  const handleSave = (e) => {
    e.preventDefault();
    addGuest({
      ...form,
      branchId: activeBranchId === 'ALL' ? 'br-blr' : activeBranchId,
    });
    toast.success(`Guest profile created for ${form.fullName}`);
    setModalOpen(false);
    setForm({
      fullName: '', mobile: '', email: '', address: '', nationality: 'Indian',
      idProofType: 'Aadhaar Card', idProofNumber: '', companyName: '', companyGstin: '',
      segment: 'Leisure', preferences: '',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Guest CRM & Profiles"
        subtitle="Manage guest history, corporate GSTIN profiles, loyalty points, and stay preferences"
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" /> Add Guest
          </button>
        }
      />

      <DataTable
        data={guests}
        searchPlaceholder="Search guest name, mobile, email, GSTIN..."
        onExportExcel={(rows) => {
          exportToExcel(rows, 'Guests_CRM.xlsx', 'Guests');
          toast.success('Guest directory exported to Excel');
        }}
        filters={
          <select
            value={segmentFilter}
            onChange={(e) => setSegmentFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Segments</option>
            <option value="Leisure">Leisure</option>
            <option value="Corporate">Corporate</option>
            <option value="VIP">VIP</option>
            <option value="Repeat Guest">Repeat Guest</option>
            <option value="Group">Group</option>
          </select>
        }
        columns={[
          { key: 'id', label: 'Guest ID', render: (g) => <span className="font-semibold text-slate-900">{g.id}</span> },
          {
            key: 'fullName',
            label: 'Name & Contact',
            render: (g) => (
              <div>
                <div className="font-medium text-slate-900">{g.fullName}</div>
                <div className="text-xs text-slate-500">{g.mobile} • {g.email}</div>
              </div>
            ),
          },
          { key: 'segment', label: 'Segment', render: (g) => <StatusBadge status={g.segment === 'VIP' ? 'Confirmed' : 'Active'} /> },
          { key: 'companyName', label: 'Company / GSTIN', render: (g) => g.companyName ? <div><div>{g.companyName}</div><div className="text-[11px] text-slate-500">{g.companyGstin}</div></div> : '—' },
          { key: 'previousVisits', label: 'Visits', align: 'right' },
          { key: 'totalSpending', label: 'Total Spend', align: 'right', render: (g) => <span className="font-semibold">{formatINR(g.totalSpending, false)}</span> },
          { key: 'loyaltyPoints', label: 'Points', align: 'right' },
          {
            key: 'act',
            label: 'View',
            render: (g) => (
              <button onClick={() => setViewGuest(g)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md">
                <Eye className="w-4 h-4" />
              </button>
            ),
          },
        ]}
      />

      {/* Add Guest Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Guest Profile" size="lg">
        <form onSubmit={handleSave} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile *</label>
              <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Segment</label>
              <select value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>Leisure</option>
                <option>Corporate</option>
                <option>VIP</option>
                <option>Repeat Guest</option>
                <option>Group</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
              <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company GSTIN</label>
              <input value={form.companyGstin} onChange={(e) => setForm({ ...form, companyGstin: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Save Guest</button>
          </div>
        </form>
      </Modal>

      {/* Guest Details Modal */}
      <Modal open={Boolean(viewGuest)} onClose={() => setViewGuest(null)} title={viewGuest?.fullName || 'Guest Profile'} size="md">
        {viewGuest && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div><strong>Guest ID:</strong> {viewGuest.id}</div>
              <div><strong>Mobile:</strong> {viewGuest.mobile}</div>
              <div><strong>Email:</strong> {viewGuest.email}</div>
              <div><strong>ID Proof:</strong> {viewGuest.idProofType} ({viewGuest.idProofNumber})</div>
              <div><strong>Company:</strong> {viewGuest.companyName || 'Individual'}</div>
              <div><strong>GSTIN:</strong> {viewGuest.companyGstin || 'N/A'}</div>
              <div><strong>Total Spending:</strong> {formatINR(viewGuest.totalSpending)}</div>
              <div><strong>Loyalty Points:</strong> {viewGuest.loyaltyPoints} pts</div>
            </div>
            <div>
              <h4 className="font-semibold text-slate-800 mb-2">Reservation History</h4>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {reservations.filter((r) => r.guestId === viewGuest.id).map((r) => (
                  <div key={r.id} className="flex justify-between p-2 border border-slate-200 rounded-lg">
                    <span>{r.id} • Room {r.roomNumbers.join(', ')}</span>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
                {reservations.filter((r) => r.guestId === viewGuest.id).length === 0 && (
                  <p className="text-slate-500">No reservations linked yet.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
