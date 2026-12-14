import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { ROOM_CATEGORIES, ROOM_STATUSES } from '../../data/seedData';
import { DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatINR } from '../../utils/formatters';

export default function RoomsManagementPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const branches = useHotelStore((s) => s.branches);
  const roomsAll = useHotelStore((s) => s.rooms);
  const addRoom = useHotelStore((s) => s.addRoom);
  const updateRoomStatus = useHotelStore((s) => s.updateRoomStatus);

  const [catFilter, setCatFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const defaultBranch = activeBranchId === 'ALL' ? branches[0]?.id : activeBranchId;
  const [form, setForm] = useState({
    branchId: defaultBranch,
    roomNumber: '',
    floor: 1,
    category: ROOM_CATEGORIES[0].name,
    acType: 'AC',
    baseTariff: 2800,
    weekendTariff: 3300,
    extraPersonCharge: 600,
    maxOccupancy: 2,
    bedType: 'Queen Bed',
  });

  const rooms = useMemo(() => {
    let list = activeBranchId === 'ALL' ? roomsAll : roomsAll.filter((r) => r.branchId === activeBranchId);
    if (catFilter !== 'ALL') list = list.filter((r) => r.category === catFilter);
    return list;
  }, [roomsAll, activeBranchId, catFilter]);

  const handleAdd = (e) => {
    e.preventDefault();
    const res = addRoom({
      ...form,
      branchId: form.branchId || defaultBranch,
      floor: Number(form.floor),
      baseTariff: Number(form.baseTariff),
      weekendTariff: Number(form.weekendTariff),
      extraPersonCharge: Number(form.extraPersonCharge),
      maxOccupancy: Number(form.maxOccupancy),
      gstRate: Number(form.baseTariff) > 7500 ? 18 : 12,
      name: `${form.category} ${form.roomNumber}`,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Room ${form.roomNumber} added successfully!`);
    setModalOpen(false);
    setForm((f) => ({ ...f, roomNumber: '' }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Room Inventory & Tariff Management"
        subtitle="Configure room categories, base/weekend tariffs, occupancy limits, and operational status"
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Room
          </button>
        }
      />

      <DataTable
        data={rooms}
        searchPlaceholder="Search room number, category, bed type..."
        filters={
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="ALL">All Categories (7)</option>
            {ROOM_CATEGORIES.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        }
        columns={[
          { key: 'roomNumber', label: 'Room #', render: (r) => <span className="font-bold text-slate-900">{r.roomNumber}</span> },
          { key: 'floor', label: 'Floor', render: (r) => `Floor ${r.floor}` },
          { key: 'category', label: 'Category' },
          { key: 'bedType', label: 'Bed & AC', render: (r) => `${r.bedType} • ${r.acType}` },
          { key: 'maxOccupancy', label: 'Max Pax', align: 'right' },
          { key: 'baseTariff', label: 'Base Tariff', align: 'right', render: (r) => formatINR(r.baseTariff, false) },
          { key: 'weekendTariff', label: 'Weekend', align: 'right', render: (r) => formatINR(r.weekendTariff, false) },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'chg',
            label: 'Quick Status',
            render: (r) => (
              <select
                value={r.status}
                onChange={(e) => {
                  updateRoomStatus(r.id, e.target.value);
                  toast.success(`Room ${r.roomNumber} -> ${e.target.value}`);
                }}
                className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
              >
                {ROOM_STATUSES.map((st) => <option key={st}>{st}</option>)}
              </select>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add New Room" size="md">
        <form onSubmit={handleAdd} className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room Number *</label>
              <input required value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="e.g. 409" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Floor *</label>
              <input type="number" min="1" required value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => {
                  const cat = ROOM_CATEGORIES.find((c) => c.name === e.target.value);
                  setForm({
                    ...form,
                    category: e.target.value,
                    baseTariff: cat?.baseTariff || 3000,
                    weekendTariff: cat?.weekendTariff || 3500,
                    bedType: cat?.bedType || 'Queen Bed',
                    maxOccupancy: cat?.maxOccupancy || 2,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                {ROOM_CATEGORIES.map((c) => <option key={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">AC / Non-AC</label>
              <select value={form.acType} onChange={(e) => setForm({ ...form, acType: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>AC</option>
                <option>Non-AC</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Base Tariff (₹)</label>
              <input type="number" required value={form.baseTariff} onChange={(e) => setForm({ ...form, baseTariff: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Weekend Tariff (₹)</label>
              <input type="number" required value={form.weekendTariff} onChange={(e) => setForm({ ...form, weekendTariff: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Add Room</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
