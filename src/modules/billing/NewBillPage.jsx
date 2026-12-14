import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Eye, Mail, MessageSquare, Plus, Printer, Save, Trash2 } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { Modal, PageHeader } from '../../components/ui/CommonUI';
import { calculateInvoiceTotals, DEFAULT_TAX_RATES } from '../../utils/gstEngine';
import { formatDateIN, formatINR } from '../../utils/formatters';
import { downloadInvoicePDF } from '../../utils/exportUtils';

const BILL_CATEGORIES = [
  'Room Bill', 'Restaurant Bill', 'Room Service', 'Laundry', 'Minibar',
  'Banquet', 'Conference Hall', 'Transportation', 'Additional Service', 'Corporate Bill', 'Combined Hotel Bill',
];

const INVOICE_TYPES = ['Tax Invoice', 'Proforma Invoice', 'Payment Receipt', 'Estimate', 'Credit Note', 'Refund Receipt'];

export default function NewBillPage({ defaultCategory = 'Service Bill' }) {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const branches = useHotelStore((s) => s.branches);
  const settings = useHotelStore((s) => s.settings);
  const createInvoice = useHotelStore((s) => s.createInvoice);

  const [invoiceType, setInvoiceType] = useState('Tax Invoice');
  const [billCategory, setBillCategory] = useState(defaultCategory);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [isInterstate, setIsInterstate] = useState(false);
  const [isTaxInclusive, setIsTaxInclusive] = useState(false);
  const [billDiscount, setBillDiscount] = useState(0);
  const [billDiscountType, setBillDiscountType] = useState('flat');
  const [advancePaid, setAdvancePaid] = useState(0);
  const [amountReceived, setAmountReceived] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [printFormat, setPrintFormat] = useState('a4'); // a4 | 80mm | 58mm
  const [savedInvoice, setSavedInvoice] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [items, setItems] = useState([
    { description: 'Deluxe Room Stay (1 Night)', hsn: '996311', quantity: 1, unitPrice: 4200, gstRate: 12, discount: 0 },
  ]);

  const totals = useMemo(
    () =>
      calculateInvoiceTotals({
        items,
        billDiscount,
        billDiscountType,
        isInterstate,
        isTaxInclusive,
        advancePaid,
        amountReceived,
      }),
    [items, billDiscount, billDiscountType, isInterstate, isTaxInclusive, advancePaid, amountReceived]
  );

  const addItemRow = () => {
    setItems([...items, { description: '', hsn: '996331', quantity: 1, unitPrice: 0, gstRate: 5, discount: 0 }]);
  };

  const updateItem = (idx, field, val) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  };

  const removeItem = (idx) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveInvoice = (e) => {
    e.preventDefault();
    if (!guestName.trim()) {
      toast.error('Please enter Guest / Customer Name.');
      return;
    }
    const inv = createInvoice({
      branchId: activeBranchId === 'ALL' ? branches[0]?.id : activeBranchId,
      invoiceType,
      billCategory,
      guestName,
      guestPhone,
      customerGstin,
      roomNumber,
      isInterstate,
      isTaxInclusive,
      items,
      billDiscount,
      billDiscountType,
      advancePaid,
      amountReceived,
      paymentMethod,
      notes,
    });
    setSavedInvoice(inv);
    toast.success(`${inv.invoiceNumber} saved successfully!`);
  };

  const activePreviewInv = savedInvoice || {
    invoiceNumber: 'PREVIEW-DRAFT',
    invoiceDate: new Date().toISOString().slice(0, 10),
    invoiceType,
    billCategory,
    guestName: guestName || 'Walk-In Guest',
    guestPhone,
    customerGstin,
    roomNumber,
    isInterstate,
    ...totals,
    paymentMethod,
    status: totals.balanceDue === 0 ? 'Paid' : 'Partial',
  };

  const whatsappShareUrl = `https://wa.me/${(guestPhone || '').replace(/\D/g, '')}?text=${encodeURIComponent(
    `Greetings from ${settings.hotelName}! Invoice ${activePreviewInv.invoiceNumber} for ${formatINR(
      activePreviewInv.grandTotal
    )} is ready. Balance Due: ${formatINR(activePreviewInv.balanceDue)}.`
  )}`;

  const emailShareUrl = `mailto:?subject=${encodeURIComponent(
    `Invoice ${activePreviewInv.invoiceNumber} - ${settings.hotelName}`
  )}&body=${encodeURIComponent(
    `Dear ${activePreviewInv.guestName},\n\nPlease find your invoice details:\nInvoice #: ${activePreviewInv.invoiceNumber}\nTotal Amount: ${formatINR(
      activePreviewInv.grandTotal
    )}\nBalance Due: ${formatINR(activePreviewInv.balanceDue)}\n\nRegards,\n${settings.hotelName}`
  )}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Commercial GST Billing Engine"
        subtitle="Create Tax Invoices, Proforma, Estimates & Credit Notes with configurable HSN/SAC & CGST/SGST/IGST"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <Eye className="w-4 h-4" /> Preview & Print
            </button>
            <button
              type="button"
              onClick={() => downloadInvoicePDF(activePreviewInv, settings)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
          </div>
        }
      />

      <form onSubmit={handleSaveInvoice} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 Cols: Customer & Line Items */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Document Type</label>
                <select value={invoiceType} onChange={(e) => setInvoiceType(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                  {INVOICE_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bill Category</label>
                <select value={billCategory} onChange={(e) => setBillCategory(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                  {BILL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Room / Table #</label>
                <input value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="e.g. 204 or T-05" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Guest / Customer Name *</label>
                <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="Full Name or Company" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                <input value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="+91 98XXXXXXXX" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Customer GSTIN (Optional)</label>
                <input value={customerGstin} onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="29AABCI1234K1Z2" />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-2 text-xs font-medium text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isInterstate} onChange={(e) => setIsInterstate(e.target.checked)} />
                Interstate Supply (Apply IGST instead of CGST + SGST)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isTaxInclusive} onChange={(e) => setIsTaxInclusive(e.target.checked)} />
                Tax-Inclusive Unit Pricing
              </label>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Invoice Line Items</h3>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line Item
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2">Description</th>
                    <th className="py-2 px-1 w-24">HSN/SAC</th>
                    <th className="py-2 px-1 w-16">Qty</th>
                    <th className="py-2 px-1 w-24">Rate (₹)</th>
                    <th className="py-2 px-1 w-20">GST %</th>
                    <th className="py-2 px-1 w-20">Disc (₹)</th>
                    <th className="py-2 pl-2 text-right w-24">Total</th>
                    <th className="py-2 w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it, idx) => {
                    const comp = totals.items[idx];
                    return (
                      <tr key={idx}>
                        <td className="py-2 pr-2">
                          <input
                            required
                            value={it.description}
                            onChange={(e) => updateItem(idx, 'description', e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                            placeholder="Service / Product description"
                          />
                        </td>
                        <td className="py-2 px-1">
                          <input
                            value={it.hsn}
                            onChange={(e) => updateItem(idx, 'hsn', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
                          />
                        </td>
                        <td className="py-2 px-1">
                          <input
                            type="number"
                            min="1"
                            value={it.quantity}
                            onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
                          />
                        </td>
                        <td className="py-2 px-1">
                          <input
                            type="number"
                            min="0"
                            value={it.unitPrice}
                            onChange={(e) => updateItem(idx, 'unitPrice', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
                          />
                        </td>
                        <td className="py-2 px-1">
                          <select
                            value={it.gstRate}
                            onChange={(e) => updateItem(idx, 'gstRate', Number(e.target.value))}
                            className="w-full px-1.5 py-1.5 border border-slate-300 rounded-md"
                          >
                            <option value={0}>0%</option>
                            <option value={5}>5%</option>
                            <option value={12}>12%</option>
                            <option value={18}>18%</option>
                            <option value={28}>28%</option>
                          </select>
                        </td>
                        <td className="py-2 px-1">
                          <input
                            type="number"
                            min="0"
                            value={it.discount}
                            onChange={(e) => updateItem(idx, 'discount', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
                          />
                        </td>
                        <td className="py-2 pl-2 text-right font-semibold text-slate-900">
                          {formatINR(comp?.lineTotal || 0)}
                        </td>
                        <td className="py-2 text-right">
                          <button type="button" onClick={() => removeItem(idx)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Quick Tax Preset Chips */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
              <span className="text-[11px] text-slate-500 mr-1 self-center">Quick Presets:</span>
              {Object.values(DEFAULT_TAX_RATES).slice(0, 5).map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setItems([
                      ...items,
                      { description: preset.label, hsn: preset.hsn, quantity: 1, unitPrice: 1000, gstRate: preset.rate, discount: 0 },
                    ])
                  }
                  className="px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 text-slate-700"
                >
                  + {preset.label} ({preset.rate}%)
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Summary, Payment & Actions */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2">Tax & Payment Summary</h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bill Discount</label>
                <input type="number" min="0" value={billDiscount} onChange={(e) => setBillDiscount(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Discount Type</label>
                <select value={billDiscountType} onChange={(e) => setBillDiscountType(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg">
                  <option value="flat">Flat (₹)</option>
                  <option value="percent">Percent (%)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <div className="flex justify-between"><span>Subtotal:</span><span>{formatINR(totals.subtotal)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Discounts:</span><span>-{formatINR(totals.totalDiscount)}</span></div>
              <div className="flex justify-between"><span>Taxable Value:</span><span className="font-medium">{formatINR(totals.taxableValue)}</span></div>
              {isInterstate ? (
                <div className="flex justify-between"><span>IGST:</span><span>{formatINR(totals.igst)}</span></div>
              ) : (
                <>
                  <div className="flex justify-between"><span>CGST:</span><span>{formatINR(totals.cgst)}</span></div>
                  <div className="flex justify-between"><span>SGST:</span><span>{formatINR(totals.sgst)}</span></div>
                </>
              )}
              <div className="flex justify-between text-slate-500"><span>Round Off:</span><span>{formatINR(totals.roundOff)}</span></div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total:</span><span>{formatINR(totals.grandTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Advance Paid (₹)</label>
                <input type="number" min="0" value={advancePaid} onChange={(e) => setAdvancePaid(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Received Now (₹)</label>
                <input type="number" min="0" value={amountReceived} onChange={(e) => setAmountReceived(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg">
                <option>UPI</option>
                <option>Cash</option>
                <option>Credit Card</option>
                <option>Debit Card</option>
                <option>Bank Transfer</option>
                <option>Corporate Credit</option>
              </select>
            </div>

            <div className="flex justify-between text-sm font-bold text-blue-700 pt-1">
              <span>Balance Due:</span>
              <span>{formatINR(totals.balanceDue)}</span>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Invoice
            </button>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 py-2 border border-emerald-300 bg-emerald-50 text-emerald-800 rounded-lg font-medium hover:bg-emerald-100"
              >
                <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
              </a>
              <a
                href={emailShareUrl}
                className="inline-flex items-center justify-center gap-1.5 py-2 border border-slate-300 bg-slate-50 text-slate-800 rounded-lg font-medium hover:bg-slate-100"
              >
                <Mail className="w-3.5 h-3.5" /> Email
              </a>
            </div>
          </div>
        </div>
      </form>

      {/* Multi-Format Print Preview Modal (A4, 80mm, 58mm) */}
      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Invoice Print Preview" size="xl">
        <div className="space-y-4">
          <div className="flex items-center justify-between no-print">
            <div className="flex gap-2">
              {[
                { id: 'a4', label: 'A4 GST Invoice' },
                { id: '80mm', label: '80mm Thermal' },
                { id: '58mm', label: '58mm Thermal' },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  onClick={() => setPrintFormat(fmt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                    printFormat === fmt.id ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg"
            >
              <Printer className="w-4 h-4" /> Print Now
            </button>
          </div>

          <div
            className={`border border-slate-300 rounded-lg p-6 bg-white mx-auto ${
              printFormat === '80mm'
                ? 'max-w-[320px] text-[11px] print-container-80mm'
                : printFormat === '58mm'
                ? 'max-w-[230px] text-[10px] print-container-58mm'
                : 'w-full text-xs print-container-a4'
            }`}
          >
            <div className="text-center border-b border-slate-300 pb-3">
              <div className="font-bold text-base text-slate-900">{settings.hotelName}</div>
              <div className="text-slate-600">{settings.businessName}</div>
              <div className="text-slate-500">{settings.address}</div>
              <div className="font-medium mt-0.5">GSTIN: {settings.gstin} • Ph: {settings.phone}</div>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-200">
              <div>
                <div><strong>Bill To:</strong> {activePreviewInv.guestName}</div>
                {activePreviewInv.customerGstin && <div>GSTIN: {activePreviewInv.customerGstin}</div>}
              </div>
              <div className="text-right">
                <div><strong>{activePreviewInv.invoiceType}</strong></div>
                <div># {activePreviewInv.invoiceNumber}</div>
                <div>Date: {formatDateIN(activePreviewInv.invoiceDate)}</div>
              </div>
            </div>
            <table className="w-full my-3 text-left">
              <thead>
                <tr className="border-b border-slate-300">
                  <th className="py-1">Item</th>
                  <th className="py-1 text-right">Qty</th>
                  <th className="py-1 text-right">Amt</th>
                </tr>
              </thead>
              <tbody>
                {activePreviewInv.items.map((it, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="py-1">{it.description} ({it.gstRate}%)</td>
                    <td className="py-1 text-right">{it.quantity}</td>
                    <td className="py-1 text-right">{formatINR(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="space-y-1 text-right border-t border-slate-300 pt-2">
              <div>Taxable: {formatINR(activePreviewInv.taxableValue)}</div>
              <div>Total GST: {formatINR(activePreviewInv.totalTax)}</div>
              <div className="font-bold text-sm">Grand Total: {formatINR(activePreviewInv.grandTotal)}</div>
              <div>Balance Due: {formatINR(activePreviewInv.balanceDue)}</div>
            </div>
            <div className="mt-4 pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500">
              Thank you for visiting {settings.hotelName}!
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
