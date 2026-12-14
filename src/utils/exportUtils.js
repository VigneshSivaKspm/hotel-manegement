import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateIN, formatINR } from './formatters';

export const exportToExcel = (rows, fileName = 'export.xlsx', sheetName = 'Data') => {
  if (!rows || rows.length === 0) return false;
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
  return true;
};

export const exportToCSV = (rows, fileName = 'export.csv') => {
  if (!rows || rows.length === 0) return false;
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
};

export const downloadInvoicePDF = (invoice, hotelSettings = {}) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const hotelName = hotelSettings.hotelName || 'GRAND ELITE HOTEL';
  const businessName = hotelSettings.businessName || 'Grand Elite Hospitality Pvt. Ltd.';
  const address = hotelSettings.address || '42, Residency Road, Ashok Nagar, Bengaluru - 560025';
  const gstin = hotelSettings.gstin || '29AABCG1234F1Z5';
  const phone = hotelSettings.phone || '+91 80 4123 8900';
  const email = hotelSettings.email || 'billing@grandelitehotel.in';

  // Header band
  doc.setFillColor(15, 23, 42); // #0F172A
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(hotelName, 14, 13);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(businessName, 14, 19);
  doc.text(`${address}`, 14, 24);
  doc.text(`GSTIN: ${gstin}  |  Ph: ${phone}  |  ${email}`, 14, 29);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text((invoice.invoiceType || 'TAX INVOICE').toUpperCase(), 196, 15, { align: 'right' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Invoice #: ${invoice.invoiceNumber}`, 196, 21, { align: 'right' });
  doc.text(`Date: ${formatDateIN(invoice.invoiceDate)}`, 196, 26, { align: 'right' });

  // Customer & Stay Info
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Billed To:', 14, 42);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.guestName || 'Walk-In Guest', 14, 47);
  if (invoice.guestPhone) doc.text(`Phone: ${invoice.guestPhone}`, 14, 52);
  if (invoice.customerGstin) doc.text(`Customer GSTIN: ${invoice.customerGstin}`, 14, 57);

  doc.setFont('helvetica', 'bold');
  doc.text('Stay / Order Details:', 125, 42);
  doc.setFont('helvetica', 'normal');
  doc.text(`Room / Table: ${invoice.roomNumber || invoice.tableNumber || 'N/A'}`, 125, 47);
  if (invoice.checkInDate) doc.text(`Check-In: ${formatDateIN(invoice.checkInDate)}`, 125, 52);
  if (invoice.checkOutDate) doc.text(`Check-Out: ${formatDateIN(invoice.checkOutDate)}`, 125, 57);
  doc.text(`Status: ${invoice.status || 'Paid'}`, 125, 62);

  // Items Table
  const tableRows = (invoice.items || []).map((item, idx) => [
    idx + 1,
    item.description,
    item.hsn || '996311',
    item.quantity,
    formatINR(item.unitPrice).replace('₹', 'Rs. '),
    `${item.gstRate || 0}%`,
    formatINR(item.taxableValue).replace('₹', 'Rs. '),
    formatINR(item.lineTotal).replace('₹', 'Rs. '),
  ]);

  autoTable(doc, {
    startY: 68,
    head: [['#', 'Description', 'HSN/SAC', 'Qty', 'Rate', 'GST', 'Taxable', 'Total']],
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 10 },
      2: { cellWidth: 20 },
      3: { cellWidth: 12, halign: 'right' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 14, halign: 'right' },
      6: { cellWidth: 26, halign: 'right' },
      7: { cellWidth: 28, halign: 'right' },
    },
  });

  const finalY = doc.lastAutoTable.finalY + 8;

  // Totals block
  const totalsX = 128;
  doc.setFontSize(9);
  doc.text('Taxable Value:', totalsX, finalY);
  doc.text(formatINR(invoice.taxableValue).replace('₹', 'Rs. '), 196, finalY, { align: 'right' });

  if (invoice.isInterstate) {
    doc.text('IGST:', totalsX, finalY + 5);
    doc.text(formatINR(invoice.igst).replace('₹', 'Rs. '), 196, finalY + 5, { align: 'right' });
  } else {
    doc.text('CGST:', totalsX, finalY + 5);
    doc.text(formatINR(invoice.cgst).replace('₹', 'Rs. '), 196, finalY + 5, { align: 'right' });
    doc.text('SGST:', totalsX, finalY + 10);
    doc.text(formatINR(invoice.sgst).replace('₹', 'Rs. '), 196, finalY + 10, { align: 'right' });
  }

  doc.text('Round Off:', totalsX, finalY + 15);
  doc.text(formatINR(invoice.roundOff || 0).replace('₹', 'Rs. '), 196, finalY + 15, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Grand Total:', totalsX, finalY + 22);
  doc.text(formatINR(invoice.grandTotal).replace('₹', 'Rs. '), 196, finalY + 22, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Paid / Advance:', totalsX, finalY + 28);
  doc.text(formatINR((invoice.advancePaid || 0) + (invoice.amountReceived || 0)).replace('₹', 'Rs. '), 196, finalY + 28, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.text('Balance Due:', totalsX, finalY + 33);
  doc.text(formatINR(invoice.balanceDue || 0).replace('₹', 'Rs. '), 196, finalY + 33, { align: 'right' });

  // Terms & Signatory
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Terms & Conditions:', 14, finalY + 4);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const terms = hotelSettings.invoiceTerms || '1. Check-out time is 11:00 AM.\n2. Subject to local jurisdiction.\n3. This is a computer-generated demonstration invoice.';
  doc.text(terms, 14, finalY + 9, { maxWidth: 100 });

  doc.setFontSize(8.5);
  doc.text('For ' + hotelName, 196, finalY + 50, { align: 'right' });
  doc.text('Authorized Signatory', 196, finalY + 62, { align: 'right' });

  doc.save(`${invoice.invoiceNumber || 'Invoice'}.pdf`);
};

export const downloadReportPDF = (title, columns, rows, fileName = 'report.pdf', hotelSettings = {}) => {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  const hotelName = hotelSettings.hotelName || 'GRAND ELITE HOTEL';

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(hotelName, 14, 14);
  doc.setFontSize(11);
  doc.text(title, 14, 21);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated on: ${formatDateIN(new Date().toISOString())} (Demonstration Report)`, 14, 26);

  autoTable(doc, {
    startY: 31,
    head: [columns],
    body: rows,
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
  });

  doc.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
};
