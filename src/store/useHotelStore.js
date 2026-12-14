import { create } from 'zustand';
import { generateSeedData } from '../data/seedData';
import { datesOverlap, generateId, roundCurrency, todayISO } from '../utils/formatters';
import { calculateInvoiceTotals } from '../utils/gstEngine';

const STORAGE_KEY = 'geh_hms_db_v1';
const AUTH_KEY = 'geh_hms_auth_v1';

const loadInitialState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.branches)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to parse persisted hotel DB, loading seed data.', err);
  }
  const seed = generateSeedData();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  } catch (err) {
    console.warn('LocalStorage quota warning:', err);
  }
  return seed;
};

const loadAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const persistDB = (state) => {
  const keysToSave = [
    'branches', 'users', 'rooms', 'guests', 'reservations', 'checkIns',
    'invoices', 'payments', 'menuItems', 'restaurantTables', 'kitchenOrders',
    'inventory', 'suppliers', 'employees', 'expenses', 'housekeepingTasks',
    'maintenanceTickets', 'laundryOrders', 'banquetBookings', 'purchaseOrders',
    'cashShifts', 'notifications', 'activityLogs', 'settings',
  ];
  const payload = {};
  keysToSave.forEach((k) => {
    payload[k] = state[k];
  });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Failed to persist DB:', err);
  }
};

const initialDB = loadInitialState();
const initialAuth = loadAuth();

