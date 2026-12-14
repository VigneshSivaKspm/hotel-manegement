import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BedDouble, IndianRupee, Users, Wrench } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { ROOM_STATUSES } from '../../data/seedData';
import { Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatINR } from '../../utils/formatters';

const CARD_STYLES = {
  Available: 'bg-emerald-50 border-emerald-300 hover:border-emerald-500',
  Occupied: 'bg-red-50 border-red-300 hover:border-red-500',
  Reserved: 'bg-blue-50 border-blue-300 hover:border-blue-500',
  'Cleaning Required': 'bg-orange-50 border-orange-300 hover:border-orange-500',
  'Cleaning in Progress': 'bg-purple-50 border-purple-300 hover:border-purple-500',
  Maintenance: 'bg-slate-100 border-slate-300 hover:border-slate-500',
  'Inspection Required': 'bg-amber-50 border-amber-300 hover:border-amber-500',
};

export default function LiveRoomStatusPage() {
  const navigate = useNavigate();
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const roomsAll = useHotelStore((s) => s.rooms);
  const checkIns = useHotelStore((s) => s.checkIns);
  const updateRoomStatus = useHotelStore((s) => s.updateRoomStatus);
  const updateRoom = useHotelStore((s) => s.updateRoom);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [tariffEdit, setTariffEdit] = useState('');

  const rooms = useMemo(() => {
    const byBranch = activeBranchId === 'ALL' ? roomsAll : roomsAll.filter((r) => r.branchId === activeBranchId);
    return statusFilter === 'ALL' ? byBranch : byBranch.filter((r) => r.status === statusFilter);
  }, [roomsAll, activeBranchId, statusFilter]);

  const floors = useMemo(() => {
    const map = {};
    rooms.forEach((r) => {
      if (!map[r.floor]) map[r.floor] = [];
      map[r.floor].push(r);
    });
    return Object.entries(map).sort((a, b) => Number(a[0]) - Number(b[0]));
  }, [rooms]);

  const activeGuestForRoom = (roomId) =>
    checkIns.find((c) => c.roomId === roomId && c.status === 'Active');

  const openRoom = (room) => {
    setSelectedRoom(room);
    setTariffEdit(String(room.baseTariff));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Live Room Status Grid"
        subtitle="Floor-wise visual room status board — click any room for details and quick actions"
        actions={
          <button
            onClick={() => navigate('/front-office/rooms')}
            className="px-3.5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Manage Room Inventory
          </button>
        }
      />

      {/* Status Legend & Filter */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
        <button
          onClick={() => setStatusFilter('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            statusFilter === 'ALL' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
          }`}
        >
          All ({roomsAll.filter((r) => activeBranchId === 'ALL' || r.branchId === activeBranchId).length})
        </button>
        {ROOM_STATUSES.map((st) => {
          const count = roomsAll.filter(
            (r) => (activeBranchId === 'ALL' || r.branchId === activeBranchId) && r.status === st
          ).length;
          return (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-all ${
                statusFilter === st ? 'ring-2 ring-blue-500 font-semibold' : ''
              } ${CARD_STYLES[st]}`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {/* Floor-wise Grid */}
      {floors.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          No rooms match the selected filter.
        </div>
      ) : (
        floors.map(([floor, floorRooms]) => (
          <div key={floor} className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Floor {floor} ({floorRooms.length} Rooms)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {floorRooms.map((room) => {
                const guest = activeGuestForRoom(room.id);
                return (
                  <div
                    key={room.id}
                    onClick={() => openRoom(room)}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition-all shadow-2xs ${CARD_STYLES[room.status]}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-slate-900">{room.roomNumber}</span>
                      <BedDouble className="w-4 h-4 text-slate-600" />
                    </div>
                    <div className="text-[11px] font-medium text-slate-700 truncate mt-0.5">{room.category}</div>
                    <div className="mt-2 text-xs font-semibold text-slate-900">{formatINR(room.baseTariff, false)}/nt</div>
                    <div className="mt-2">
                      <StatusBadge status={room.status} />
                    </div>
                    {guest && (
                      <div className="mt-1.5 text-[11px] text-red-800 font-medium truncate">
                        {guest.guestName}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      {/* Room Details & Actions Modal */}
      <Modal
        open={Boolean(selectedRoom)}
        onClose={() => setSelectedRoom(null)}
        title={selectedRoom ? `Room ${selectedRoom.roomNumber} — ${selectedRoom.category}` : ''}
        subtitle={selectedRoom ? `Floor ${selectedRoom.floor} • ${selectedRoom.bedType} • ${selectedRoom.acType}` : ''}
      >
        {selectedRoom && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-slate-500">Current Status</div>
                <div className="mt-1"><StatusBadge status={selectedRoom.status} /></div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-slate-500 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Max Occupancy</div>
                <div className="mt-1 font-semibold text-slate-900">{selectedRoom.maxOccupancy} Guests</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-slate-500 flex items-center gap-1"><IndianRupee className="w-3.5 h-3.5" /> Base / Weekend</div>
                <div className="mt-1 font-semibold text-slate-900">
                  {formatINR(selectedRoom.baseTariff, false)} / {formatINR(selectedRoom.weekendTariff, false)}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1.5">Amenities</div>
              <div className="flex flex-wrap gap-1.5">
                {(selectedRoom.amenities || []).map((a) => (
                  <span key={a} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md text-xs">{a}</span>
                ))}
              </div>
            </div>

            {activeGuestForRoom(selectedRoom.id) && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs">
                <div className="font-semibold text-red-900">Active Guest Folio</div>
                <div className="mt-1 text-red-800">
                  Guest: <strong>{activeGuestForRoom(selectedRoom.id).guestName}</strong> ({activeGuestForRoom(selectedRoom.id).guestMobile})
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => {
                      setSelectedRoom(null);
                      navigate('/front-office/check-out');
                    }}
                    className="px-3 py-1.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700"
                  >
                    Proceed to Check-Out
                  </button>
                </div>
              </div>
            )}

            {/* Quick Status Update */}
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">Change Room Status</div>
              <div className="flex flex-wrap gap-2">
                {ROOM_STATUSES.map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      updateRoomStatus(selectedRoom.id, st);
                      setSelectedRoom({ ...selectedRoom, status: st });
                      toast.success(`Room ${selectedRoom.roomNumber} marked as ${st}`);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      selectedRoom.status === st ? 'ring-2 ring-blue-600 font-bold' : ''
                    } ${CARD_STYLES[st]}`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Tariff Modification */}
            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Modify Base Tariff (₹)</label>
                <input
                  type="number"
                  value={tariffEdit}
                  onChange={(e) => setTariffEdit(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg w-36"
                />
              </div>
              <button
                onClick={() => {
                  updateRoom(selectedRoom.id, { baseTariff: Number(tariffEdit) || selectedRoom.baseTariff });
                  toast.success(`Tariff updated for Room ${selectedRoom.roomNumber}`);
                  setSelectedRoom(null);
                }}
                className="px-4 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
              >
                Save Tariff
              </button>
              {selectedRoom.status === 'Available' && (
                <button
                  onClick={() => {
                    setSelectedRoom(null);
                    navigate('/front-office/check-in');
                  }}
                  className="ml-auto px-4 py-1.5 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700"
                >
                  Check-In Guest
                </button>
              )}
              <button
                onClick={() => {
                  updateRoomStatus(selectedRoom.id, 'Maintenance', 'Blocked for maintenance');
                  toast.success(`Room ${selectedRoom.roomNumber} blocked for maintenance`);
                  setSelectedRoom(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50"
              >
                <Wrench className="w-3.5 h-3.5" /> Block Maintenance
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
