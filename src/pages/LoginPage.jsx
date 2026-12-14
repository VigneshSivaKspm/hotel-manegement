import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Building2, Lock, Mail, ShieldAlert, Sparkles } from 'lucide-react';
import { useHotelStore } from '../store/useHotelStore';
import { getDefaultRouteForRole } from '../services/rbac';

const DEMO_ACCOUNTS = [
  { role: 'Super Admin', email: 'admin@demo.hotel', pass: 'Admin@123' },
  { role: 'Hotel Owner', email: 'owner@demo.hotel', pass: 'Owner@123' },
  { role: 'Hotel Manager', email: 'manager@demo.hotel', pass: 'Manager@123' },
  { role: 'Receptionist', email: 'reception@demo.hotel', pass: 'Reception@123' },
  { role: 'Billing Operator', email: 'billing@demo.hotel', pass: 'Billing@123' },
  { role: 'Restaurant Cashier', email: 'cashier@demo.hotel', pass: 'Cashier@123' },
  { role: 'Kitchen Staff', email: 'kitchen@demo.hotel', pass: 'Kitchen@123' },
  { role: 'Housekeeping Staff', email: 'housekeeping@demo.hotel', pass: 'House@123' },
  { role: 'Accountant', email: 'accounts@demo.hotel', pass: 'Accounts@123' },
  { role: 'Inventory Manager', email: 'inventory@demo.hotel', pass: 'Inventory@123' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('admin@demo.hotel');
  const [password, setPassword] = useState('Admin@123');
  const login = useHotelStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = login(email, password);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Welcome back, ${res.user.name} (${res.user.role})`);
    navigate(getDefaultRouteForRole(res.user.role), { replace: true });
  };

  const quickLogin = (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    const res = login(acc.email, acc.pass);
    if (res.ok) {
      toast.success(`Signed in as ${acc.role}`);
      navigate(getDefaultRouteForRole(res.user.role), { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200/20">
        {/* Left Brand Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-blue-600/20 border border-blue-400/30 text-blue-300 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              ENTERPRISE HOSPITALITY SUITE
            </div>

            <div className="mt-6 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
                <Building2 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">GRAND ELITE HOTEL</h1>
                <p className="text-xs text-slate-400">PMS • GST Billing • Restaurant POS • Finance</p>
              </div>
            </div>

            <p className="mt-6 text-sm text-slate-300 leading-relaxed">
              Complete commercial hospitality operations & GST-ready billing platform tailored for Indian hotels, resorts, lodges, and restaurants.
            </p>

            <div className="mt-8 space-y-3 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                3 Branches • 60 Rooms • 150 Guests • 200 Invoices Preloaded
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                Touchscreen Restaurant POS, Table Floor & Kitchen Display
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                A4 GST Tax Invoice PDF, Thermal 80mm/58mm & Excel Exports
              </div>
            </div>
          </div>

          <div className="mt-8 p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <div>
              <span className="font-semibold block text-amber-100">Demonstration Mode Only</span>
              Local browser authentication and storage are used for this demo. Production deployments must implement server-side authentication & RBAC.
            </div>
          </div>
        </div>

        {/* Right Login Form & Role Switcher */}
        <div className="lg:col-span-7 p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Sign in to Dashboard</h2>
            <p className="text-sm text-slate-500 mt-1">
              Use the default administrator credentials or click any role below to preview permissions.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                    placeholder="admin@demo.hotel"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Sign In to Grand Elite Hotel
              </button>
            </form>

            {/* Default Admin Credentials Callout */}
            <div className="mt-5 p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-slate-700">Default Admin:</span>{' '}
                <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-800">admin@demo.hotel</code>{' '}
                / <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-800">Admin@123</code>
              </div>
              <button
                type="button"
                onClick={() => quickLogin(DEMO_ACCOUNTS[0])}
                className="text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                One-Click Admin Login →
              </button>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              Quick Demo Login by Role (10 Roles)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => quickLogin(acc)}
                  className="text-left px-2.5 py-2 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/60 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-800 truncate">{acc.role}</div>
                  <div className="text-[11px] text-slate-500 truncate">{acc.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
