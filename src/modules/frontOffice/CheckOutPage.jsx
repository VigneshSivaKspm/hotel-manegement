import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Download, LogOut, Plus } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { DataTable, Modal, PageHeader } from '../../components/ui/CommonUI';
import { diffNights, formatDateIN, formatINR, todayISO } from '../../utils/formatters';
import { calculateInvoiceTotals } from '../../utils/gstEngine';
import { downloadInvoicePDF } from '../../utils/exportUtils';

export default function CheckOutPage() {
  const activeBranchId = useHotelStore((s) => s.activeBranchId);
  const checkInsAll = useHotelStore((s) => s.checkIns);
  const settings = useHotelStore((s) => s.settings);
  const addFolioCharge = useHotelStore((s) => s.addFolioCharge);
  const performCheckOut = useHotelStore((s) => s.performCheckOut);

  const [selectedFolio, setSelectedFolio] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [isInterstate, setIsInterstate] = useState(false);
  const [isCorporateCredit, setIsCorporateCredit] = useState(false);
  const [extraChargeModal, setExtraChargeModal] = useState(null);
  const [chargeForm, setChargeForm] = useState({ category: 'Room Service', description: '', amount: 0, gstRate: 5 });
  const [completedInvoice, setCompletedInvoice] = useState(null);

  const activeFolios = useMemo(
    () =>
      checkInsAll.filter(
        (c) => (activeBranchId === 'ALL' || c.branchId === activeBranchId) && c.status === 'Active'
      ),
    [checkInsAll, activeBranchId]
  );

  const buildItemsForFolio = (folio) => {
    if (!folio) return [];
    const nights = diffNights(folio.checkInDate, todayISO());
    const items = [
      {
        description: `Room Stay Charges — Room ${folio.roomNumber} (${folio.roomCategory})`,
        hsn: '996311',
        quantity: nights,
        unitPrice: folio.roomTariff,
        gstRate: folio.gstRate || 12,
        discount: 0,
      },
    ];
    (folio.folioCharges || []).forEach((chg) => {
      items.push({
        description: `${chg.category}: ${chg.description}`,
        hsn: chg.category === 'Laundry' ? '999712' : '996331',
        quantity: 1,
        unitPrice: Number(chg.amount) || 0,
        gstRate: Number(chg.gstRate ?? 5),
        discount: 0,
      });
    });
    return items;
  };

  const previewTotals = useMemo(() => {
    if (!selectedFolio) return null;
    const items = buildItemsForFolio(selectedFolio);
    return calculateInvoiceTotals({
      items,
      billDiscount: discount,
      isInterstate,
      advancePaid: selectedFolio.advancePaid || 0,
      amountReceived: paymentAmount,
    });
  }, [selectedFolio, discount, isInterstate, paymentAmount]);

  const openSettle = (folio) => {
    setSelectedFolio(folio);
    setDiscount(0);
    setIsInterstate(false);
    setIsCorporateCredit(false);
    const items = buildItemsForFolio(folio);
    const t = calculateInvoiceTotals({ items, advancePaid: folio.advancePaid || 0 });
    setPaymentAmount(t.balanceDue);
  };

  const handleAddCharge = (e) => {
    e.preventDefault();
    addFolioCharge(extraChargeModal.id, {
      category: chargeForm.category,
      description: chargeForm.description,
      amount: Number(chargeForm.amount),
      gstRate: Number(chargeForm.gstRate),
    });
    toast.success(`Added ${chargeForm.category} charge to Room ${extraChargeModal.roomNumber}`);
    setExtraChargeModal(null);
    setChargeForm({ category: 'Room Service', description: '', amount: 0, gstRate: 5 });
  };

  const handleConfirmCheckOut = () => {
    const items = buildItemsForFolio(selectedFolio);
    const res = performCheckOut(selectedFolio.id, {
      items,
      discount: Number(discount) || 0,
      paymentAmount: isCorporateCredit ? 0 : Number(paymentAmount) || 0,
      paymentMethod,
      isInterstate,
      isCorporateCredit,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Check-out complete! Room ${selectedFolio.roomNumber} sent to Housekeeping.`);
    setSelectedFolio(null);
    setCompletedInvoice(res.invoice);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Check-Out & Folio Settlement"
        subtitle="Review room tariffs, posted F&B/laundry charges, calculate GST, collect balance & generate invoice"
      />

      <DataTable
        data={activeFolios}
        searchPlaceholder="Search by room number, guest name, folio ID..."
        columns={[
          { key: 'roomNumber', label: 'Room', render: (c) => <span className="font-bold text-slate-900">{c.roomNumber}</span> },
          { key: 'guestName', label: 'Guest', render: (c) => <div><div className="font-medium">{c.guestName}</div><div className="text-xs text-slate-500">{c.guestMobile}</div></div> },
          { key: 'checkInDate', label: 'Check-In', render: (c) => formatDateIN(c.checkInDate) },
          { key: 'nights', label: 'Nights', render: (c) => diffNights(c.checkInDate, todayISO()) },
          { key: 'folioCharges', label: 'Extra Charges', render: (c) => `${(c.folioCharges || []).length} items` },
          { key: 'advancePaid', label: 'Advance Paid', align: 'right', render: (c) => formatINR(c.advancePaid) },
          {
            key: 'act',
            label: 'Actions',
            render: (c) => (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setExtraChargeModal(c)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Charge
                </button>
                <button
                  onClick={() => openSettle(c)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Settle & Check-Out
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* Add Folio Charge Modal */}
      <Modal open={Boolean(extraChargeModal)} onClose={() => setExtraChargeModal(null)} title={`Post Charge to Room ${extraChargeModal?.roomNumber}`} size="sm">
        <form onSubmit={handleAddCharge} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select value={chargeForm.category} onChange={(e) => setChargeForm({ ...chargeForm, category: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
              <option>Room Service</option>
              <option>Laundry</option>
              <option>Minibar</option>
              <option>Cab / Airport Transfer</option>
              <option>Extra Bed</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
            <input required value={chargeForm.description} onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="e.g. Evening Snacks & Tea" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹) *</label>
              <input type="number" min="1" required value={chargeForm.amount} onChange={(e) => setChargeForm({ ...chargeForm, amount: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">GST Rate (%)</label>
              <select value={chargeForm.gstRate} onChange={(e) => setChargeForm({ ...chargeForm, gstRate: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18%</option>
                <option value={0}>0%</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setExtraChargeModal(null)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg">Add to Folio</button>
          </div>
        </form>
      </Modal>

      {/* Final Settlement Modal */}
      <Modal
        open={Boolean(selectedFolio)}
        onClose={() => setSelectedFolio(null)}
        title={`Final Check-Out Settlement — Room ${selectedFolio?.roomNumber}`}
        subtitle={`Guest: ${selectedFolio?.guestName} • Check-In: ${formatDateIN(selectedFolio?.checkInDate)}`}
        size="lg"
      >
        {selectedFolio && previewTotals && (
          <div className="space-y-4 text-sm">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                    <th className="px-3 py-2 text-right">GST</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewTotals.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-medium">{it.description}</td>
                      <td className="px-3 py-2 text-right">{it.quantity}</td>
                      <td className="px-3 py-2 text-right">{formatINR(it.unitPrice)}</td>
                      <td className="px-3 py-2 text-right">{it.gstRate}%</td>
                      <td className="px-3 py-2 text-right font-semibold">{formatINR(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bill Discount (₹)</label>
                  <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={isInterstate} onChange={(e) => setIsInterstate(e.target.checked)} />
                    Interstate IGST
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={isCorporateCredit} onChange={(e) => setIsCorporateCredit(e.target.checked)} />
                    Corporate Credit Bill
                  </label>
                </div>
                {!isCorporateCredit && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
                      <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
                        <option>UPI</option>
                        <option>Credit Card</option>
                        <option>Debit Card</option>
                        <option>Cash</option>
                        <option>Bank Transfer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Collect Now (₹)</label>
                      <input type="number" min="0" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between"><span>Taxable Value:</span><strong>{formatINR(previewTotals.taxableValue)}</strong></div>
                <div className="flex justify-between"><span>Total GST ({isInterstate ? 'IGST' : 'CGST+SGST'}):</span><strong>{formatINR(previewTotals.totalTax)}</strong></div>
                <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-200">
                  <span>Grand Total:</span><span>{formatINR(previewTotals.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-700"><span>Less Advance Paid:</span><strong>-{formatINR(previewTotals.advancePaid)}</strong></div>
                <div className="flex justify-between text-blue-700 font-bold text-sm pt-1">
                  <span>Remaining Balance:</span><span>{formatINR(previewTotals.balanceDue)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setSelectedFolio(null)} className="px-4 py-2 border border-slate-300 rounded-lg">Cancel</button>
              <button onClick={handleConfirmCheckOut} className="px-5 py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 cursor-pointer">
                Confirm Check-Out & Generate Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Check-Out Success & Invoice Download Modal */}
      <Modal open={Boolean(completedInvoice)} onClose={() => setCompletedInvoice(null)} title="Check-Out Completed" size="sm">
        {completedInvoice && (
          <div className="text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <div>
              <div className="text-base font-bold text-slate-900">Invoice {completedInvoice.invoiceNumber}</div>
              <div className="text-xs text-slate-500 mt-1">
                Guest checked out, room marked Cleaning Required, and Housekeeping task created.
              </div>
            </div>
            <div className="flex justify-center gap-2">
              <button
                onClick={() => downloadInvoicePDF(completedInvoice, settings)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
              >
                <Download className="w-4 h-4" /> Download GST PDF
              </button>
              <button onClick={() => setCompletedInvoice(null)} className="px-4 py-2 border border-slate-300 text-xs font-medium rounded-lg">
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
