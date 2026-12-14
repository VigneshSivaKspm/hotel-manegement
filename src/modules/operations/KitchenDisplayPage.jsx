import React, { useMemo } from 'react';
import toast from 'react-hot-toast';
import { ChefHat, Clock } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { PageHeader, StatusBadge } from '../../components/ui/CommonUI';

const KDS_STATUSES = ['New Order', 'Accepted', 'Preparing', 'Ready', 'Served', 'Cancelled'];

export default function KitchenDisplayPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const ordersAll = useHotelStore((s) => s.kitchenOrders);
  const updateKOTStatus = useHotelStore((s) => s.updateKOTStatus);

  const orders = useMemo(
    () =>
      (activeBranchId === 'ALL' ? ordersAll : ordersAll.filter((o) => o.branchId === activeBranchId)).filter(
        (o) => o.status !== 'Served' && o.status !== 'Cancelled'
      ),
    [ordersAll, activeBranchId]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kitchen Display System (KDS)"
        subtitle="Live KOT queue synced with Restaurant POS — track preparation and mark orders Ready/Served"
      />

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          No active kitchen orders in queue. Generate a KOT from Restaurant POS to see it here.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((ord) => {
            const elapsedMins = Math.max(1, Math.round((Date.now() - new Date(ord.createdAt).getTime()) / 60000));
            return (
              <div key={ord.id} className="bg-white rounded-xl border-2 border-slate-200 p-4 shadow-xs flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <ChefHat className="w-4 h-4 text-blue-600" />
                      <span className="font-bold text-slate-900">{ord.kotNumber}</span>
                    </div>
                    <StatusBadge status={ord.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
                    <span>{ord.tableNumber ? `Table ${ord.tableNumber}` : ord.roomNumber ? `Room ${ord.roomNumber}` : ord.orderType}</span>
                    <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                      <Clock className="w-3.5 h-3.5" /> {elapsedMins}m ago
                    </span>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-xs">
                    {ord.items.map((it, i) => (
                      <li key={i} className="flex justify-between p-1.5 bg-slate-50 rounded">
                        <span className="font-medium text-slate-800">{it.name} {it.instructions ? `(${it.instructions})` : ''}</span>
                        <span className="font-bold text-slate-900">x{it.quantity}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {KDS_STATUSES.map((st) => (
                    <button
                      key={st}
                      onClick={() => {
                        updateKOTStatus(ord.id, st);
                        toast.success(`${ord.kotNumber} -> ${st}`);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                        ord.status === st ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
