import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { BedDouble, ChefHat, PauseCircle, PlayCircle, Plus, Minus, Receipt, Search, Trash2 } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { PageHeader } from '../../components/ui/CommonUI';
import { calculateInvoiceTotals } from '../../utils/gstEngine';
import { formatINR } from '../../utils/formatters';

const CATEGORIES = [
  'All', 'Breakfast', 'South Indian', 'North Indian', 'Chinese', 'Starters', 'Main Course', 'Biryani', 'Beverages', 'Desserts',
];

export default function RestaurantPOSPage({ defaultOrderType = 'Dine-In' }) {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const branches = useHotelStore((s) => s.branches);
  const menuItems = useHotelStore((s) => s.menuItems);
  const tablesAll = useHotelStore((s) => s.restaurantTables);
  const checkInsAll = useHotelStore((s) => s.checkIns);
  const createKOT = useHotelStore((s) => s.createKOT);
  const createInvoice = useHotelStore((s) => s.createInvoice);
  const addFolioCharge = useHotelStore((s) => s.addFolioCharge);

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [orderType, setOrderType] = useState(defaultOrderType);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [selectedCheckInId, setSelectedCheckInId] = useState('');
  const [cart, setCart] = useState([]);
  const [heldBills, setHeldBills] = useState([]);
  const [billDiscount, setBillDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  const branchId = activeBranchId === 'ALL' ? branches[0]?.id : activeBranchId;
  const tables = useMemo(() => tablesAll.filter((t) => activeBranchId === 'ALL' || t.branchId === activeBranchId), [tablesAll, activeBranchId]);
  const activeRooms = useMemo(() => checkInsAll.filter((c) => (activeBranchId === 'ALL' || c.branchId === activeBranchId) && c.status === 'Active'), [checkInsAll, activeBranchId]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter((m) => {
      const catOk = category === 'All' || m.category === category;
      const qOk = !search.trim() || m.name.toLowerCase().includes(search.toLowerCase());
      return catOk && qOk;
    });
  }, [menuItems, category, search]);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuId === item.id);
      if (existing) {
        return prev.map((c) => (c.menuId === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { menuId: item.id, name: item.name, price: item.price, gstRate: item.gstRate, hsn: item.hsn, quantity: 1, instructions: '' }];
    });
  };

  const updateQty = (menuId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuId === menuId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const totals = useMemo(() => {
    const items = cart.map((c) => ({
      description: c.name,
      hsn: c.hsn,
      quantity: c.quantity,
      unitPrice: c.price,
      gstRate: c.gstRate,
      discount: 0,
    }));
    return calculateInvoiceTotals({ items, billDiscount, amountReceived: 0 });
  }, [cart, billDiscount]);

  const handleSendKOT = () => {
    if (cart.length === 0) {
      toast.error('Cart is empty.');
      return;
    }
    const tbl = tables.find((t) => t.id === selectedTableId);
    const ci = activeRooms.find((c) => c.id === selectedCheckInId);
    const kot = createKOT({
      branchId,
      tableId: tbl?.id,
      tableNumber: tbl?.tableNumber || '',
      roomNumber: ci?.roomNumber || '',
      orderType,
      items: cart.map((c) => ({ menuId: c.menuId, name: c.name, quantity: c.quantity, price: c.price, instructions: c.instructions })),
    });
    toast.success(`KOT ${kot.kotNumber} sent to Kitchen Display!`);
  };

  const handleSettleDirect = () => {
    if (cart.length === 0) {
      toast.error('Add items to generate bill.');
      return;
    }
    const tbl = tables.find((t) => t.id === selectedTableId);
    const inv = createInvoice({
      branchId,
      invoiceType: 'Tax Invoice',
      billCategory: orderType === 'Room Service' ? 'Room Service' : 'Restaurant Bill',
      guestName: tbl ? `Table ${tbl.tableNumber} Guest` : 'Walk-In Diner',
      roomNumber: tbl?.tableNumber || orderType,
      items: cart.map((c) => ({ description: c.name, hsn: c.hsn, quantity: c.quantity, unitPrice: c.price, gstRate: c.gstRate, discount: 0 })),
      billDiscount,
      amountReceived: totals.grandTotal,
      paymentMethod,
    });
    toast.success(`Restaurant Bill ${inv.invoiceNumber} settled (${formatINR(inv.grandTotal)})!`);
    setCart([]);
    setBillDiscount(0);
  };

  const handleChargeToRoom = () => {
    if (cart.length === 0) {
      toast.error('Add items first.');
      return;
    }
    const ci = activeRooms.find((c) => c.id === selectedCheckInId) || activeRooms[0];
    if (!ci) {
      toast.error('No active checked-in room selected.');
      return;
    }
    addFolioCharge(ci.id, {
      category: 'Restaurant',
      description: cart.map((c) => `${c.name} x${c.quantity}`).join(', '),
      amount: totals.taxableValue,
      gstRate: 5,
    });
    toast.success(`Charged ${formatINR(totals.grandTotal)} to Room ${ci.roomNumber} (${ci.guestName}) folio!`);
    setCart([]);
    setBillDiscount(0);
  };

  const handleHoldBill = () => {
    if (cart.length === 0) return;
    setHeldBills([...heldBills, { id: `HOLD-${Date.now().toString().slice(-4)}`, cart, orderType }]);
    setCart([]);
    toast.success('Bill placed on Hold.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Touchscreen Restaurant POS"
        subtitle="Fast KOT generation, table service, takeaway, room service & folio charging"
        actions={
          heldBills.length > 0 && (
            <div className="flex gap-2">
              {heldBills.map((hb) => (
                <button
                  key={hb.id}
                  onClick={() => {
                    setCart(hb.cart);
                    setHeldBills((prev) => prev.filter((x) => x.id !== hb.id));
                    toast.success(`Resumed ${hb.id}`);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-50 border border-amber-300 text-amber-800 text-xs font-semibold rounded-lg"
                >
                  <PlayCircle className="w-3.5 h-3.5" /> Resume {hb.id}
                </button>
              ))}
            </div>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Categories Sidebar */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-2.5 space-y-1 h-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                category === cat ? 'bg-[#0F172A] text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 80+ dishes, beverages, desserts..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[65vh] overflow-y-auto pr-1">
            {filteredMenu.map((item) => (
              <button
                key={item.id}
                onClick={() => addToCart(item)}
                className="text-left p-3 bg-white rounded-xl border border-slate-200 hover:border-blue-500 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        item.dietType === 'Veg' ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                    />
                    <span className="text-[10px] text-slate-400">{item.category}</span>
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-slate-900 line-clamp-2">{item.name}</div>
                </div>
                <div className="mt-2 text-sm font-bold text-[#2563EB]">{formatINR(item.price, false)}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Running Order Cart */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Order Type</label>
                <select value={orderType} onChange={(e) => setOrderType(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg">
                  <option>Dine-In</option>
                  <option>Takeaway</option>
                  <option>Room Service</option>
                  <option>Delivery</option>
                </select>
              </div>
              {orderType === 'Dine-In' ? (
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Table</label>
                  <select value={selectedTableId} onChange={(e) => setSelectedTableId(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg">
                    <option value="">Select Table</option>
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>{t.tableNumber} ({t.status})</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Room Folio (Optional)</label>
                  <select value={selectedCheckInId} onChange={(e) => setSelectedCheckInId(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg">
                    <option value="">Select Checked-In Room</option>
                    {activeRooms.map((c) => (
                      <option key={c.id} value={c.id}>Room {c.roomNumber} — {c.guestName}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Cart Items */}
            <div className="border-t border-b border-slate-200 py-2 max-h-60 overflow-y-auto divide-y divide-slate-100">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">Tap menu items to add to order</div>
              ) : (
                cart.map((c) => (
                  <div key={c.menuId} className="py-2 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 truncate flex-1">{c.name}</span>
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateQty(c.menuId, -1)} className="p-1 bg-slate-100 rounded hover:bg-slate-200"><Minus className="w-3 h-3" /></button>
                        <span className="w-5 text-center font-bold">{c.quantity}</span>
                        <button onClick={() => updateQty(c.menuId, 1)} className="p-1 bg-slate-100 rounded hover:bg-slate-200"><Plus className="w-3 h-3" /></button>
                      </div>
                      <span className="font-semibold w-16 text-right">{formatINR(c.price * c.quantity, false)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Totals */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between"><span>Subtotal:</span><span>{formatINR(totals.subtotal)}</span></div>
              <div className="flex justify-between"><span>GST (5% / 18%):</span><span>{formatINR(totals.totalTax)}</span></div>
              <div className="flex justify-between items-center">
                <span>Discount (₹):</span>
                <input type="number" min="0" value={billDiscount} onChange={(e) => setBillDiscount(e.target.value)} className="w-20 px-2 py-1 border border-slate-300 rounded text-right" />
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>Grand Total:</span><span>{formatINR(totals.grandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleSendKOT}
                className="inline-flex items-center justify-center gap-1.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <ChefHat className="w-4 h-4" /> Send KOT
              </button>
              <button
                onClick={handleHoldBill}
                className="inline-flex items-center justify-center gap-1.5 py-2 border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                <PauseCircle className="w-4 h-4" /> Hold Bill
              </button>
            </div>

            <div className="flex gap-2">
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="px-2 py-2 text-xs border border-slate-300 rounded-lg">
                <option>UPI</option>
                <option>Cash</option>
                <option>Credit Card</option>
              </select>
              <button
                onClick={handleSettleDirect}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Receipt className="w-4 h-4" /> Settle & Print Bill
              </button>
            </div>

            <button
              onClick={handleChargeToRoom}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <BedDouble className="w-4 h-4" /> Charge to Guest Room Folio
            </button>

            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="w-full inline-flex items-center justify-center gap-1 py-1 text-[11px] text-red-600 hover:underline"
              >
                <Trash2 className="w-3 h-3" /> Clear Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
