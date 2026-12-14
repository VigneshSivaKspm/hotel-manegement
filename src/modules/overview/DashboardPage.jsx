import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IndianRupee, BedDouble, DoorOpen, CalendarCheck, LogIn, LogOut,
  AlertCircle, UtensilsCrossed, TrendingDown, TrendingUp, Sparkles, Package
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar, Legend, LineChart, Line
} from 'recharts';
import { useHotelStore } from '../../store/useHotelStore';
import { PageHeader, StatCard, StatusBadge } from '../../components/ui/CommonUI';
import { addDaysISO, formatDateIN, formatINR, todayISO } from '../../utils/formatters';

const PIE_COLORS = ['#10B981', '#EF4444', '#2563EB', '#F97316', '#8B5CF6', '#64748B', '#F59E0B'];

export default function DashboardPage() {
  const navigate = useNavigate();
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const roomsAll = useHotelStore((s) => s.rooms);
  const reservationsAll = useHotelStore((s) => s.reservations);
  const invoicesAll = useHotelStore((s) => s.invoices);
  const paymentsAll = useHotelStore((s) => s.payments);
  const expensesAll = useHotelStore((s) => s.expenses);
  const housekeepingAll = useHotelStore((s) => s.housekeepingTasks);
  const inventoryAll = useHotelStore((s) => s.inventory);

  const [dateFilter, setDateFilter] = useState('This Month');
  const [customStart, setCustomStart] = useState(addDaysISO(todayISO(), -30));
  const [customEnd, setCustomEnd] = useState(todayISO());

  const today = todayISO();

  const filterByBranch = (arr) =>
    activeBranchId === 'ALL' ? arr : arr.filter((x) => x.branchId === activeBranchId);

  const rooms = useMemo(() => filterByBranch(roomsAll), [roomsAll, activeBranchId]);
  const reservations = useMemo(() => filterByBranch(reservationsAll), [reservationsAll, activeBranchId]);
  const invoices = useMemo(
    () => filterByBranch(invoicesAll).filter((i) => i.status !== 'Cancelled'),
    [invoicesAll, activeBranchId]
  );
  const payments = useMemo(() => filterByBranch(paymentsAll), [paymentsAll, activeBranchId]);
  const expenses = useMemo(() => filterByBranch(expensesAll), [expensesAll, activeBranchId]);
  const housekeeping = useMemo(() => filterByBranch(housekeepingAll), [housekeepingAll, activeBranchId]);
  const inventory = useMemo(() => filterByBranch(inventoryAll), [inventoryAll, activeBranchId]);

  const dateRange = useMemo(() => {
    if (dateFilter === 'Today') return { start: today, end: today };
    if (dateFilter === 'Yesterday') {
      const y = addDaysISO(today, -1);
      return { start: y, end: y };
    }
    if (dateFilter === 'This Week') return { start: addDaysISO(today, -6), end: today };
    if (dateFilter === 'This Month') return { start: addDaysISO(today, -29), end: today };
    if (dateFilter === 'This Year') return { start: addDaysISO(today, -364), end: today };
    return { start: customStart, end: customEnd };
  }, [dateFilter, customStart, customEnd, today]);

  const inRange = (d) => d >= dateRange.start && d <= dateRange.end;

  // KPI Calculations from actual records
  const kpis = useMemo(() => {
    const todayRevenue = invoices
      .filter((i) => i.invoiceDate === today)
      .reduce((s, i) => s + (i.grandTotal || 0), 0);

    const periodInvoices = invoices.filter((i) => inRange(i.invoiceDate));
    const monthlyRevenue = periodInvoices.reduce((s, i) => s + (i.grandTotal || 0), 0);

    const totalRooms = rooms.length;
    const occupiedRooms = rooms.filter((r) => r.status === 'Occupied').length;
    const availableRooms = rooms.filter((r) => r.status === 'Available').length;
    const reservedRooms = rooms.filter((r) => r.status === 'Reserved').length;

    const todayCheckIns = reservations.filter((r) => r.checkInDate === today && r.status !== 'Cancelled').length;
    const todayCheckOuts = reservations.filter((r) => r.checkOutDate === today && r.status === 'Checked-In').length;

    const pendingPayments = invoices.reduce((s, i) => s + (i.balanceDue || 0), 0);
    const restaurantSales = periodInvoices
      .filter((i) => i.billCategory === 'Restaurant Bill' || i.billCategory === 'Room Service')
      .reduce((s, i) => s + (i.grandTotal || 0), 0);

    const todayExpenses = expenses
      .filter((e) => e.date === today)
      .reduce((s, e) => s + (e.amount || 0), 0);

    const periodExpenses = expenses
      .filter((e) => inRange(e.date))
      .reduce((s, e) => s + (e.amount || 0), 0);

    const estimatedProfit = monthlyRevenue - periodExpenses;

    return {
      todayRevenue,
      monthlyRevenue,
      totalRooms,
      occupiedRooms,
      availableRooms,
      reservedRooms,
      todayCheckIns,
      todayCheckOuts,
      pendingPayments,
      restaurantSales,
      todayExpenses,
      estimatedProfit,
    };
  }, [invoices, rooms, reservations, expenses, today, dateRange]);

  // Charts Data
  const revenueTrendData = useMemo(() => {
    const days = [];
    for (let d = 13; d >= 0; d--) {
      const iso = addDaysISO(today, -d);
      const rev = invoices.filter((i) => i.invoiceDate === iso).reduce((s, i) => s + i.grandTotal, 0);
      const rest = invoices
        .filter((i) => i.invoiceDate === iso && (i.billCategory === 'Restaurant Bill' || i.billCategory === 'Room Service'))
        .reduce((s, i) => s + i.grandTotal, 0);
      days.push({
        date: iso.slice(5),
        Revenue: Math.round(rev),
        Restaurant: Math.round(rest),
      });
    }
    return days;
  }, [invoices, today]);

  const occupancyPieData = useMemo(() => {
    const counts = {};
    rooms.forEach((r) => {
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [rooms]);

  const paymentMethodData = useMemo(() => {
    const map = {};
    payments.filter((p) => inRange(p.paymentDate)).forEach((p) => {
      map[p.paymentMethod] = (map[p.paymentMethod] || 0) + p.amount;
    });
    return Object.entries(map).map(([method, amount]) => ({ method, amount: Math.round(amount) }));
  }, [payments, dateRange]);

  const categoryPerfData = useMemo(() => {
    const map = {};
    rooms.forEach((r) => {
      if (!map[r.category]) map[r.category] = { category: r.category.replace(' Room', ''), Occupied: 0, Available: 0 };
      if (r.status === 'Occupied') map[r.category].Occupied += 1;
      else if (r.status === 'Available') map[r.category].Available += 1;
    });
    return Object.values(map);
  }, [rooms]);

  const incomeVsExpenseData = useMemo(() => {
    const buckets = [
      { label: 'Week 1', start: addDaysISO(today, -27), end: addDaysISO(today, -21) },
      { label: 'Week 2', start: addDaysISO(today, -20), end: addDaysISO(today, -14) },
      { label: 'Week 3', start: addDaysISO(today, -13), end: addDaysISO(today, -7) },
      { label: 'Week 4', start: addDaysISO(today, -6), end: today },
    ];
    return buckets.map((b) => ({
      period: b.label,
      Income: Math.round(invoices.filter((i) => i.invoiceDate >= b.start && i.invoiceDate <= b.end).reduce((s, i) => s + i.grandTotal, 0)),
      Expenses: Math.round(expenses.filter((e) => e.date >= b.start && e.date <= b.end).reduce((s, e) => s + e.amount, 0)),
    }));
  }, [invoices, expenses, today]);

  const lowStockItems = useMemo(
    () => inventory.filter((p) => p.currentStock <= p.minStock).slice(0, 6),
    [inventory]
  );

  const upcomingCheckIns = useMemo(
    () => reservations.filter((r) => r.status === 'Confirmed' && r.checkInDate >= today).slice(0, 5),
    [reservations, today]
  );

  const upcomingCheckOuts = useMemo(
    () => reservations.filter((r) => r.status === 'Checked-In').slice(0, 5),
    [reservations]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Hotel Dashboard"
        subtitle={`Live operational & financial metrics calculated from local records (${dateFilter})`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {['Today', 'Yesterday', 'This Week', 'This Month', 'This Year', 'Custom'].map((f) => (
              <button
                key={f}
                onClick={() => setDateFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  dateFilter === f
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {f}
              </button>
            ))}
            {dateFilter === 'Custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <span className="text-xs text-slate-500">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
            )}
          </div>
        }
      />

      {/* 12 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Today's Revenue" value={formatINR(kpis.todayRevenue, false)} subtitle="All billed outlets today" icon={IndianRupee} tone="navy" onClick={() => navigate('/billing/invoices')} />
        <StatCard title={`${dateFilter} Revenue`} value={formatINR(kpis.monthlyRevenue, false)} subtitle="Recognized invoice total" icon={TrendingUp} tone="blue" onClick={() => navigate('/reports/revenue')} />
        <StatCard title="Total Rooms" value={kpis.totalRooms} subtitle={`${kpis.occupiedRooms} Occupied • ${kpis.availableRooms} Free`} icon={BedDouble} tone="navy" onClick={() => navigate('/live-rooms')} />
        <StatCard title="Occupied Rooms" value={kpis.occupiedRooms} subtitle={`${kpis.totalRooms ? Math.round((kpis.occupiedRooms / kpis.totalRooms) * 100) : 0}% Occupancy Rate`} icon={DoorOpen} tone="red" onClick={() => navigate('/live-rooms')} />

        <StatCard title="Available Rooms" value={kpis.availableRooms} subtitle="Ready for immediate check-in" icon={DoorOpen} tone="emerald" onClick={() => navigate('/front-office/walk-in')} />
        <StatCard title="Reserved Rooms" value={kpis.reservedRooms} subtitle="Held for confirmed arrivals" icon={CalendarCheck} tone="blue" onClick={() => navigate('/front-office/reservations')} />
        <StatCard title="Today's Check-Ins" value={kpis.todayCheckIns} subtitle="Scheduled arrivals today" icon={LogIn} tone="emerald" onClick={() => navigate('/front-office/check-in')} />
        <StatCard title="Today's Check-Outs" value={kpis.todayCheckOuts} subtitle="Active stays departing" icon={LogOut} tone="amber" onClick={() => navigate('/front-office/check-out')} />

        <StatCard title="Pending Payments" value={formatINR(kpis.pendingPayments, false)} subtitle="Unpaid & partial folios" icon={AlertCircle} tone="amber" onClick={() => navigate('/billing/credit-bills')} />
        <StatCard title="Restaurant Sales" value={formatINR(kpis.restaurantSales, false)} subtitle={`POS & Room Service (${dateFilter})`} icon={UtensilsCrossed} tone="purple" onClick={() => navigate('/billing/restaurant-pos')} />
        <StatCard title="Today's Expenses" value={formatINR(kpis.todayExpenses, false)} subtitle="Operational vouchers today" icon={TrendingDown} tone="red" onClick={() => navigate('/finance/expenses')} />
        <StatCard title="Est. Operating Profit" value={formatINR(kpis.estimatedProfit, false)} subtitle={`Revenue minus expenses (${dateFilter})`} icon={TrendingUp} tone={kpis.estimatedProfit >= 0 ? 'emerald' : 'red'} onClick={() => navigate('/finance/profit-loss')} />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">14-Day Revenue Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrendData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="Revenue" stroke="#2563EB" strokeWidth={2} fillOpacity={1} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Room Occupancy Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={occupancyPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {occupancyPieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Payment Method Breakdown</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentMethodData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="method" type="category" width={90} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="amount" fill="#0F172A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Room Category Performance</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryPerfData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Occupied" fill="#EF4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Available" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Income vs Expense (4 Weeks)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeVsExpenseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Income" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expenses" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Restaurant Chart & Operational Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Restaurant Revenue (14 Days)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Line type="monotone" dataKey="Restaurant" stroke="#8B5CF6" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Check-Ins & Check-Outs */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Upcoming Check-Ins & Outs</h3>
            <button onClick={() => navigate('/front-office/reservations')} className="text-xs text-blue-600 hover:underline">View All</button>
          </div>
          <div className="space-y-2.5 text-xs">
            {upcomingCheckIns.slice(0, 3).map((r) => (
              <div key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/50 border border-emerald-100">
                <div>
                  <div className="font-semibold text-slate-800">{r.guestName}</div>
                  <div className="text-slate-500">In: {formatDateIN(r.checkInDate)} • Room {r.roomNumbers.join(', ')}</div>
                </div>
                <StatusBadge status="Confirmed" />
              </div>
            ))}
            {upcomingCheckOuts.slice(0, 2).map((r) => (
              <div key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-amber-50/50 border border-amber-100">
                <div>
                  <div className="font-semibold text-slate-800">{r.guestName}</div>
                  <div className="text-slate-500">Out: {formatDateIN(r.checkOutDate)} • Room {r.roomNumbers.join(', ')}</div>
                </div>
                <StatusBadge status="Checked-In" />
              </div>
            ))}
          </div>
        </div>

        {/* Housekeeping & Low Stock Alerts */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-orange-500" />
                Pending Housekeeping ({housekeeping.filter((h) => h.status !== 'Inspected').length})
              </h3>
              <button onClick={() => navigate('/operations/housekeeping')} className="text-xs text-blue-600 hover:underline">Manage</button>
            </div>
            <div className="space-y-1.5 text-xs">
              {housekeeping.slice(0, 3).map((hk) => (
                <div key={hk.id} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                  <span className="font-medium text-slate-700">Room {hk.roomNumber} ({hk.assignedTo})</span>
                  <StatusBadge status={hk.status} />
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-red-500" />
                Low-Stock Alerts ({lowStockItems.length})
              </h3>
              <button onClick={() => navigate('/inventory/stock')} className="text-xs text-blue-600 hover:underline">Restock</button>
            </div>
            <div className="space-y-1.5 text-xs">
              {lowStockItems.slice(0, 3).map((item) => (
                <div key={item.id} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                  <span className="text-slate-700 truncate max-w-[180px]">{item.name}</span>
                  <span className="font-semibold text-red-600">{item.currentStock} / {item.minStock} {item.unit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions & Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Recent Bookings</h3>
            <button onClick={() => navigate('/front-office/reservations')} className="text-xs text-blue-600 hover:underline">All Reservations</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2">Res #</th>
                  <th className="py-2">Guest</th>
                  <th className="py-2">Room</th>
                  <th className="py-2">Total</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reservations.slice(0, 6).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 font-medium text-slate-800">{r.id}</td>
                    <td className="py-2 text-slate-700">{r.guestName}</td>
                    <td className="py-2 text-slate-600">{r.roomNumbers.join(', ')}</td>
                    <td className="py-2 font-medium">{formatINR(r.totalAmount, false)}</td>
                    <td className="py-2"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Recent Transactions</h3>
            <button onClick={() => navigate('/billing/payments')} className="text-xs text-blue-600 hover:underline">All Payments</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2">Receipt #</th>
                  <th className="py-2">Guest</th>
                  <th className="py-2">Mode</th>
                  <th className="py-2">Date</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.slice(0, 6).map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 font-medium text-slate-800">{p.receiptNumber}</td>
                    <td className="py-2 text-slate-700">{p.guestName}</td>
                    <td className="py-2 text-slate-600">{p.paymentMethod}</td>
                    <td className="py-2 text-slate-500">{formatDateIN(p.paymentDate)}</td>
                    <td className="py-2 text-right font-semibold text-emerald-700">{formatINR(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
