import client from './client';

export const authApi = {
  login: (email, password) => client.post('/auth/login', { email, password }),
};

export const customerApi = {
  list: (params) => client.get('/customers', { params }),
  get: (id) => client.get(`/customers/${id}`),
  create: (data) => client.post('/customers', data),
  update: (id, data) => client.put(`/customers/${id}`, data),
  archive: (id, permanent = false) => client.delete(`/customers/${id}${permanent ? '?permanent=true' : ''}`),
};

export const planApi = {
  list: (params) => client.get('/installment-plans', { params }),
  get: (id) => client.get(`/installment-plans/${id}`),
  create: (data) => client.post('/installment-plans', data),
  update: (id, data) => client.put(`/installment-plans/${id}`, data),
  changeDuration: (id, newDurationMonths, confirm) =>
    client.patch(`/installment-plans/${id}/duration`, { newDurationMonths, confirm }),
  changeMonthly: (id, newMonthlyInstallment, confirm) =>
    client.patch(`/installment-plans/${id}/monthly-installment`, { newMonthlyInstallment, confirm }),
};

export const installmentApi = {
  list: (params) => client.get('/installments', { params }),
  get: (id) => client.get(`/installments/${id}`),
  pay: (id, data) => client.post(`/installments/${id}/payment`, data),
  markMissed: (id, data) => client.post(`/installments/${id}/missed`, data),
};

export const paymentApi = {
  list: (params) => client.get('/payments', { params }),
};

export const dashboardApi = {
  summary: () => client.get('/dashboard/summary'),
  overdue: () => client.get('/dashboard/overdue'),
  outstanding: () => client.get('/dashboard/outstanding'),
};

export const reportApi = {
  daily: (params) => client.get('/reports/daily', { params }),
  monthly: (params) => client.get('/reports/monthly', { params }),
  profit: () => client.get('/reports/profit'),
  loss: () => client.get('/reports/loss'),
  monthlyProfit: () => client.get('/reports/monthly-profit'),
  outstanding: () => client.get('/reports/outstanding'),
  overdue: () => client.get('/reports/overdue'),
  missed: () => client.get('/reports/missed'),
  customerLedger: (customerId) => client.get('/reports/customer-ledger', { params: { customerId } }),
};

export const settingsApi = {
  get: () => client.get('/settings'),
  update: (data) => client.put('/settings', data),
};

// Downloads a binary (PDF/Excel) via the authenticated axios client, since these
// endpoints require the JWT Authorization header and can't be opened via a plain <a href>.
async function download(url, fallbackFilename) {
  const res = await client.get(url, { responseType: 'blob' });
  const disposition = res.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : fallbackFilename;
  const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  const isPdf = filename.endsWith('.pdf');
  if (isPdf) {
    window.open(blobUrl, '_blank');
  } else {
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
}

export const exportApi = {
  receiptPdf: (paymentId) => download(`/exports/receipt/${paymentId}/pdf`, 'receipt.pdf'),
  installmentSheetPdf: (planId) => download(`/exports/installment-sheet/${planId}/pdf`, 'installment-sheet.pdf'),
  customerLedgerPdf: (customerId) => download(`/exports/customer-ledger/pdf?customerId=${customerId}`, 'customer-ledger.pdf'),

  dailyCollectionPdf: () => download('/exports/reports/daily/pdf', 'daily-collection.pdf'),
  monthlyCollectionPdf: () => download('/exports/reports/monthly/pdf', 'monthly-collection.pdf'),
  profitLossPdf: () => download('/exports/reports/profit-loss/pdf', 'profit-loss-report.pdf'),
  outstandingPdf: () => download('/exports/reports/outstanding/pdf', 'outstanding-report.pdf'),
  overduePdf: () => download('/exports/reports/overdue/pdf', 'overdue-report.pdf'),
  missedPdf: () => download('/exports/reports/missed/pdf', 'missed-installment-report.pdf'),

  customersExcel: () => download('/exports/customers/excel', 'customers.xlsx'),
  paymentsExcel: () => download('/exports/payments/excel', 'payments.xlsx'),
  installmentsExcel: () => download('/exports/installments/excel', 'installments.xlsx'),
  outstandingExcel: () => download('/exports/outstanding/excel', 'outstanding.xlsx'),
  overdueExcel: () => download('/exports/overdue/excel', 'overdue.xlsx'),
  missedExcel: () => download('/exports/missed/excel', 'missed-installments.xlsx'),
  profitLossExcel: () => download('/exports/profit-loss/excel', 'profit-loss.xlsx'),
};
