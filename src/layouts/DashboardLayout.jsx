import React, { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, BedDouble, Calendar, BookOpen, LogIn, LogOut as LogOutIcon,
  UserPlus, Users, UsersRound, DoorOpen, FilePlus2, Receipt, UtensilsCrossed,
  ConciergeBell, FileSpreadsheet, CreditCard, FileWarning, RotateCcw, FileMinus,
  Sparkles, Shirt, Wrench, BellRing, ChefHat, Package, Boxes, Tags, Truck,
  ShoppingCart, ArrowLeftRight, Trash2, TrendingUp, TrendingDown, Wallet,
  Landmark, FileCheck2, Calculator, Moon, PieChart, UserCheck, CalendarCheck,
  Clock, Banknote, BarChart3, Building2, Shield, History, Settings, Percent,
  Printer, DatabaseBackup, Menu, X, Search, Bell, PlusCircle, LogOut
} from 'lucide-react';
import { useHotelStore } from '../store/useHotelStore';
import { canAccessSection } from '../services/rbac';
import { formatDateIN } from '../utils/formatters';

const NAV_SECTIONS = [
  {
    title: 'OVERVIEW',
    permKey: 'overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Live Room Status', to: '/live-rooms', icon: BedDouble },
      { label: 'Calendar', to: '/calendar', icon: Calendar },
    ],
  },
  {
    title: 'FRONT OFFICE',
    permKey: 'front_office',
    items: [
      { label: 'Reservations', to: '/front-office/reservations', icon: BookOpen },
      { label: 'Check-In', to: '/front-office/check-in', icon: LogIn },
      { label: 'Check-Out', to: '/front-office/check-out', icon: LogOutIcon },
      { label: 'Walk-In Guests', to: '/front-office/walk-in', icon: UserPlus },
      { label: 'Guest Management', to: '/front-office/guests', icon: Users },
      { label: 'Group Bookings', to: '/front-office/groups', icon: UsersRound },
      { label: 'Room Management', to: '/front-office/rooms', icon: DoorOpen },
    ],
  },
  {
    title: 'BILLING & POS',
    permKey: 'billing',
    items: [
      { label: 'New Bill', to: '/billing/new', icon: FilePlus2 },
      { label: 'Room Billing', to: '/billing/room', icon: Receipt },
      { label: 'Restaurant POS', to: '/billing/restaurant-pos', icon: UtensilsCrossed },
      { label: 'Service Billing', to: '/billing/services', icon: ConciergeBell },
      { label: 'All Invoices', to: '/billing/invoices', icon: FileSpreadsheet },
      { label: 'Payments', to: '/billing/payments', icon: CreditCard },
      { label: 'Credit Bills', to: '/billing/credit-bills', icon: FileWarning },
      { label: 'Refunds', to: '/billing/refunds', icon: RotateCcw },
      { label: 'Credit Notes', to: '/billing/credit-notes', icon: FileMinus },
    ],
  },
  {
    title: 'HOTEL OPERATIONS',
    permKey: 'operations',
    items: [
      { label: 'Housekeeping', to: '/operations/housekeeping', icon: Sparkles },
      { label: 'Laundry', to: '/operations/laundry', icon: Shirt },
      { label: 'Maintenance', to: '/operations/maintenance', icon: Wrench },
      { label: 'Room Service', to: '/operations/room-service', icon: BellRing },
      { label: 'Restaurant Tables', to: '/operations/tables', icon: UtensilsCrossed },
      { label: 'Kitchen Display (KDS)', to: '/operations/kitchen', icon: ChefHat },
      { label: 'Banquet & Events', to: '/operations/banquet', icon: CalendarCheck },
    ],
  },
  {
    title: 'INVENTORY & PURCHASE',
    permKey: 'inventory',
    items: [
      { label: 'Products', to: '/inventory/products', icon: Package },
      { label: 'Stock Management', to: '/inventory/stock', icon: Boxes },
      { label: 'Categories', to: '/inventory/categories', icon: Tags },
      { label: 'Suppliers', to: '/inventory/suppliers', icon: Truck },
      { label: 'Purchase Orders', to: '/inventory/purchase-orders', icon: ShoppingCart },
      { label: 'Stock Transactions', to: '/inventory/transactions', icon: ArrowLeftRight },
      { label: 'Wastage Management', to: '/inventory/wastage', icon: Trash2 },
    ],
  },
  {
    title: 'FINANCE',
    permKey: 'finance',
    items: [
      { label: 'Income', to: '/finance/income', icon: TrendingUp },
      { label: 'Expenses', to: '/finance/expenses', icon: TrendingDown },
      { label: 'Cash Register', to: '/finance/cash-register', icon: Wallet },
      { label: 'Accounts Receivable', to: '/finance/receivable', icon: Landmark },
      { label: 'Accounts Payable', to: '/finance/payable', icon: FileCheck2 },
      { label: 'Tax Reports', to: '/finance/tax-reports', icon: Calculator },
      { label: 'Daily Closing', to: '/finance/daily-closing', icon: Moon },
      { label: 'Profit & Loss', to: '/finance/profit-loss', icon: PieChart },
    ],
  },
  {
    title: 'HUMAN RESOURCES',
    permKey: 'hr',
    items: [
      { label: 'Employees', to: '/hr/employees', icon: UserCheck },
      { label: 'Attendance', to: '/hr/attendance', icon: CalendarCheck },
      { label: 'Shift Management', to: '/hr/shifts', icon: Clock },
      { label: 'Payroll', to: '/hr/payroll', icon: Banknote },
    ],
  },
  {
    title: 'REPORTS',
    permKey: 'reports',
    items: [
      { label: 'Sales Reports', to: '/reports/sales', icon: BarChart3 },
      { label: 'Room Occupancy Reports', to: '/reports/occupancy', icon: BedDouble },
      { label: 'Reservation Reports', to: '/reports/reservations', icon: BookOpen },
      { label: 'Revenue Reports', to: '/reports/revenue', icon: TrendingUp },
      { label: 'Restaurant Reports', to: '/reports/restaurant', icon: UtensilsCrossed },
      { label: 'Inventory Reports', to: '/reports/inventory', icon: Package },
      { label: 'Guest Reports', to: '/reports/guests', icon: Users },
      { label: 'Financial Reports', to: '/reports/financial', icon: PieChart },
    ],
  },
  {
    title: 'ADMINISTRATION',
    permKey: 'admin_limited',
    items: [
      { label: 'Branch Management', to: '/admin/branches', icon: Building2 },
      { label: 'Users & Roles', to: '/admin/users', icon: Shield },
      { label: 'Activity Logs', to: '/admin/logs', icon: History },
      { label: 'Hotel Settings', to: '/admin/settings', icon: Settings },
      { label: 'Tax Settings', to: '/admin/tax-settings', icon: Percent },
      { label: 'Invoice Settings', to: '/admin/invoice-settings', icon: Printer },
      { label: 'Backup & Restore', to: '/admin/backup', icon: DatabaseBackup },
    ],
  },
];

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const navigate = useNavigate();
  const currentUser = useHotelStore((s) => s.currentUser);
  const logout = useHotelStore((s) => s.logout);
  const branches = useHotelStore((s) => s.branches);
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const setActiveBranch = useHotelStore((s) => s.setActiveBranch);
  const settings = useHotelStore((s) => s.settings);
  const notifications = useHotelStore((s) => s.notifications);
  const markNotificationRead = useHotelStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useHotelStore((s) => s.markAllNotificationsRead);
  const guests = useHotelStore((s) => s.guests);
  const rooms = useHotelStore((s) => s.rooms);
  const invoices = useHotelStore((s) => s.invoices);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const visibleSections = useMemo(() => {
    const role = currentUser?.role;
    return NAV_SECTIONS.filter((sec) => {
      if (canAccessSection(role, sec.permKey)) return true;
      if (role === 'Restaurant Cashier' && sec.title === 'BILLING & POS') return true;
      if (role === 'Kitchen Staff' && sec.title === 'HOTEL OPERATIONS') return true;
      if (role === 'Housekeeping Staff' && sec.title === 'HOTEL OPERATIONS') return true;
      if (role === 'Receptionist' && (sec.title === 'BILLING & POS' || sec.title === 'HOTEL OPERATIONS')) return true;
      if (role === 'Billing Operator' && (sec.title === 'FRONT OFFICE' || sec.title === 'REPORTS')) return true;
      return false;
    });
  }, [currentUser]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results = [];
    rooms
      .filter((r) => r.roomNumber.toLowerCase().includes(q) || r.category.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((r) => results.push({ type: 'Room', label: `Room ${r.roomNumber} (${r.status})`, to: '/live-rooms' }));
    guests
      .filter((g) => g.fullName.toLowerCase().includes(q) || g.mobile.includes(q))
      .slice(0, 3)
      .forEach((g) => results.push({ type: 'Guest', label: `${g.fullName} — ${g.mobile}`, to: '/front-office/guests' }));
    invoices
      .filter((i) => i.invoiceNumber.toLowerCase().includes(q) || i.guestName.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((i) => results.push({ type: 'Invoice', label: `${i.invoiceNumber} (${i.guestName})`, to: '/billing/invoices' }));
    return results;
  }, [searchQuery, rooms, guests, invoices]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#0F172A] text-slate-300 flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-[70px]' : 'lg:w-64'
        } ${mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0 text-white font-bold shadow-sm">
              GE
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold text-white tracking-tight truncate">
                  {settings.hotelName}
                </div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider">Hospitality SaaS</div>
              </div>
            )}
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
          {visibleSections.map((sec) => (
            <div key={sec.title}>
              {!sidebarCollapsed && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
                  {sec.title}
                </div>
              )}
              <div className="space-y-0.5">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#2563EB] text-white shadow-xs'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Collapse Toggle */}
        <div className="hidden lg:flex p-3 border-t border-slate-800 items-center justify-between text-xs text-slate-400">
          {!sidebarCollapsed && <span>v1.0 Demo Build</span>}
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            title="Toggle Sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Branch Selector */}
            <div className="relative flex items-center">
              <Building2 className="w-4 h-4 text-slate-500 absolute left-2.5 pointer-events-none" />
              <select
                value={activeBranchId}
                onChange={(e) => setActiveBranch(e.target.value)}
                className="pl-8 pr-7 py-1.5 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 max-w-[200px] sm:max-w-xs"
              >
                <option value="ALL">All Branches (Consolidated)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Global Search */}
            <div className="hidden md:block relative w-64 lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rooms, guests, invoices..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50">
                  {searchResults.map((res, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setSearchQuery('');
                        navigate(res.to);
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 flex items-center justify-between"
                    >
                      <span className="font-medium text-slate-800 truncate">{res.label}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{res.type}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Business Date */}
            <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>{formatDateIN(new Date().toISOString())}</span>
            </div>

            {/* Quick Billing Button */}
            <button
              onClick={() => navigate('/billing/new')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Quick Bill</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">Notifications</span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-xs text-blue-600 hover:underline font-medium"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => markNotificationRead(n.id)}
                        className={`px-4 py-3 text-xs cursor-pointer hover:bg-slate-50 ${
                          !n.read ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">{n.title}</span>
                          <span className="text-[10px] text-slate-400">{n.time}</span>
                        </div>
                        <p className="text-slate-600 mt-1">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                {currentUser?.name?.slice(0, 2).toUpperCase() || 'AD'}
              </div>
              <div className="text-left leading-tight">
                <div className="text-xs font-semibold text-slate-900">{currentUser?.name}</div>
                <div className="text-[11px] text-blue-600 font-medium">{currentUser?.role}</div>
              </div>
            </div>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
