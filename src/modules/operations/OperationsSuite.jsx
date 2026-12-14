import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatDateIN, formatINR, todayISO } from '../../utils/formatters';

export function HousekeepingPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const tasksAll = useHotelStore((s) => s.housekeepingTasks);
  const roomsAll = useHotelStore((s) => s.rooms);
  const updateHousekeepingTask = useHotelStore((s) => s.updateHousekeepingTask);
  const addHousekeepingTask = useHotelStore((s) => s.addHousekeepingTask);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ roomNumber: '', assignedTo: 'Lakshmi Devi', priority: 'Normal', notes: '' });

  const tasks = useMemo(
    () => (activeBranchId === 'ALL' ? tasksAll : tasksAll.filter((t) => t.branchId === activeBranchId)),
    [tasksAll, activeBranchId]
  );

  const handleCreate = (e) => {
    e.preventDefault();
    const rm = roomsAll.find((r) => r.roomNumber === form.roomNumber);
    addHousekeepingTask({
      branchId: rm?.branchId || (activeBranchId === 'ALL' ? 'br-blr' : activeBranchId),
      roomId: rm?.id || '',
      roomNumber: form.roomNumber,
      assignedTo: form.assignedTo,
      priority: form.priority,
      scheduledTime: 'Immediate',
      notes: form.notes,
    });
    toast.success(`Housekeeping task created for Room ${form.roomNumber}`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Housekeeping & Room Inspection"
        subtitle="Manage room cleaning tasks; marking a task Inspected automatically sets the room to Available"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> Assign Task
          </button>
        }
      />

      <DataTable
        data={tasks}
        searchPlaceholder="Search room number, staff..."
        columns={[
          { key: 'id', label: 'Task ID', render: (t) => <span className="font-semibold">{t.id}</span> },
          { key: 'roomNumber', label: 'Room', render: (t) => <span className="font-bold">Room {t.roomNumber}</span> },
          { key: 'assignedTo', label: 'Assigned Staff' },
          { key: 'priority', label: 'Priority' },
          { key: 'scheduledTime', label: 'Schedule' },
          { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} /> },
          {
            key: 'act',
            label: 'Update Status',
            render: (t) => (
              <select
                value={t.status}
                onChange={(e) => {
                  updateHousekeepingTask(t.id, e.target.value);
                  toast.success(
                    e.target.value === 'Inspected'
                      ? `Room ${t.roomNumber} inspected & marked Available!`
                      : `Task ${t.id} -> ${e.target.value}`
                  );
                }}
                className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option>Pending</option>
                <option>Assigned</option>
                <option>In Progress</option>
                <option>Completed</option>
                <option>Inspected</option>
              </select>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Assign Housekeeping Task" size="sm">
        <form onSubmit={handleCreate} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Room Number *</label>
            <input required value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="e.g. 102" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned To</label>
            <input required value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
              <option>Normal</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Create Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function LaundryPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const ordersAll = useHotelStore((s) => s.laundryOrders);
  const checkIns = useHotelStore((s) => s.checkIns);
  const addLaundryOrder = useHotelStore((s) => s.addLaundryOrder);
  const updateLaundryOrder = useHotelStore((s) => s.updateLaundryOrder);
  const addFolioCharge = useHotelStore((s) => s.addFolioCharge);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ type: 'Guest Laundry', roomNumber: '', guestName: '', itemsCount: 2, amount: 300, express: false });

  const orders = useMemo(
    () => (activeBranchId === 'ALL' ? ordersAll : ordersAll.filter((o) => o.branchId === activeBranchId)),
    [ordersAll, activeBranchId]
  );

  const handleAdd = (e) => {
    e.preventDefault();
    addLaundryOrder({
      branchId: activeBranchId === 'ALL' ? 'br-blr' : activeBranchId,
      ...form,
      itemsCount: Number(form.itemsCount),
      amount: Number(form.amount),
      deliveryDate: todayISO(),
      assignedTo: 'Lakshmi Devi',
      billedToFolio: false,
    });
    toast.success('Laundry order created!');
    setModalOpen(false);
  };

  const postToFolio = (order) => {
    const ci = checkIns.find((c) => c.roomNumber === order.roomNumber && c.status === 'Active');
    if (!ci) {
      toast.error(`No active check-in found for Room ${order.roomNumber}.`);
      return;
    }
    addFolioCharge(ci.id, {
      category: 'Laundry',
      description: `Laundry (${order.itemsCount} pcs) - ${order.id}`,
      amount: order.amount,
      gstRate: 18,
    });
    updateLaundryOrder(order.id, { billedToFolio: true });
    toast.success(`Posted ${formatINR(order.amount)} to Room ${order.roomNumber} folio!`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Laundry & Linen Management"
        subtitle="Track guest laundry, express wash, hotel linen & post charges directly to guest folios"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> New Laundry Order
          </button>
        }
      />

      <DataTable
        data={orders}
        columns={[
          { key: 'id', label: 'Order #', render: (o) => <span className="font-semibold">{o.id}</span> },
          { key: 'type', label: 'Type' },
          { key: 'roomNumber', label: 'Room / Dept' },
          { key: 'guestName', label: 'Guest' },
          { key: 'itemsCount', label: 'Items', align: 'right' },
          { key: 'amount', label: 'Amount', align: 'right', render: (o) => formatINR(o.amount) },
          { key: 'status', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
          {
            key: 'act',
            label: 'Actions',
            render: (o) => (
              <div className="flex items-center gap-2">
                <select
                  value={o.status}
                  onChange={(e) => updateLaundryOrder(o.id, { status: e.target.value })}
                  className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                >
                  <option>Received</option>
                  <option>Washing</option>
                  <option>Ready</option>
                  <option>Delivered</option>
                </select>
                {o.type === 'Guest Laundry' && !o.billedToFolio && o.amount > 0 && (
                  <button onClick={() => postToFolio(o)} className="px-2.5 py-1 bg-slate-900 text-white text-xs rounded hover:bg-slate-800">
                    Post to Folio
                  </button>
                )}
                {o.billedToFolio && <span className="text-xs text-emerald-600 font-semibold">Billed</span>}
              </div>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Laundry Order" size="sm">
        <form onSubmit={handleAdd} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Order Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
              <option>Guest Laundry</option>
              <option>Hotel Linen</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room # *</label>
              <input required value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Guest Name</label>
              <input value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Items Count</label>
              <input type="number" min="1" value={form.itemsCount} onChange={(e) => setForm({ ...form, itemsCount: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
              <input type="number" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Save Order</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function MaintenancePage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const ticketsAll = useHotelStore((s) => s.maintenanceTickets);
  const addMaintenanceTicket = useHotelStore((s) => s.addMaintenanceTicket);
  const updateMaintenanceTicket = useHotelStore((s) => s.updateMaintenanceTicket);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    roomNumber: '', category: 'AC', description: '', priority: 'Medium', technician: 'Ramesh Nair', estimatedCost: 500, blockRoom: false,
  });

  const tickets = useMemo(
    () => (activeBranchId === 'ALL' ? ticketsAll : ticketsAll.filter((t) => t.branchId === activeBranchId)),
    [ticketsAll, activeBranchId]
  );

  const handleCreate = (e) => {
    e.preventDefault();
    addMaintenanceTicket({
      branchId: activeBranchId === 'ALL' ? 'br-blr' : activeBranchId,
      ...form,
      estimatedCost: Number(form.estimatedCost),
    });
    toast.success(`Maintenance ticket logged for Room ${form.roomNumber}`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Maintenance & Engineering Tickets"
        subtitle="Track electrical, plumbing, AC, furniture & internet issues with optional room blocking"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> Log Ticket
          </button>
        }
      />

      <DataTable
        data={tickets}
        columns={[
          { key: 'id', label: 'Ticket #', render: (t) => <span className="font-semibold">{t.id}</span> },
          { key: 'roomNumber', label: 'Room' },
          { key: 'category', label: 'Category' },
          { key: 'description', label: 'Issue' },
          { key: 'technician', label: 'Technician' },
          { key: 'estimatedCost', label: 'Est. Cost', align: 'right', render: (t) => formatINR(t.estimatedCost) },
          { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} /> },
          {
            key: 'act',
            label: 'Update',
            render: (t) => (
              <select
                value={t.status}
                onChange={(e) => updateMaintenanceTicket(t.id, e.target.value)}
                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
              >
                <option>Open</option>
                <option>In Progress</option>
                <option>Resolved</option>
              </select>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Maintenance Ticket" size="sm">
        <form onSubmit={handleCreate} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room # *</label>
              <input required value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>AC</option>
                <option>Electrical</option>
                <option>Plumbing</option>
                <option>Furniture</option>
                <option>Internet</option>
                <option>General</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Description *</label>
            <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Technician</label>
              <input value={form.technician} onChange={(e) => setForm({ ...form, technician: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Cost (₹)</label>
              <input type="number" value={form.estimatedCost} onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={form.blockRoom} onChange={(e) => setForm({ ...form, blockRoom: e.target.checked })} />
            Block room from new bookings during maintenance
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Submit Ticket</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function BanquetPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const bookingsAll = useHotelStore((s) => s.banquetBookings);
  const addBanquetBooking = useHotelStore((s) => s.addBanquetBooking);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    venue: 'Grand Crystal Ballroom', eventType: 'Corporate Meeting', customerName: '', mobile: '',
    eventDate: todayISO(), startTime: '10:00', endTime: '18:00', guestCount: 100,
    packagePrice: 80000, cateringCharges: 40000, decorationCharges: 10000, advancePaid: 30000,
  });

  const bookings = useMemo(
    () => (activeBranchId === 'ALL' ? bookingsAll : bookingsAll.filter((b) => b.branchId === activeBranchId)),
    [bookingsAll, activeBranchId]
  );

  const handleAdd = (e) => {
    e.preventDefault();
    const totalAmount = Number(form.packagePrice) + Number(form.cateringCharges) + Number(form.decorationCharges);
    const res = addBanquetBooking({
      branchId: activeBranchId === 'ALL' ? 'br-blr' : activeBranchId,
      ...form,
      guestCount: Number(form.guestCount),
      packagePrice: Number(form.packagePrice),
      cateringCharges: Number(form.cateringCharges),
      decorationCharges: Number(form.decorationCharges),
      advancePaid: Number(form.advancePaid),
      totalAmount,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Banquet booking ${res.booking.id} confirmed!`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Banquet, Conference & Event Management"
        subtitle="Manage marriage halls, conferences & private functions with venue overlap protection"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> New Event Booking
          </button>
        }
      />

      <DataTable
        data={bookings}
        columns={[
          { key: 'id', label: 'Event ID', render: (b) => <span className="font-semibold">{b.id}</span> },
          { key: 'venue', label: 'Venue' },
          { key: 'eventType', label: 'Event Type' },
          { key: 'customerName', label: 'Customer', render: (b) => <div><div className="font-medium">{b.customerName}</div><div className="text-xs text-slate-500">{b.mobile}</div></div> },
          { key: 'eventDate', label: 'Date', render: (b) => `${formatDateIN(b.eventDate)} (${b.startTime}-${b.endTime})` },
          { key: 'guestCount', label: 'Guests', align: 'right' },
          { key: 'totalAmount', label: 'Total', align: 'right', render: (b) => <span className="font-semibold">{formatINR(b.totalAmount)}</span> },
          { key: 'status', label: 'Status', render: (b) => <StatusBadge status={b.status} /> },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Book Banquet / Conference Hall" size="md">
        <form onSubmit={handleAdd} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Venue</label>
              <select value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>Grand Crystal Ballroom</option>
                <option>Maharaja Heritage Lawn</option>
                <option>Executive Boardroom A</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Event Type</label>
              <select value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>Corporate Meeting</option>
                <option>Marriage / Reception</option>
                <option>Birthday / Private Function</option>
                <option>Conference</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer / Company *</label>
              <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile *</label>
              <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Event Date *</label>
              <input type="date" required value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Guest Count</label>
              <input type="number" value={form.guestCount} onChange={(e) => setForm({ ...form, guestCount: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Package Price (₹)</label>
              <input type="number" value={form.packagePrice} onChange={(e) => setForm({ ...form, packagePrice: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Catering (₹)</label>
              <input type="number" value={form.cateringCharges} onChange={(e) => setForm({ ...form, cateringCharges: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Confirm Booking</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
