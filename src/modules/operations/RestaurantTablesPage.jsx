import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UtensilsCrossed } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatINR } from '../../utils/formatters';

const TABLE_STATUSES = ['Available', 'Occupied', 'Reserved', 'Order Placed', 'Food Preparing', 'Bill Requested', 'Cleaning'];

export default function RestaurantTablesPage() {
  const navigate = useNavigate();
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const tablesAll = useHotelStore((s) => s.restaurantTables);
  const updateTableStatus = useHotelStore((s) => s.updateTableStatus);

  const tables = useMemo(
    () => (activeBranchId === 'ALL' ? tablesAll : tablesAll.filter((t) => t.branchId === activeBranchId)),
    [tablesAll, activeBranchId]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Restaurant Floor & Table Management"
        subtitle="Interactive floor status across 20 dining tables — manage seating, waiters & active orders"
        actions={
          <button
            onClick={() => navigate('/billing/restaurant-pos')}
            className="px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            Open Restaurant POS
          </button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {tables.map((t) => (
          <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-slate-900">{t.tableNumber}</span>
                <UtensilsCrossed className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Seats: {t.capacity} • Waiter: {t.assignedWaiter}</div>
              <div className="mt-2">
                <StatusBadge status={t.status === 'Occupied' ? 'Occupied' : t.status === 'Available' ? 'Available' : 'Reserved'} />
              </div>
              {t.orderValue > 0 && (
                <div className="mt-2 text-xs font-semibold text-blue-700">
                  Order: {formatINR(t.orderValue)} ({t.currentOrderId})
                </div>
              )}
            </div>

            <select
              value={t.status}
              onChange={(e) => {
                updateTableStatus(t.id, e.target.value);
                toast.success(`${t.tableNumber} marked as ${e.target.value}`);
              }}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50"
            >
              {TABLE_STATUSES.map((st) => <option key={st}>{st}</option>)}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
