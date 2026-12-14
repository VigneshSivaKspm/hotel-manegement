import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Printer } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatINR } from '../../utils/formatters';

export function EmployeesPage({ mode = 'directory' }) {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const employeesAll = useHotelStore((s) => s.employees);
  const addEmployee = useHotelStore((s) => s.addEmployee);
  const updateAttendance = useHotelStore((s) => s.updateAttendance);

  const [modalOpen, setModalOpen] = useState(false);
  const [slipEmp, setSlipEmp] = useState(null);
  const [pfPercent, setPfPercent] = useState(12);
  const [form, setForm] = useState({
    name: '', department: 'Reception', designation: 'Front Office Executive', mobile: '', email: '', salary: 22000, shift: 'Morning (7AM - 3PM)',
  });

  const employees = useMemo(
    () => (activeBranchId === 'ALL' ? employeesAll : employeesAll.filter((e) => e.branchId === activeBranchId)),
    [employeesAll, activeBranchId]
  );

  const handleAdd = (e) => {
    e.preventDefault();
    addEmployee({
      branchId: activeBranchId === 'ALL' ? 'br-blr' : activeBranchId,
      ...form,
      salary: Number(form.salary),
      joiningDate: new Date().toISOString().slice(0, 10),
    });
    toast.success(`Employee ${form.name} added!`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={
          mode === 'attendance'
            ? 'Staff Attendance Register'
            : mode === 'shifts'
            ? 'Shift Management'
            : mode === 'payroll'
            ? 'Payroll & Salary Slips'
            : 'Employee Directory (40+ Staff)'
        }
        subtitle="Manage hotel staff across 8 departments, attendance, shifts & configurable payroll deductions"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> Add Employee
          </button>
        }
      />

      <DataTable
        data={employees}
        searchPlaceholder="Search employee name, ID, department..."
        columns={[
          { key: 'id', label: 'Emp ID', render: (e) => <span className="font-semibold">{e.id}</span> },
          { key: 'name', label: 'Name', render: (e) => <div><div className="font-medium text-slate-900">{e.name}</div><div className="text-xs text-slate-500">{e.mobile}</div></div> },
          { key: 'department', label: 'Department' },
          { key: 'designation', label: 'Designation' },
          { key: 'shift', label: 'Shift' },
          { key: 'salary', label: 'Monthly Salary', align: 'right', render: (e) => formatINR(e.salary, false) },
          {
            key: 'attendanceToday',
            label: 'Attendance',
            render: (e) => (
              <select
                value={e.attendanceToday}
                onChange={(ev) => {
                  updateAttendance(e.id, ev.target.value);
                  toast.success(`${e.name} marked ${ev.target.value}`);
                }}
                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
              >
                <option>Present</option>
                <option>Leave</option>
                <option>Half-Day</option>
              </select>
            ),
          },
          {
            key: 'slip',
            label: 'Salary Slip',
            render: (e) => (
              <button onClick={() => setSlipEmp(e)} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded">
                <Printer className="w-3.5 h-3.5" /> Slip
              </button>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Employee" size="md">
        <form onSubmit={handleAdd} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg" />
            <input required placeholder="Mobile *" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg" />
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg">
              {['Reception', 'Administration', 'Restaurant', 'Kitchen', 'Housekeeping', 'Maintenance', 'Accounts', 'Security'].map((d) => <option key={d}>{d}</option>)}
            </select>
            <input placeholder="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg" />
            <input type="number" placeholder="Salary (₹)" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg" />
            <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg">
              <option>Morning (7AM - 3PM)</option>
              <option>Afternoon (3PM - 11PM)</option>
              <option>Night (11PM - 7AM)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Save Employee</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(slipEmp)} onClose={() => setSlipEmp(null)} title="Printable Salary Slip" size="md">
        {slipEmp && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between no-print">
              <label className="font-semibold text-slate-700">Configurable Deduction (%):</label>
              <input type="number" min="0" max="30" value={pfPercent} onChange={(e) => setPfPercent(Number(e.target.value))} className="w-20 px-2 py-1 border border-slate-300 rounded" />
            </div>
            <div className="p-4 border border-slate-300 rounded-xl space-y-2">
              <div className="font-bold text-base text-slate-900">GRAND ELITE HOTEL — Salary Slip</div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                <div><strong>Employee:</strong> {slipEmp.name} ({slipEmp.id})</div>
                <div><strong>Department:</strong> {slipEmp.department}</div>
                <div><strong>Designation:</strong> {slipEmp.designation}</div>
                <div><strong>Status:</strong> <StatusBadge status={slipEmp.attendanceToday} /></div>
              </div>
              <div className="pt-3 border-t border-slate-200 space-y-1">
                <div className="flex justify-between"><span>Gross Salary:</span><strong>{formatINR(slipEmp.salary)}</strong></div>
                <div className="flex justify-between text-red-600"><span>Deductions ({pfPercent}%):</span><strong>-{formatINR((slipEmp.salary * pfPercent) / 100)}</strong></div>
                <div className="flex justify-between text-sm font-bold pt-1 border-t border-slate-200">
                  <span>Net Payable:</span>
                  <span>{formatINR(slipEmp.salary - (slipEmp.salary * pfPercent) / 100)}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end no-print">
              <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white rounded-lg font-semibold">
                <Printer className="w-4 h-4" /> Print Salary Slip
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
