import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useHotelStore } from './store/useHotelStore';

import LoginPage from './pages/LoginPage';
import DashboardLayout from './layouts/DashboardLayout';

// Overview
import DashboardPage from './modules/overview/DashboardPage';
import LiveRoomStatusPage from './modules/overview/LiveRoomStatusPage';
import CalendarPage from './modules/overview/CalendarPage';

// Front Office
import ReservationsPage from './modules/frontOffice/ReservationsPage';
import CheckInPage from './modules/frontOffice/CheckInPage';
import CheckOutPage from './modules/frontOffice/CheckOutPage';
import GuestsPage from './modules/frontOffice/GuestsPage';
import RoomsManagementPage from './modules/frontOffice/RoomsManagementPage';

// Billing & POS
import NewBillPage from './modules/billing/NewBillPage';
import InvoicesListPage from './modules/billing/InvoicesListPage';
import PaymentsPage from './modules/billing/PaymentsPage';
import RestaurantPOSPage from './modules/billing/RestaurantPOSPage';

// Operations
import { BanquetPage, HousekeepingPage, LaundryPage, MaintenancePage } from './modules/operations/OperationsSuite';
import RestaurantTablesPage from './modules/operations/RestaurantTablesPage';
import KitchenDisplayPage from './modules/operations/KitchenDisplayPage';

// Inventory
import { InventoryProductsPage, PurchaseOrdersPage, SuppliersPage } from './modules/inventory/InventorySuite';

// Finance
import { AccountsLedgerPage, CashRegisterPage, DailyClosingPage, ExpensesPage, IncomePage } from './modules/finance/FinanceSuite';

// HR
import { EmployeesPage } from './modules/hr/HRSuite';

// Reports
import ReportsPage from './modules/reports/ReportsPage';

// Admin
import { ActivityLogsPage, BackupRestorePage, BranchesPage, HotelSettingsPage, UsersRolesPage } from './modules/admin/AdminSuite';

function ProtectedRoute({ children }) {
  const currentUser = useHotelStore((s) => s.currentUser);
  if (!currentUser) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />

          {/* OVERVIEW */}
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="live-rooms" element={<LiveRoomStatusPage />} />
          <Route path="calendar" element={<CalendarPage />} />

          {/* FRONT OFFICE */}
          <Route path="front-office/reservations" element={<ReservationsPage defaultMode="all" />} />
          <Route path="front-office/check-in" element={<CheckInPage />} />
          <Route path="front-office/check-out" element={<CheckOutPage />} />
          <Route path="front-office/walk-in" element={<ReservationsPage defaultMode="walkin" />} />
          <Route path="front-office/guests" element={<GuestsPage />} />
          <Route path="front-office/groups" element={<ReservationsPage defaultMode="group" />} />
          <Route path="front-office/rooms" element={<RoomsManagementPage />} />

          {/* BILLING & POS */}
          <Route path="billing/new" element={<NewBillPage defaultCategory="Service Bill" />} />
          <Route path="billing/room" element={<NewBillPage defaultCategory="Room Bill" />} />
          <Route path="billing/restaurant-pos" element={<RestaurantPOSPage defaultOrderType="Dine-In" />} />
          <Route path="billing/services" element={<NewBillPage defaultCategory="Additional Service" />} />
          <Route path="billing/invoices" element={<InvoicesListPage mode="all" />} />
          <Route path="billing/payments" element={<PaymentsPage />} />
          <Route path="billing/credit-bills" element={<InvoicesListPage mode="credit" />} />
          <Route path="billing/refunds" element={<InvoicesListPage mode="refunds" />} />
          <Route path="billing/credit-notes" element={<InvoicesListPage mode="credit-notes" />} />

          {/* HOTEL OPERATIONS */}
          <Route path="operations/housekeeping" element={<HousekeepingPage />} />
          <Route path="operations/laundry" element={<LaundryPage />} />
          <Route path="operations/maintenance" element={<MaintenancePage />} />
          <Route path="operations/room-service" element={<RestaurantPOSPage defaultOrderType="Room Service" />} />
          <Route path="operations/tables" element={<RestaurantTablesPage />} />
          <Route path="operations/kitchen" element={<KitchenDisplayPage />} />
          <Route path="operations/banquet" element={<BanquetPage />} />

          {/* INVENTORY & PURCHASE */}
          <Route path="inventory/products" element={<InventoryProductsPage mode="products" />} />
          <Route path="inventory/stock" element={<InventoryProductsPage mode="stock" />} />
          <Route path="inventory/categories" element={<InventoryProductsPage mode="categories" />} />
          <Route path="inventory/suppliers" element={<SuppliersPage />} />
          <Route path="inventory/purchase-orders" element={<PurchaseOrdersPage />} />
          <Route path="inventory/transactions" element={<InventoryProductsPage mode="transactions" />} />
          <Route path="inventory/wastage" element={<InventoryProductsPage mode="wastage" />} />

          {/* FINANCE */}
          <Route path="finance/income" element={<IncomePage />} />
          <Route path="finance/expenses" element={<ExpensesPage />} />
          <Route path="finance/cash-register" element={<CashRegisterPage />} />
          <Route path="finance/receivable" element={<AccountsLedgerPage mode="receivable" />} />
          <Route path="finance/payable" element={<AccountsLedgerPage mode="payable" />} />
          <Route path="finance/tax-reports" element={<AccountsLedgerPage mode="tax" />} />
          <Route path="finance/daily-closing" element={<DailyClosingPage />} />
          <Route path="finance/profit-loss" element={<AccountsLedgerPage mode="pl" />} />

          {/* HUMAN RESOURCES */}
          <Route path="hr/employees" element={<EmployeesPage mode="directory" />} />
          <Route path="hr/attendance" element={<EmployeesPage mode="attendance" />} />
          <Route path="hr/shifts" element={<EmployeesPage mode="shifts" />} />
          <Route path="hr/payroll" element={<EmployeesPage mode="payroll" />} />

          {/* REPORTS */}
          <Route path="reports/sales" element={<ReportsPage initialTab="sales" />} />
          <Route path="reports/occupancy" element={<ReportsPage initialTab="occupancy" />} />
          <Route path="reports/reservations" element={<ReportsPage initialTab="reservations" />} />
          <Route path="reports/revenue" element={<ReportsPage initialTab="revenue" />} />
          <Route path="reports/restaurant" element={<ReportsPage initialTab="restaurant" />} />
          <Route path="reports/inventory" element={<ReportsPage initialTab="inventory" />} />
          <Route path="reports/guests" element={<ReportsPage initialTab="guests" />} />
          <Route path="reports/financial" element={<ReportsPage initialTab="financial" />} />

          {/* ADMINISTRATION */}
          <Route path="admin/branches" element={<BranchesPage />} />
          <Route path="admin/users" element={<UsersRolesPage />} />
          <Route path="admin/logs" element={<ActivityLogsPage />} />
          <Route path="admin/settings" element={<HotelSettingsPage section="Hotel Settings" />} />
          <Route path="admin/tax-settings" element={<HotelSettingsPage section="Tax & GST Settings" />} />
          <Route path="admin/invoice-settings" element={<HotelSettingsPage section="Invoice & Printer Settings" />} />
          <Route path="admin/backup" element={<BackupRestorePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