export const useHotelStore = create((set, get) => ({
  ...initialDB,
  currentUser: initialAuth,
  activeBranchId: initialAuth?.branchId || 'br-blr',

  // --- Auth ---
  login: (email, password) => {
    const user = get().users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password && u.active
    );
    if (!user) return { ok: false, error: 'Invalid email or password for demo account.' };
    const safeUser = { ...user };
    delete safeUser.password;
    localStorage.setItem(AUTH_KEY, JSON.stringify(safeUser));
    set({ currentUser: safeUser, activeBranchId: user.branchId || 'br-blr' });
    get().logActivity('User Login', `${user.name} (${user.role}) logged in.`);
    return { ok: true, user: safeUser };
  },

  logout: () => {
    const u = get().currentUser;
    if (u) get().logActivity('User Logout', `${u.name} logged out.`);
    localStorage.removeItem(AUTH_KEY);
    set({ currentUser: null });
  },

  setActiveBranch: (branchId) => set({ activeBranchId: branchId }),

  logActivity: (action, details) => {
    set((state) => {
      const entry = {
        id: generateId('LOG'),
        timestamp: new Date().toISOString(),
        user: state.currentUser?.name || 'System',
        role: state.currentUser?.role || 'System',
        action,
        details,
      };
      const updated = { ...state, activityLogs: [entry, ...state.activityLogs].slice(0, 200) };
      persistDB(updated);
      return { activityLogs: updated.activityLogs };
    });
  },

  // --- Rooms ---
  addRoom: (roomData) => {
    const exists = get().rooms.some(
      (r) => r.branchId === roomData.branchId && r.roomNumber === roomData.roomNumber
    );
    if (exists) return { ok: false, error: `Room ${roomData.roomNumber} already exists in this branch.` };
    const newRoom = { id: generateId('RM'), status: 'Available', amenities: ['Free Wi-Fi', 'Smart TV'], ...roomData };
    set((state) => {
      const next = { ...state, rooms: [...state.rooms, newRoom] };
      persistDB(next);
      return { rooms: next.rooms };
    });
    get().logActivity('Room Added', `Added Room ${newRoom.roomNumber} (${newRoom.category})`);
    return { ok: true, room: newRoom };
  },

  updateRoom: (roomId, updates) => {
    set((state) => {
      const rooms = state.rooms.map((r) => (r.id === roomId ? { ...r, ...updates } : r));
      const next = { ...state, rooms };
      persistDB(next);
      return { rooms };
    });
    get().logActivity('Room Updated', `Updated room ${roomId}`);
  },

  updateRoomStatus: (roomId, status, blockedReason = '') => {
    set((state) => {
      const rooms = state.rooms.map((r) => (r.id === roomId ? { ...r, status, blockedReason } : r));
      const next = { ...state, rooms };
      persistDB(next);
      return { rooms };
    });
    get().logActivity('Room Status Changed', `Room ${roomId} -> ${status}`);
  },

  // --- Guests ---
  addGuest: (guestData) => {
    const newGuest = {
      id: generateId('GST'),
      previousVisits: 0,
      totalSpending: 0,
      outstandingBalance: 0,
      loyaltyPoints: 0,
      segment: 'Leisure',
      ...guestData,
    };
    set((state) => {
      const next = { ...state, guests: [newGuest, ...state.guests] };
      persistDB(next);
      return { guests: next.guests };
    });
    return newGuest;
  },

  updateGuest: (guestId, updates) => {
    set((state) => {
      const guests = state.guests.map((g) => (g.id === guestId ? { ...g, ...updates } : g));
      const next = { ...state, guests };
      persistDB(next);
      return { guests };
    });
  },

  // --- Reservations ---
  addReservation: (resData) => {
    const state = get();
    // Prevent overlapping bookings for same room and date
    const roomIds = resData.roomIds || [];
    const overlap = state.reservations.find(
      (r) =>
        !['Cancelled', 'No-Show', 'Checked-Out'].includes(r.status) &&
        r.roomIds.some((rid) => roomIds.includes(rid)) &&
        datesOverlap(resData.checkInDate, resData.checkOutDate, r.checkInDate, r.checkOutDate)
    );
    if (overlap) {
      return {
        ok: false,
        error: `Room is already booked (${overlap.id}) for ${overlap.checkInDate} to ${overlap.checkOutDate}.`,
      };
    }

    const newRes = {
      id: generateId('RES'),
      status: 'Confirmed',
      createdAt: todayISO(),
      ...resData,
    };

    set((s) => {
      // If check-in is today, mark selected rooms as Reserved if currently Available
      const rooms =
        newRes.checkInDate === todayISO()
          ? s.rooms.map((rm) => (roomIds.includes(rm.id) && rm.status === 'Available' ? { ...rm, status: 'Reserved' } : rm))
          : s.rooms;
      const next = { ...s, reservations: [newRes, ...s.reservations], rooms };
      persistDB(next);
      return { reservations: next.reservations, rooms };
    });
    get().logActivity('Reservation Created', `${newRes.id} for ${newRes.guestName}`);
    return { ok: true, reservation: newRes };
  },

  updateReservationStatus: (resId, status) => {
    set((state) => {
      const target = state.reservations.find((r) => r.id === resId);
      const reservations = state.reservations.map((r) => (r.id === resId ? { ...r, status } : r));
      let rooms = state.rooms;
      if (target && (status === 'Cancelled' || status === 'No-Show')) {
        rooms = state.rooms.map((rm) =>
          target.roomIds.includes(rm.id) && rm.status === 'Reserved' ? { ...rm, status: 'Available' } : rm
        );
      }
      const next = { ...state, reservations, rooms };
      persistDB(next);
      return { reservations, rooms };
    });
    get().logActivity('Reservation Updated', `${resId} marked as ${status}`);
  },

  // --- Check-In Workflow ---
  performCheckIn: (payload) => {
    const {
      reservationId,
      branchId,
      guestId,
      guestName,
      guestMobile,
      roomId,
      accompanyingGuests,
      idProofType,
      idProofMasked,
      advancePaid = 0,
      paymentMethod = 'UPI',
      expectedCheckOutDate,
    } = payload;

    const state = get();
    const room = state.rooms.find((r) => r.id === roomId);
    if (!room) return { ok: false, error: 'Selected room not found.' };
    if (room.status === 'Occupied' || room.status === 'Maintenance') {
      return { ok: false, error: `Room ${room.roomNumber} is currently ${room.status}.` };
    }

    const checkInRecord = {
      id: generateId('CHK'),
      reservationId: reservationId || '',
      branchId: branchId || room.branchId,
      guestId: guestId || generateId('GST'),
      guestName,
      guestMobile,
      roomId: room.id,
      roomNumber: room.roomNumber,
      roomCategory: room.category,
      roomTariff: room.baseTariff,
      gstRate: room.gstRate || 12,
      checkInDate: todayISO(),
      checkInTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      expectedCheckOutDate: expectedCheckOutDate || todayISO(),
      accompanyingGuests: accompanyingGuests || '',
      idVerified: true,
      idProofType: idProofType || 'Aadhaar Card',
      idProofMasked: idProofMasked || 'XXXX-XXXX-0000',
      advancePaid: roundCurrency(advancePaid),
      folioCharges: [],
      status: 'Active',
    };

    set((s) => {
      const rooms = s.rooms.map((r) => (r.id === room.id ? { ...r, status: 'Occupied' } : r));
      const reservations = reservationId
        ? s.reservations.map((res) => (res.id === reservationId ? { ...res, status: 'Checked-In' } : res))
        : s.reservations;
      let payments = s.payments;
      if (Number(advancePaid) > 0) {
        payments = [
          {
            id: generateId('PAY'),
            receiptNumber: generateId('RCPT'),
            branchId: checkInRecord.branchId,
            invoiceId: '',
            invoiceNumber: checkInRecord.id,
            guestId: checkInRecord.guestId,
            guestName,
            amount: roundCurrency(advancePaid),
            paymentMethod,
            paymentType: 'Advance Payment',
            referenceNumber: `ADV-${Date.now().toString().slice(-6)}`,
            paymentDate: todayISO(),
            status: 'Completed',
            notes: `Check-in advance for Room ${room.roomNumber}`,
          },
          ...s.payments,
        ];
      }
      const next = { ...s, rooms, reservations, checkIns: [checkInRecord, ...s.checkIns], payments };
      persistDB(next);
      return { rooms, reservations, checkIns: next.checkIns, payments };
    });

    get().logActivity('Guest Checked-In', `${guestName} checked into Room ${room.roomNumber}`);
    return { ok: true, checkIn: checkInRecord };
  },

  transferRoom: (checkInId, newRoomId) => {
    const state = get();
    const ci = state.checkIns.find((c) => c.id === checkInId);
    const newRoom = state.rooms.find((r) => r.id === newRoomId);
    if (!ci || !newRoom) return { ok: false, error: 'Invalid check-in or room.' };
    if (newRoom.status !== 'Available') return { ok: false, error: `Room ${newRoom.roomNumber} is not Available.` };

    set((s) => {
      const rooms = s.rooms.map((r) => {
        if (r.id === ci.roomId) return { ...r, status: 'Cleaning Required' };
        if (r.id === newRoom.id) return { ...r, status: 'Occupied' };
        return r;
      });
      const checkIns = s.checkIns.map((c) =>
        c.id === checkInId
          ? {
              ...c,
              roomId: newRoom.id,
              roomNumber: newRoom.roomNumber,
              roomCategory: newRoom.category,
              roomTariff: newRoom.baseTariff,
            }
          : c
      );
      const next = { ...s, rooms, checkIns };
      persistDB(next);
      return { rooms, checkIns };
    });
    get().logActivity('Room Transfer', `${ci.guestName} moved from ${ci.roomNumber} to ${newRoom.roomNumber}`);
    return { ok: true };
  },

  addFolioCharge: (checkInId, charge) => {
    set((state) => {
      const checkIns = state.checkIns.map((c) =>
        c.id === checkInId
          ? {
              ...c,
              folioCharges: [
                ...(c.folioCharges || []),
                { id: generateId('CHG'), date: todayISO(), ...charge },
              ],
            }
          : c
      );
      const next = { ...state, checkIns };
      persistDB(next);
      return { checkIns };
    });
  },

  // --- Check-Out Workflow ---
  performCheckOut: (checkInId, { items, discount = 0, paymentAmount = 0, paymentMethod = 'UPI', isInterstate = false, isCorporateCredit = false, notes = '' }) => {
    const state = get();
    const ci = state.checkIns.find((c) => c.id === checkInId);
    if (!ci) return { ok: false, error: 'Active check-in not found.' };

    const branch = state.branches.find((b) => b.id === ci.branchId) || state.branches[0];
    const invNumber = `${branch.invoicePrefix}/26-27/${branch.nextInvoiceSeq}`;

    const totals = calculateInvoiceTotals({
      items,
      billDiscount: discount,
      isInterstate,
      advancePaid: ci.advancePaid || 0,
      amountReceived: paymentAmount,
    });

    const newInvoice = {
      id: generateId('INV'),
      invoiceNumber: invNumber,
      branchId: ci.branchId,
      invoiceDate: todayISO(),
      invoiceType: 'Tax Invoice',
      billCategory: 'Room Bill',
      guestId: ci.guestId,
      guestName: ci.guestName,
      guestPhone: ci.guestMobile,
      roomNumber: ci.roomNumber,
      checkInDate: ci.checkInDate,
      checkOutDate: todayISO(),
      isInterstate,
      ...totals,
      paymentMethod: isCorporateCredit ? 'Corporate Credit' : paymentMethod,
      status: totals.balanceDue === 0 ? 'Paid' : isCorporateCredit ? 'Credit' : 'Partial',
      notes,
    };

    const hkTask = {
      id: generateId('HK'),
      branchId: ci.branchId,
      roomId: ci.roomId,
      roomNumber: ci.roomNumber,
      assignedTo: state.employees.find((e) => e.department === 'Housekeeping')?.name || 'Lakshmi Devi',
      priority: 'High',
      scheduledTime: 'Immediate (Check-Out)',
      status: 'Pending',
      notes: `Auto-generated on check-out of ${ci.guestName}`,
      createdAt: todayISO(),
    };

    set((s) => {
      const branches = s.branches.map((b) =>
        b.id === branch.id ? { ...b, nextInvoiceSeq: b.nextInvoiceSeq + 1 } : b
      );
      const rooms = s.rooms.map((r) => (r.id === ci.roomId ? { ...r, status: 'Cleaning Required' } : r));
      const checkIns = s.checkIns.map((c) => (c.id === checkInId ? { ...c, status: 'Checked-Out' } : c));
      const reservations = ci.reservationId
        ? s.reservations.map((res) => (res.id === ci.reservationId ? { ...res, status: 'Checked-Out' } : res))
        : s.reservations;
      let payments = s.payments;
      if (Number(paymentAmount) > 0) {
        payments = [
          {
            id: generateId('PAY'),
            receiptNumber: generateId('RCPT'),
            branchId: ci.branchId,
            invoiceId: newInvoice.id,
            invoiceNumber: newInvoice.invoiceNumber,
            guestId: ci.guestId,
            guestName: ci.guestName,
            amount: roundCurrency(paymentAmount),
            paymentMethod,
            paymentType: totals.balanceDue === 0 ? 'Full Payment' : 'Partial Payment',
            referenceNumber: `SETTLE-${Date.now().toString().slice(-6)}`,
            paymentDate: todayISO(),
            status: 'Completed',
            notes: `Final settlement for Room ${ci.roomNumber}`,
          },
          ...s.payments,
        ];
      }
      const next = {
        ...s,
        branches,
        rooms,
        checkIns,
        reservations,
        invoices: [newInvoice, ...s.invoices],
        payments,
        housekeepingTasks: [hkTask, ...s.housekeepingTasks],
      };
      persistDB(next);
      return {
        branches,
        rooms,
        checkIns,
        reservations,
        invoices: next.invoices,
        payments,
        housekeepingTasks: next.housekeepingTasks,
      };
    });

    get().logActivity('Check-Out Completed', `${ci.guestName} (Room ${ci.roomNumber}) — Invoice ${invNumber}`);
    return { ok: true, invoice: newInvoice };
  },

  // --- Billing & Payments ---
  createInvoice: (invPayload) => {
    const state = get();
    const branch = state.branches.find((b) => b.id === (invPayload.branchId || state.activeBranchId)) || state.branches[0];
    const invNumber = `${branch.invoicePrefix}/26-27/${branch.nextInvoiceSeq}`;
    const totals = calculateInvoiceTotals({
      items: invPayload.items || [],
      billDiscount: invPayload.billDiscount || 0,
      billDiscountType: invPayload.billDiscountType || 'flat',
      isInterstate: Boolean(invPayload.isInterstate),
      isTaxInclusive: Boolean(invPayload.isTaxInclusive),
      advancePaid: invPayload.advancePaid || 0,
      amountReceived: invPayload.amountReceived || 0,
    });

    const newInv = {
      id: generateId('INV'),
      invoiceNumber: invNumber,
      branchId: branch.id,
      invoiceDate: todayISO(),
      invoiceType: invPayload.invoiceType || 'Tax Invoice',
      billCategory: invPayload.billCategory || 'Service Bill',
      guestName: invPayload.guestName || 'Walk-In Guest',
      guestPhone: invPayload.guestPhone || '',
      customerGstin: invPayload.customerGstin || '',
      roomNumber: invPayload.roomNumber || '',
      isInterstate: Boolean(invPayload.isInterstate),
      isTaxInclusive: Boolean(invPayload.isTaxInclusive),
      ...totals,
      paymentMethod: invPayload.paymentMethod || 'UPI',
      status: totals.balanceDue === 0 ? 'Paid' : totals.totalPaid > 0 ? 'Partial' : 'Unpaid',
      notes: invPayload.notes || '',
    };

    set((s) => {
      const branches = s.branches.map((b) =>
        b.id === branch.id ? { ...b, nextInvoiceSeq: b.nextInvoiceSeq + 1 } : b
      );
      let payments = s.payments;
      if (Number(invPayload.amountReceived) > 0) {
        payments = [
          {
            id: generateId('PAY'),
            receiptNumber: generateId('RCPT'),
            branchId: branch.id,
            invoiceId: newInv.id,
            invoiceNumber: newInv.invoiceNumber,
            guestName: newInv.guestName,
            amount: roundCurrency(invPayload.amountReceived),
            paymentMethod: newInv.paymentMethod,
            paymentType: totals.balanceDue === 0 ? 'Full Payment' : 'Partial Payment',
            referenceNumber: `PAY-${Date.now().toString().slice(-6)}`,
            paymentDate: todayISO(),
            status: 'Completed',
            notes: `Payment for ${newInv.invoiceNumber}`,
          },
          ...s.payments,
        ];
      }
      const next = { ...s, branches, invoices: [newInv, ...s.invoices], payments };
      persistDB(next);
      return { branches, invoices: next.invoices, payments };
    });

    get().logActivity('Invoice Created', `${newInv.invoiceNumber} (${newInv.billCategory}) — ₹${newInv.grandTotal}`);
    return newInv;
  },

  cancelInvoice: (invoiceId, reason) => {
    set((state) => {
      const invoices = state.invoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: 'Cancelled', cancelReason: reason || 'Cancelled by operator' } : inv
      );
      const next = { ...state, invoices };
      persistDB(next);
      return { invoices };
    });
    get().logActivity('Invoice Cancelled', `Invoice ${invoiceId} cancelled: ${reason}`);
  },

  recordPayment: ({ invoiceId, amount, paymentMethod, referenceNumber, notes }) => {
    const state = get();
    const inv = state.invoices.find((i) => i.id === invoiceId);
    if (!inv) return { ok: false, error: 'Invoice not found.' };
    const payAmt = roundCurrency(amount);
    if (payAmt <= 0) return { ok: false, error: 'Payment amount must be greater than zero.' };
    if (payAmt > inv.balanceDue + 0.01) {
      return { ok: false, error: `Amount exceeds remaining balance due (₹${inv.balanceDue}).` };
    }

    const newPayment = {
      id: generateId('PAY'),
      receiptNumber: generateId('RCPT'),
      branchId: inv.branchId,
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      guestId: inv.guestId || '',
      guestName: inv.guestName,
      amount: payAmt,
      paymentMethod: paymentMethod || 'UPI',
      paymentType: payAmt >= inv.balanceDue ? 'Full Payment' : 'Partial Payment',
      referenceNumber: referenceNumber || `TXN-${Date.now().toString().slice(-6)}`,
      paymentDate: todayISO(),
      status: 'Completed',
      notes: notes || '',
    };

    set((s) => {
      const invoices = s.invoices.map((i) => {
        if (i.id !== invoiceId) return i;
        const newReceived = roundCurrency((i.amountReceived || 0) + payAmt);
        const newPaid = roundCurrency((i.totalPaid || 0) + payAmt);
        const newBalance = Math.max(0, roundCurrency(i.grandTotal - newPaid));
        return {
          ...i,
          amountReceived: newReceived,
          totalPaid: newPaid,
          balanceDue: newBalance,
          status: newBalance === 0 ? 'Paid' : 'Partial',
        };
      });
      const next = { ...s, invoices, payments: [newPayment, ...s.payments] };
      persistDB(next);
      return { invoices, payments: next.payments };
    });
    get().logActivity('Payment Recorded', `${newPayment.receiptNumber} of ₹${payAmt} for ${inv.invoiceNumber}`);
    return { ok: true, payment: newPayment };
  },

  // --- Restaurant POS & KDS ---
  createKOT: ({ branchId, tableId, tableNumber, roomNumber, orderType, items }) => {
    const kot = {
      id: generateId('KOT'),
      kotNumber: generateId('KOT'),
      branchId: branchId || get().activeBranchId,
      tableNumber: tableNumber || '',
      roomNumber: roomNumber || '',
      orderType: orderType || 'Dine-In',
      items,
      status: 'New Order',
      priority: 'Normal',
      createdAt: new Date().toISOString(),
    };
    const orderVal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    set((state) => {
      const restaurantTables = tableId
        ? state.restaurantTables.map((t) =>
            t.id === tableId
              ? { ...t, status: 'Order Placed', currentOrderId: kot.id, orderValue: roundCurrency(orderVal), startedAt: kot.createdAt }
              : t
          )
        : state.restaurantTables;
      const next = { ...state, kitchenOrders: [kot, ...state.kitchenOrders], restaurantTables };
      persistDB(next);
      return { kitchenOrders: next.kitchenOrders, restaurantTables };
    });
    get().logActivity('KOT Generated', `${kot.kotNumber} (${orderType})`);
    return kot;
  },

  updateKOTStatus: (kotId, status) => {
    set((state) => {
      const kitchenOrders = state.kitchenOrders.map((k) => (k.id === kotId ? { ...k, status } : k));
      const next = { ...state, kitchenOrders };
      persistDB(next);
      return { kitchenOrders };
    });
  },

  updateTableStatus: (tableId, status) => {
    set((state) => {
      const restaurantTables = state.restaurantTables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status,
              ...(status === 'Available' ? { currentOrderId: null, orderValue: 0, guestCount: 0, startedAt: null } : {}),
            }
          : t
      );
      const next = { ...state, restaurantTables };
      persistDB(next);
      return { restaurantTables };
    });
  },

  // --- Housekeeping, Laundry, Maintenance, Banquet ---
  updateHousekeepingTask: (taskId, status) => {
    set((state) => {
      const task = state.housekeepingTasks.find((t) => t.id === taskId);
      const housekeepingTasks = state.housekeepingTasks.map((t) => (t.id === taskId ? { ...t, status } : t));
      let rooms = state.rooms;
      if (task) {
        if (status === 'In Progress') {
          rooms = state.rooms.map((r) => (r.id === task.roomId ? { ...r, status: 'Cleaning in Progress' } : r));
        } else if (status === 'Completed') {
          rooms = state.rooms.map((r) => (r.id === task.roomId ? { ...r, status: 'Inspection Required' } : r));
        } else if (status === 'Inspected') {
          rooms = state.rooms.map((r) => (r.id === task.roomId ? { ...r, status: 'Available' } : r));
        }
      }
      const next = { ...state, housekeepingTasks, rooms };
      persistDB(next);
      return { housekeepingTasks, rooms };
    });
  },

  addHousekeepingTask: (task) => {
    const newTask = { id: generateId('HK'), createdAt: todayISO(), status: 'Pending', ...task };
    set((s) => {
      const next = { ...s, housekeepingTasks: [newTask, ...s.housekeepingTasks] };
      persistDB(next);
      return { housekeepingTasks: next.housekeepingTasks };
    });
    return newTask;
  },

  addMaintenanceTicket: (ticket) => {
    const newT = { id: generateId('MNT'), reportedDate: todayISO(), status: 'Open', ...ticket };
    set((s) => {
      const rooms = ticket.blockRoom
        ? s.rooms.map((r) =>
            r.roomNumber === ticket.roomNumber && r.branchId === ticket.branchId
              ? { ...r, status: 'Maintenance', blockedReason: ticket.description }
              : r
          )
        : s.rooms;
      const next = { ...s, maintenanceTickets: [newT, ...s.maintenanceTickets], rooms };
      persistDB(next);
      return { maintenanceTickets: next.maintenanceTickets, rooms };
    });
    return newT;
  },

  updateMaintenanceTicket: (id, status) => {
    set((s) => {
      const maintenanceTickets = s.maintenanceTickets.map((t) => (t.id === id ? { ...t, status } : t));
      const next = { ...s, maintenanceTickets };
      persistDB(next);
      return { maintenanceTickets };
    });
  },

  addLaundryOrder: (order) => {
    const newO = { id: generateId('LND'), pickupDate: todayISO(), status: 'Received', ...order };
    set((s) => {
      const next = { ...s, laundryOrders: [newO, ...s.laundryOrders] };
      persistDB(next);
      return { laundryOrders: next.laundryOrders };
    });
    return newO;
  },

  updateLaundryOrder: (id, updates) => {
    set((s) => {
      const laundryOrders = s.laundryOrders.map((o) => (o.id === id ? { ...o, ...updates } : o));
      const next = { ...s, laundryOrders };
      persistDB(next);
      return { laundryOrders };
    });
  },

  addBanquetBooking: (booking) => {
    const overlap = get().banquetBookings.find(
      (b) => b.venue === booking.venue && b.eventDate === booking.eventDate && b.status !== 'Cancelled'
    );
    if (overlap) {
      return { ok: false, error: `${booking.venue} is already booked on ${booking.eventDate}.` };
    }
    const newB = { id: generateId('BNQ'), status: 'Confirmed', ...booking };
    set((s) => {
      const next = { ...s, banquetBookings: [newB, ...s.banquetBookings] };
      persistDB(next);
      return { banquetBookings: next.banquetBookings };
    });
    return { ok: true, booking: newB };
  },

  // --- Inventory & Purchase ---
  adjustStock: (productId, delta, reason = 'Manual Adjustment') => {
    const prod = get().inventory.find((p) => p.id === productId);
    if (!prod) return { ok: false, error: 'Product not found.' };
    if (prod.currentStock + delta < 0) {
      return { ok: false, error: `Cannot reduce stock below 0 (Current: ${prod.currentStock}).` };
    }
    set((s) => {
      const inventory = s.inventory.map((p) =>
        p.id === productId ? { ...p, currentStock: p.currentStock + delta } : p
      );
      const next = { ...s, inventory };
      persistDB(next);
      return { inventory };
    });
    get().logActivity('Stock Adjusted', `${prod.name}: ${delta > 0 ? '+' : ''}${delta} (${reason})`);
    return { ok: true };
  },

  addInventoryItem: (item) => {
    const newItem = { id: generateId('PRD'), ...item };
    set((s) => {
      const next = { ...s, inventory: [newItem, ...s.inventory] };
      persistDB(next);
      return { inventory: next.inventory };
    });
    return newItem;
  },

  addSupplier: (sup) => {
    const newSup = { id: generateId('SUP'), outstandingBalance: 0, ...sup };
    set((s) => {
      const next = { ...s, suppliers: [newSup, ...s.suppliers] };
      persistDB(next);
      return { suppliers: next.suppliers };
    });
    return newSup;
  },

  createPurchaseOrder: (po) => {
    const newPO = { id: generateId('PO'), date: todayISO(), status: 'Ordered', ...po };
    set((s) => {
      const next = { ...s, purchaseOrders: [newPO, ...s.purchaseOrders] };
      persistDB(next);
      return { purchaseOrders: next.purchaseOrders };
    });
    return newPO;
  },

  receivePurchaseOrder: (poId) => {
    const po = get().purchaseOrders.find((p) => p.id === poId);
    if (!po || po.status === 'Received') return;
    set((s) => {
      const purchaseOrders = s.purchaseOrders.map((p) => (p.id === poId ? { ...p, status: 'Received' } : p));
      const inventory = s.inventory.map((prod) => {
        const match = po.items.find((i) => i.productId === prod.id);
        return match ? { ...prod, currentStock: prod.currentStock + Number(match.qty) } : prod;
      });
      const next = { ...s, purchaseOrders, inventory };
      persistDB(next);
      return { purchaseOrders, inventory };
    });
    get().logActivity('GRN Confirmed', `PO ${poId} received and stock updated.`);
  },

  // --- Finance & HR ---
  addExpense: (exp) => {
    const newExp = { id: generateId('EXP'), date: todayISO(), approvalStatus: 'Approved', ...exp };
    set((s) => {
      const next = { ...s, expenses: [newExp, ...s.expenses] };
      persistDB(next);
      return { expenses: next.expenses };
    });
    get().logActivity('Expense Recorded', `${newExp.category}: ₹${newExp.amount}`);
    return newExp;
  },

  addEmployee: (emp) => {
    const newEmp = { id: generateId('EMP'), status: 'Active', attendanceToday: 'Present', ...emp };
    set((s) => {
      const next = { ...s, employees: [newEmp, ...s.employees] };
      persistDB(next);
      return { employees: next.employees };
    });
    return newEmp;
  },

  updateAttendance: (empId, status) => {
    set((s) => {
      const employees = s.employees.map((e) => (e.id === empId ? { ...e, attendanceToday: status } : e));
      const next = { ...s, employees };
      persistDB(next);
      return { employees };
    });
  },

  closeCashShift: (shiftId, actualClosingCash) => {
    set((s) => {
      const cashShifts = s.cashShifts.map((sh) =>
        sh.id === shiftId ? { ...sh, actualClosingCash: Number(actualClosingCash), status: 'Closed' } : sh
      );
      const next = { ...s, cashShifts };
      persistDB(next);
      return { cashShifts };
    });
  },

  // --- Admin, Settings, Backup & Restore ---
  addBranch: (branch) => {
    const newB = { id: generateId('BR'), nextInvoiceSeq: 1, ...branch };
    set((s) => {
      const next = { ...s, branches: [...s.branches, newB] };
      persistDB(next);
      return { branches: next.branches };
    });
    return newB;
  },

  updateSettings: (updates) => {
    set((s) => {
      const settings = { ...s.settings, ...updates };
      const next = { ...s, settings };
      persistDB(next);
      return { settings };
    });
    get().logActivity('Settings Updated', 'Hotel configuration updated.');
  },

  markNotificationRead: (id) => {
    set((s) => {
      const notifications = s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      const next = { ...s, notifications };
      persistDB(next);
      return { notifications };
    });
  },

  markAllNotificationsRead: () => {
    set((s) => {
      const notifications = s.notifications.map((n) => ({ ...n, read: true }));
      const next = { ...s, notifications };
      persistDB(next);
      return { notifications };
    });
  },

  exportBackupJSON: () => {
    const state = get();
    const backup = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      hotelName: state.settings.hotelName,
      data: JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'),
    };
    return backup;
  },

  importBackupJSON: (parsed) => {
    if (!parsed || !parsed.data || !Array.isArray(parsed.data.rooms) || !Array.isArray(parsed.data.branches)) {
      return { ok: false, error: 'Invalid backup file structure.' };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.data));
    set({ ...parsed.data });
    get().logActivity('Database Restored', `Restored backup from ${parsed.exportedAt || 'file'}`);
    return { ok: true };
  },

  resetDemoData: () => {
    const seed = generateSeedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    set({ ...seed });
  },
}));
