import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, CheckCircle2, Plus } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader, StatusBadge } from '../../components/ui/CommonUI';
import { formatDateIN, formatINR } from '../../utils/formatters';
import { exportToExcel } from '../../utils/exportUtils';

export function InventoryProductsPage({ mode = 'products' }) {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const inventoryAll = useHotelStore((s) => s.inventory);
  const adjustStock = useHotelStore((s) => s.adjustStock);
  const addInventoryItem = useHotelStore((s) => s.addInventoryItem);

  const [catFilter, setCatFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '', sku: '', category: 'Food Ingredients', unit: 'Kg', purchasePrice: 100, sellingPrice: 140, currentStock: 20, minStock: 10, storageLocation: 'Central Store',
  });

  const items = useMemo(() => {
    let list = activeBranchId === 'ALL' ? inventoryAll : inventoryAll.filter((p) => p.branchId === activeBranchId);
    if (catFilter !== 'ALL') list = list.filter((p) => p.category === catFilter);
    return list;
  }, [inventoryAll, activeBranchId, catFilter]);

  const categories = useMemo(() => [...new Set(inventoryAll.map((p) => p.category))], [inventoryAll]);

  const handleAdjust = (id, delta, reason) => {
    const res = adjustStock(id, delta, reason);
    if (!res.ok) toast.error(res.error);
    else toast.success(`Stock updated (${delta > 0 ? '+' : ''}${delta})`);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    addInventoryItem({
      branchId: activeBranchId === 'ALL' ? 'br-blr' : activeBranchId,
      ...form,
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      currentStock: Number(form.currentStock),
      minStock: Number(form.minStock),
    });
    toast.success(`${form.name} added to inventory!`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'wastage' ? 'Wastage & Stock Adjustment' : 'Inventory & Stock Management'}
        subtitle="Track 100+ F&B, housekeeping & maintenance items with low-stock alerts and negative-stock prevention"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        }
      />

      <DataTable
        data={items}
        searchPlaceholder="Search product name, SKU, category..."
        onExportExcel={(rows) => {
          exportToExcel(rows, 'Inventory_Valuation.xlsx', 'Inventory');
          toast.success('Inventory exported to Excel');
        }}
        filters={
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="ALL">All Categories</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        }
        columns={[
          { key: 'sku', label: 'SKU', render: (p) => <span className="font-mono text-xs">{p.sku}</span> },
          { key: 'name', label: 'Product Name', render: (p) => <span className="font-medium text-slate-900">{p.name}</span> },
          { key: 'category', label: 'Category' },
          { key: 'purchasePrice', label: 'Cost', align: 'right', render: (p) => formatINR(p.purchasePrice) },
          {
            key: 'currentStock',
            label: 'Stock',
            align: 'right',
            render: (p) => (
              <span className={`font-bold ${p.currentStock <= p.minStock ? 'text-red-600' : 'text-emerald-700'}`}>
                {p.currentStock} {p.unit}
              </span>
            ),
          },
          { key: 'minStock', label: 'Min', align: 'right', render: (p) => `${p.minStock} ${p.unit}` },
          {
            key: 'act',
            label: 'Quick Adjust',
            render: (p) => (
              <div className="flex items-center gap-1">
                <button onClick={() => handleAdjust(p.id, 5, 'Stock Inward')} className="inline-flex items-center gap-0.5 px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-xs font-semibold hover:bg-emerald-100">
                  <ArrowUp className="w-3 h-3" /> +5
                </button>
                <button onClick={() => handleAdjust(p.id, -1, mode === 'wastage' ? 'Wastage' : 'Stock Outward')} className="inline-flex items-center gap-0.5 px-2 py-1 bg-red-50 text-red-700 border border-red-200 rounded text-xs font-semibold hover:bg-red-100">
                  <ArrowDown className="w-3 h-3" /> -1
                </button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Inventory Product" size="md">
        <form onSubmit={handleAdd} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SKU *</label>
              <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="SKU-2001" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
              <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option>Kg</option>
                <option>Litre</option>
                <option>Pcs</option>
                <option>Box</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Price (₹)</label>
              <input type="number" value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Stock</label>
              <input type="number" min="0" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Save Product</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SuppliersPage() {
  const suppliers = useHotelStore((s) => s.suppliers);
  const addSupplier = useHotelStore((s) => s.addSupplier);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', contactPerson: '', mobile: '', email: '', gstin: '', productsSupplied: 'Food Ingredients', paymentTerms: 'Net 30 Days' });

  const handleAdd = (e) => {
    e.preventDefault();
    addSupplier(form);
    toast.success(`Supplier ${form.name} added!`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Supplier Management"
        subtitle="Manage vendors, GSTINs, payment terms, and outstanding payables"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> Add Supplier
          </button>
        }
      />
      <DataTable
        data={suppliers}
        columns={[
          { key: 'id', label: 'ID', render: (s) => <span className="font-semibold">{s.id}</span> },
          { key: 'name', label: 'Supplier Name', render: (s) => <span className="font-medium text-slate-900">{s.name}</span> },
          { key: 'contactPerson', label: 'Contact', render: (s) => <div><div>{s.contactPerson}</div><div className="text-xs text-slate-500">{s.mobile}</div></div> },
          { key: 'gstin', label: 'GSTIN' },
          { key: 'productsSupplied', label: 'Category' },
          { key: 'paymentTerms', label: 'Terms' },
          { key: 'outstandingBalance', label: 'Payable', align: 'right', render: (s) => <span className="font-semibold text-red-600">{formatINR(s.outstandingBalance)}</span> },
        ]}
      />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Supplier" size="sm">
        <form onSubmit={handleAdd} className="space-y-3 text-sm">
          <input required placeholder="Supplier Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input required placeholder="Contact Person *" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input required placeholder="Mobile *" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input placeholder="GSTIN" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Save Supplier</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function PurchaseOrdersPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const purchaseOrdersAll = useHotelStore((s) => s.purchaseOrders);
  const suppliers = useHotelStore((s) => s.suppliers);
  const inventory = useHotelStore((s) => s.inventory);
  const createPurchaseOrder = useHotelStore((s) => s.createPurchaseOrder);
  const receivePurchaseOrder = useHotelStore((s) => s.receivePurchaseOrder);

  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [productId, setProductId] = useState(inventory[0]?.id || '');
  const [qty, setQty] = useState(10);

  const orders = useMemo(
    () => (activeBranchId === 'ALL' ? purchaseOrdersAll : purchaseOrdersAll.filter((p) => p.branchId === activeBranchId)),
    [purchaseOrdersAll, activeBranchId]
  );

  const handleCreate = (e) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === supplierId);
    const prod = inventory.find((p) => p.id === productId);
    if (!sup || !prod) return;
    createPurchaseOrder({
      branchId: activeBranchId === 'ALL' ? 'br-blr' : activeBranchId,
      supplierId: sup.id,
      supplierName: sup.name,
      items: [{ productId: prod.id, productName: prod.name, qty: Number(qty), unitPrice: prod.purchasePrice }],
      totalAmount: Number(qty) * prod.purchasePrice,
    });
    toast.success('Purchase Order created!');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Purchase Orders & Goods Receipt (GRN)"
        subtitle="Confirming Goods Received automatically updates inventory stock levels"
        actions={
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg cursor-pointer">
            <Plus className="w-4 h-4" /> New Purchase Order
          </button>
        }
      />

      <DataTable
        data={orders}
        columns={[
          { key: 'id', label: 'PO #', render: (p) => <span className="font-semibold">{p.id}</span> },
          { key: 'date', label: 'Date', render: (p) => formatDateIN(p.date) },
          { key: 'supplierName', label: 'Supplier' },
          { key: 'items', label: 'Items', render: (p) => p.items.map((i) => `${i.productName} (${i.qty})`).join(', ') },
          { key: 'totalAmount', label: 'Total', align: 'right', render: (p) => formatINR(p.totalAmount) },
          { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
          {
            key: 'act',
            label: 'GRN Action',
            render: (p) =>
              p.status === 'Ordered' ? (
                <button
                  onClick={() => {
                    receivePurchaseOrder(p.id);
                    toast.success(`GRN confirmed for ${p.id} — stock updated!`);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 text-white text-xs font-semibold rounded-md hover:bg-emerald-700"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirm GRN
                </button>
              ) : (
                <span className="text-xs text-slate-400">Stock Updated</span>
              ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Purchase Order" size="sm">
        <form onSubmit={handleCreate} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier</label>
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Product</label>
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
              {inventory.slice(0, 30).map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.purchasePrice)})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity</label>
            <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg">Issue PO</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
