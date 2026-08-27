const PDFDocument = require('pdfkit');
const { formatCurrency, formatDate } = require('./formatHelpers');

/**
 * Create a new PDF document, pipe it to the response, and return the doc.
 * Caller is responsible for calling doc.end() when finished writing.
 */
function startPdf(res, filename) {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  doc.pipe(res);
  return doc;
}

function drawHeader(doc, settings, title) {
  doc.fontSize(16).font('Helvetica-Bold').text(settings.businessName || 'Installment Business', { align: 'center' });
  const contactLine = [settings.phone1, settings.phone2].filter(Boolean).join('  |  ');
  if (contactLine) doc.fontSize(9).font('Helvetica').text(contactLine, { align: 'center' });
  if (settings.address) doc.fontSize(9).text(settings.address, { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(13).font('Helvetica-Bold').text(title, { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(9).font('Helvetica').fillColor('#666').text(`Generated: ${formatDate(new Date())}`, { align: 'center' });
  doc.fillColor('#000');
  doc.moveDown(1);
}

/**
 * Draw a simple table. columns: [{ header, width, key, align, format }]
 */
function drawTable(doc, columns, rows, options = {}) {
  const startX = doc.page.margins.left;
  const rowHeight = options.rowHeight || 20;
  let y = doc.y;

  function drawRow(values, opts = {}) {
    let x = startX;
    doc.font(opts.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(opts.fontSize || 8);
    if (opts.bg) {
      doc.rect(startX, y, columns.reduce((s, c) => s + c.width, 0), rowHeight).fill(opts.bg);
      doc.fillColor('#000');
    }
    columns.forEach((col, i) => {
      doc.text(String(values[i] ?? ''), x + 3, y + 5, { width: col.width - 6, align: col.align || 'left' });
      x += col.width;
    });
    y += rowHeight;
  }

  // header
  if (y + rowHeight > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
    y = doc.y;
  }
  drawRow(columns.map((c) => c.header), { bold: true, bg: '#e5e7eb' });

  rows.forEach((row) => {
    if (y + rowHeight > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      y = doc.page.margins.top;
      drawRow(columns.map((c) => c.header), { bold: true, bg: '#e5e7eb' });
    }
    const values = columns.map((c) => {
      const raw = typeof c.key === 'function' ? c.key(row) : row[c.key];
      return c.format ? c.format(raw, row) : raw;
    });
    drawRow(values);
  });

  doc.y = y + 10;
}

function generateReceiptPdf(res, { settings, customer, plan, installment, payment }) {
  const doc = startPdf(res, `receipt-${payment.receiptNumber}.pdf`);
  drawHeader(doc, settings, 'PAYMENT RECEIPT');

  doc.fontSize(9);
  doc.text(`Receipt No: ${payment.receiptNumber}`);
  doc.text(`Date: ${formatDate(payment.paymentDate)}`);
  doc.moveDown(0.5);
  doc.text(`Customer: ${customer.name}`);
  doc.text(`Phone: ${customer.contactNumber}`);
  doc.moveDown(0.5);
  doc.text(`Product: ${plan.productName}`);
  doc.text(`Total Price: ${formatCurrency(plan.sellingPrice, settings.currency)}`);
  doc.text(`Down Payment: ${formatCurrency(plan.downPayment, settings.currency)}`);
  doc.text(`Installment Number: ${installment.installmentNumber}`);
  doc.moveDown(0.5);
  doc.font('Helvetica-Bold').text(`Amount Paid Today: ${formatCurrency(payment.amount, settings.currency)}`);
  doc.font('Helvetica').text(`Previous Remaining: ${formatCurrency(payment.previousBalance, settings.currency)}`);
  doc.text(`New Remaining: ${formatCurrency(payment.newBalance, settings.currency)}`);
  doc.text(`Payment Method: ${payment.paymentMethod}`);
  if (payment.notes) doc.text(`Notes: ${payment.notes}`);

  if (settings.showProfitOnReceipt) {
    doc.moveDown(0.5);
    doc.fillColor('#666').text(`Purchase Cost: ${formatCurrency(plan.purchaseCost, settings.currency)}`);
    doc.text(`Expected Profit: ${formatCurrency(plan.expectedProfit, settings.currency)}`);
    doc.fillColor('#000');
  }

  doc.moveDown(2);
  const y = doc.y;
  doc.text('Admin Signature: ______________________', 40, y);
  doc.text('Customer Signature: ______________________', 320, y);

  if (settings.receiptFooter) {
    doc.moveDown(3);
    doc.fontSize(8).fillColor('#666').text(settings.receiptFooter, { align: 'center' });
  }

  doc.end();
}

function generateInstallmentSheetPdf(res, { settings, customer, plan, schedule }) {
  const doc = startPdf(res, `installment-sheet-${plan.contractId}.pdf`);
  drawHeader(doc, settings, 'INSTALLMENT SCHEDULE');

  doc.fontSize(9);
  doc.text(`Customer: ${customer.name}    Phone: ${customer.contactNumber}`);
  doc.text(`Product: ${plan.productName}`);
  doc.text(
    `Selling Price: ${formatCurrency(plan.sellingPrice, settings.currency)}    Monthly Installment: ${formatCurrency(
      plan.monthlyInstallment,
      settings.currency
    )}`
  );
  doc.text(`Total Paid: ${formatCurrency(plan.totalPaid, settings.currency)}    Remaining: ${formatCurrency(plan.remainingAmount, settings.currency)}`);
  doc.moveDown(0.8);

  drawTable(
    doc,
    [
      { header: 'No.', key: 'installmentNumber', width: 30, align: 'center' },
      { header: 'Month', key: 'monthLabel', width: 80 },
      { header: 'Due Date', key: 'dueDate', width: 65, format: (v) => formatDate(v) },
      { header: 'Amount Due', key: 'amountDue', width: 70, align: 'right', format: (v) => formatCurrency(v, settings.currency) },
      { header: 'Paid', key: 'paidAmount', width: 65, align: 'right', format: (v) => formatCurrency(v, settings.currency) },
      { header: 'Remaining', key: (r) => r.amountDue - r.paidAmount, width: 70, align: 'right', format: (v) => formatCurrency(v, settings.currency) },
      { header: 'Status', key: 'status', width: 60, align: 'center' },
      { header: 'Signature', key: () => '', width: 60 },
    ],
    schedule
  );

  doc.end();
}

function generateGenericTablePdf(res, { settings, title, filename, columns, rows }) {
  const doc = startPdf(res, filename);
  drawHeader(doc, settings, title);
  drawTable(doc, columns, rows);
  doc.end();
}

module.exports = {
  startPdf,
  drawHeader,
  drawTable,
  generateReceiptPdf,
  generateInstallmentSheetPdf,
  generateGenericTablePdf,
};
