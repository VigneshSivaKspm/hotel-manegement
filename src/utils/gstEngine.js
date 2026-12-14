import { roundCurrency } from './formatters';

export const DEFAULT_TAX_RATES = {
  room_standard: { label: 'Room Tariff (<= ₹7,500)', rate: 12, hsn: '996311' },
  room_luxury: { label: 'Room Tariff (> ₹7,500)', rate: 18, hsn: '996311' },
  restaurant: { label: 'Restaurant & F&B (Non-AC/AC)', rate: 5, hsn: '996331' },
  room_service: { label: 'Room Service F&B', rate: 5, hsn: '996332' },
  laundry: { label: 'Laundry & Dry Cleaning', rate: 18, hsn: '999712' },
  banquet: { label: 'Banquet & Conference Hall', rate: 18, hsn: '996334' },
  transport: { label: 'Cab & Airport Transfer', rate: 5, hsn: '996412' },
  minibar: { label: 'Minibar & Packaged Goods', rate: 18, hsn: '220210' },
  other_service: { label: 'Other Hotel Services', rate: 18, hsn: '999799' },
  exempt: { label: 'Tax Exempt / Zero Rated', rate: 0, hsn: '996300' },
};

/**
 * Computes line-item and invoice-level GST breakdown.
 * Supports tax-exclusive and tax-inclusive pricing, intrastate (CGST+SGST) and interstate (IGST).
 */
export const calculateInvoiceTotals = ({
  items = [],
  billDiscount = 0,
  billDiscountType = 'flat', // 'flat' | 'percent'
  isInterstate = false,
  isTaxInclusive = false,
  applyRoundOff = true,
  advancePaid = 0,
  amountReceived = 0,
}) => {
  let rawSubtotal = 0;
  let itemDiscountTotal = 0;

  const computedItems = items.map((item) => {
    const qty = Number(item.quantity) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    const gstRate = Number(item.gstRate ?? 12);
    const lineGross = roundCurrency(qty * unitPrice);
    const itemDiscount =
      item.discountType === 'percent'
        ? roundCurrency((lineGross * (Number(item.discount) || 0)) / 100)
        : roundCurrency(Number(item.discount) || 0);

    const netLineAmount = Math.max(0, roundCurrency(lineGross - itemDiscount));
    rawSubtotal = roundCurrency(rawSubtotal + lineGross);
    itemDiscountTotal = roundCurrency(itemDiscountTotal + itemDiscount);

    let taxableValue = netLineAmount;
    let lineTax = 0;

    if (isTaxInclusive && gstRate > 0) {
      taxableValue = roundCurrency(netLineAmount / (1 + gstRate / 100));
      lineTax = roundCurrency(netLineAmount - taxableValue);
    } else {
      lineTax = roundCurrency((taxableValue * gstRate) / 100);
    }

    const cgst = isInterstate ? 0 : roundCurrency(lineTax / 2);
    const sgst = isInterstate ? 0 : roundCurrency(lineTax - cgst);
    const igst = isInterstate ? lineTax : 0;
    const lineTotal = roundCurrency(taxableValue + cgst + sgst + igst);

    return {
      ...item,
      quantity: qty,
      unitPrice,
      gstRate,
      lineGross,
      itemDiscount,
      taxableValue,
      cgst,
      sgst,
      igst,
      totalTax: roundCurrency(cgst + sgst + igst),
      lineTotal,
    };
  });

  const preBillDiscountTaxable = computedItems.reduce((sum, i) => sum + i.taxableValue, 0);
  const billDiscVal =
    billDiscountType === 'percent'
      ? roundCurrency((preBillDiscountTaxable * (Number(billDiscount) || 0)) / 100)
      : roundCurrency(Number(billDiscount) || 0);

  const discountRatio =
    preBillDiscountTaxable > 0
      ? Math.max(0, (preBillDiscountTaxable - billDiscVal) / preBillDiscountTaxable)
      : 1;

  let taxableValue = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  const finalItems = computedItems.map((item) => {
    const adjTaxable = roundCurrency(item.taxableValue * discountRatio);
    const adjTax = roundCurrency((adjTaxable * item.gstRate) / 100);
    const adjCgst = isInterstate ? 0 : roundCurrency(adjTax / 2);
    const adjSgst = isInterstate ? 0 : roundCurrency(adjTax - adjCgst);
    const adjIgst = isInterstate ? adjTax : 0;

    taxableValue = roundCurrency(taxableValue + adjTaxable);
    cgst = roundCurrency(cgst + adjCgst);
    sgst = roundCurrency(sgst + adjSgst);
    igst = roundCurrency(igst + adjIgst);

    return {
      ...item,
      taxableValue: adjTaxable,
      cgst: adjCgst,
      sgst: adjSgst,
      igst: adjIgst,
      totalTax: roundCurrency(adjCgst + adjSgst + adjIgst),
      lineTotal: roundCurrency(adjTaxable + adjCgst + adjSgst + adjIgst),
    };
  });

  const totalTax = roundCurrency(cgst + sgst + igst);
  const unroundedGrand = roundCurrency(taxableValue + totalTax);
  const roundOff = applyRoundOff ? roundCurrency(Math.round(unroundedGrand) - unroundedGrand) : 0;
  const grandTotal = roundCurrency(unroundedGrand + roundOff);
  const totalDiscount = roundCurrency(itemDiscountTotal + billDiscVal);
  const totalPaid = roundCurrency((Number(advancePaid) || 0) + (Number(amountReceived) || 0));
  const balanceDue = Math.max(0, roundCurrency(grandTotal - totalPaid));

  return {
    items: finalItems,
    subtotal: rawSubtotal,
    itemDiscountTotal,
    billDiscountAmount: billDiscVal,
    totalDiscount,
    taxableValue,
    cgst,
    sgst,
    igst,
    totalTax,
    roundOff,
    grandTotal,
    advancePaid: roundCurrency(advancePaid),
    amountReceived: roundCurrency(amountReceived),
    totalPaid,
    balanceDue,
  };
};
