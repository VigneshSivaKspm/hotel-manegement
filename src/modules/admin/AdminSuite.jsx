import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, Download, Plus, RotateCcw, Save, Upload } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { ConfirmDialog, DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatDateTimeIN } from '../../utils/formatters';

export function BranchesPage() {
  const branches = useHotelStore((s) => s.branches);
  const addBranch = useHotelStore((s) => s.addBranch);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', address: '', phone: '', email: '', gstin: '', invoicePrefix: '' });

  const handleAdd = (e) => {
    e.preventDefault();
    addBranch(form);
    toast.success(`Branch ${form.name} added!`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Multi-Branch Hotel Management"
        subtitle="Manage hotel branches, branch-specific GSTINs, invoice prefixes & consolidated reporting"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> Add Branch
          </button>
        }
      />
      <DataTable
        data={branches}
        columns={[
          { key: 'code', label: 'Code', render: (b) => <span className="font-bold">{b.code}</span> },
          { key: 'name', label: 'Branch Name', render: (b) => <span className="font-medium text-slate-900">{b.name}</span> },
          { key: 'gstin', label: 'GSTIN' },
          { key: 'invoicePrefix', label: 'Invoice Prefix' },
          { key: 'phone', label: 'Contact' },
          { key: 'address', label: 'Address' },
        ]}
      />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add New Branch" size="sm">
        <form onSubmit={handleAdd} className="space-y-3 text-sm">
          <input required placeholder="Branch Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input required placeholder="Code (e.g. HYD) *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input required placeholder="GSTIN *" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input required placeholder="Invoice Prefix (e.g. GEH-HYD) *" value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Save Branch</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function UsersRolesPage() {
  const users = useHotelStore((s) => s.users);
  return (
    <div className="space-y-5">
      <PageHeader title="Users & Role-Based Permissions" subtitle="10 demonstration hospitality roles with role-scoped navigation" />
      <DataTable
        data={users}
        columns={[
          { key: 'name', label: 'Name', render: (u) => <span className="font-semibold text-slate-900">{u.name}</span> },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role', render: () => <StatusBadge status="Confirmed" /> },
          { key: 'roleName', label: 'Assigned Role', accessor: (u) => u.role, render: (u) => <span className="font-medium">{u.role}</span> },
          { key: 'active', label: 'Status', render: (u) => <StatusBadge status={u.active ? 'Active' : 'Cancelled'} /> },
        ]}
      />
    </div>
  );
}

export function ActivityLogsPage() {
  const logs = useHotelStore((s) => s.activityLogs);
  return (
    <div className="space-y-5">
      <PageHeader title="System Activity & Audit Logs" subtitle="Chronological audit trail of logins, bookings, invoices, cancellations & settings" />
      <DataTable
        data={logs}
        columns={[
          { key: 'timestamp', label: 'Timestamp', render: (l) => formatDateTimeIN(l.timestamp) },
          { key: 'user', label: 'User' },
          { key: 'role', label: 'Role' },
          { key: 'action', label: 'Action', render: (l) => <span className="font-semibold text-slate-900">{l.action}</span> },
          { key: 'details', label: 'Details' },
        ]}
      />
    </div>
  );
}

export function HotelSettingsPage({ section = 'Hotel Settings' }) {
  const settings = useHotelStore((s) => s.settings);
  const updateSettings = useHotelStore((s) => s.updateSettings);
  const [form, setForm] = useState(settings);

  const handleSave = (e) => {
    e.preventDefault();
    updateSettings(form);
    toast.success(`${section} saved successfully!`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title={section} subtitle="Configure hotel identity, GSTIN, bank & UPI details, check-in/out times & invoice terms" />
      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 max-w-4xl space-y-4 shadow-xs text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hotel Brand Name</label>
            <input value={form.hotelName} onChange={(e) => setForm({ ...form, hotelName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Registered Business Name</label>
            <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN</label>
            <input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">PAN</label>
            <input value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">UPI ID</label>
            <input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Default Check-In Time</label>
            <input type="time" value={form.defaultCheckInTime} onChange={(e) => setForm({ ...form, defaultCheckInTime: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Default Check-Out Time</label>
            <input type="time" value={form.defaultCheckOutTime} onChange={(e) => setForm({ ...form, defaultCheckOutTime: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
          <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Invoice Terms & Conditions</label>
          <textarea rows={3} value={form.invoiceTerms} onChange={(e) => setForm({ ...form, invoiceTerms: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
        </div>
        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] text-white font-semibold rounded-lg hover:bg-blue-700 cursor-pointer">
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </form>
    </div>
  );
}

export function BackupRestorePage() {
  const exportBackupJSON = useHotelStore((s) => s.exportBackupJSON);
  const importBackupJSON = useHotelStore((s) => s.importBackupJSON);
  const resetDemoData = useHotelStore((s) => s.resetDemoData);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [pendingBackup, setPendingBackup] = useState(null);

  const handleExport = () => {
    const data = exportBackupJSON();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grand_elite_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Complete database backup exported as JSON!');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        setPendingBackup(parsed);
      } catch {
        toast.error('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Data Backup, Restore & Demo Reset" subtitle="Export complete local database as JSON, validate & restore backups, or reset demo data" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">1. Export Database Backup</h3>
          <p className="text-xs text-slate-600">Download all rooms, guests, reservations, invoices, payments, inventory & settings as a JSON file.</p>
          <button onClick={handleExport} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer">
            <Download className="w-4 h-4" /> Export JSON Backup
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">2. Restore from Backup</h3>
          <p className="text-xs text-slate-600">Select a previously exported JSON backup file. Structure is validated before restoring.</p>
          <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-blue-700 cursor-pointer">
            <Upload className="w-4 h-4" /> Choose Backup JSON
            <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        <div className="bg-white rounded-xl border border-red-200 p-5 space-y-3 shadow-xs">
          <h3 className="text-sm font-bold text-red-700 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" /> 3. Reset Demo Data
          </h3>
          <p className="text-xs text-slate-600">Restore original preloaded GRAND ELITE HOTEL demonstration dataset. Current changes will be replaced.</p>
          <button onClick={() => setResetConfirmOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 cursor-pointer">
            <RotateCcw className="w-4 h-4" /> Reset Demonstration Data
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          toast.success('Original demonstration dataset restored!');
        }}
        title="Confirm Demo Data Reset"
        message="This will overwrite your current local changes and restore the original Grand Elite Hotel demonstration dataset. Continue?"
        confirmLabel="Yes, Reset Data"
        danger
      />

      <ConfirmDialog
        open={Boolean(pendingBackup)}
        onClose={() => setPendingBackup(null)}
        onConfirm={() => {
          const res = importBackupJSON(pendingBackup);
          if (!res.ok) toast.error(res.error);
          else toast.success('Database restored from backup!');
          setPendingBackup(null);
        }}
        title="Confirm Database Restore"
        message="Restoring this backup will replace all current local records. Are you sure you want to proceed?"
        confirmLabel="Restore Backup"
      />
    </div>
  );
}
