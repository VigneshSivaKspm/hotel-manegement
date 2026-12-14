import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { addDaysISO, formatDateIN, todayISO } from '../../utils/formatters';

export default function CalendarPage() {
  const navigate = useNavigate();
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const roomsAll = useHotelStore((s) => s.rooms);
  const reservationsAll = useHotelStore((s) => s.reservations);

  const [viewMode, setViewMode] = useState('Weekly'); // Daily | Weekly | Monthly
  const [anchorDate, setAnchorDate] = useState(todayISO());

  const rooms = useMemo(
    () => (activeBranchId === 'ALL' ? roomsAll : roomsAll.filter((r) => r.branchId === activeBranchId)).slice(0, 24),
    [roomsAll, activeBranchId]
  );

  const reservations = useMemo(
    () =>
      (activeBranchId === 'ALL' ? reservationsAll : reservationsAll.filter((r) => r.branchId === activeBranchId)).filter(
        (r) => !['Cancelled', 'No-Show'].includes(r.status)
      ),
    [reservationsAll, activeBranchId]
  );

  const dates = useMemo(() => {
    const count = viewMode === 'Daily' ? 1 : viewMode === 'Weekly' ? 7 : 14;
    return Array.from({ length: count }, (_, i) => addDaysISO(anchorDate, i));
  }, [viewMode, anchorDate]);

  const shiftDate = (delta) => setAnchorDate((d) => addDaysISO(d, delta));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Booking Calendar"
        subtitle="Visual room occupancy & reservation timeline across Daily, Weekly, and Monthly views"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {['Daily', 'Weekly', 'Monthly'].map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  viewMode === m ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
            <div className="flex items-center gap-1 ml-2">
              <button onClick={() => shiftDate(-7)} className="p-1.5 border border-slate-300 rounded-lg bg-white hover:bg-slate-50">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setAnchorDate(todayISO())} className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs font-medium">
                Today
              </button>
              <button onClick={() => shiftDate(7)} className="p-1.5 border border-slate-300 rounded-lg bg-white hover:bg-slate-50">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => navigate('/front-office/reservations')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" /> New Booking
            </button>
          </div>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="sticky left-0 bg-slate-50 px-3 py-2.5 text-left font-semibold text-slate-700 border-r border-slate-200 min-w-[140px]">
                Room
              </th>
              {dates.map((d) => (
                <th key={d} className="px-2.5 py-2.5 text-center font-semibold text-slate-600 border-r border-slate-200 min-w-[100px]">
                  {formatDateIN(d)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rooms.map((rm) => (
              <tr key={rm.id} className="hover:bg-slate-50/50">
                <td className="sticky left-0 bg-white px-3 py-2.5 border-r border-slate-200 font-medium text-slate-900">
                  <div>Room {rm.roomNumber}</div>
                  <div className="text-[10px] text-slate-500">{rm.category}</div>
                </td>
                {dates.map((d) => {
                  const res = reservations.find(
                    (r) => r.roomIds.includes(rm.id) && d >= r.checkInDate && d < r.checkOutDate
                  );
                  return (
                    <td key={d} className="p-1 border-r border-slate-100 align-middle">
                      {res ? (
                        <div
                          onClick={() => navigate('/front-office/reservations')}
                          className={`px-2 py-1.5 rounded-md text-[11px] font-medium truncate cursor-pointer ${
                            res.status === 'Checked-In'
                              ? 'bg-red-100 text-red-800 border border-red-200'
                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                          }`}
                          title={`${res.guestName} (${res.id})`}
                        >
                          {res.guestName}
                        </div>
                      ) : (
                        <div className="h-7 rounded hover:bg-emerald-50/60 transition-colors" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-200 inline-block" /> Checked-In / Occupied</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-200 inline-block" /> Confirmed Reservation</span>
        <span className="flex items-center gap-1.5"><StatusBadge status="Available" /> Empty Slot</span>
      </div>
    </div>
  );
}
