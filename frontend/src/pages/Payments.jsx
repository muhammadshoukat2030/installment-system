import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { paymentApi, exportApi } from '../api/services';
import { formatCurrency, formatDate } from '../utils/format';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setLoading(true);
    paymentApi
      .list({ page, limit: 20 })
      .then((res) => {
        setPayments(res.data.data);
        setPages(res.data.pages || 1);
      })
      .finally(() => setLoading(false));
  }, [page]);

  async function handleExportExcel() {
    setExporting(true);
    try {
      await exportApi.paymentsExcel();
    } catch (err) {
      toast.error('Failed to export payments.');
    } finally {
      setExporting(false);
    }
  }

  async function handleReceipt(paymentId) {
    try {
      await exportApi.receiptPdf(paymentId);
    } catch (err) {
      toast.error('Failed to generate receipt.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 no-print">
        <h1 className="text-xl font-bold">Payment History</h1>
        <button className="btn-secondary" disabled={exporting} onClick={handleExportExcel}>
          <FileSpreadsheet className="w-4 h-4" /> Export Excel
        </button>
      </div>

      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500 text-left">
            <tr>
              <th className="px-4 py-2 font-medium">Payment Date</th>
              <th className="px-4 py-2 font-medium">Customer</th>
              <th className="px-4 py-2 font-medium">Installment No.</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Method</th>
              <th className="px-4 py-2 font-medium">Previous Balance</th>
              <th className="px-4 py-2 font-medium">New Balance</th>
              <th className="px-4 py-2 font-medium">Receipt #</th>
              <th className="px-4 py-2 font-medium no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-gray-400">
                  Loading...
                </td>
              </tr>
            )}
            {!loading && payments.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-gray-400">
                  No payments recorded yet.
                </td>
              </tr>
            )}
            {!loading &&
              payments.map((p) => (
                <tr key={p._id} className="border-t border-gray-100 dark:border-gray-800">
                  <td className="px-4 py-2">{formatDate(p.paymentDate)}</td>
                  <td className="px-4 py-2">{p.customerId?.name}</td>
                  <td className="px-4 py-2">#{p.installmentId?.installmentNumber}</td>
                  <td className="px-4 py-2 font-medium text-green-600">{formatCurrency(p.amount)}</td>
                  <td className="px-4 py-2">{p.paymentMethod}</td>
                  <td className="px-4 py-2">{formatCurrency(p.previousBalance)}</td>
                  <td className="px-4 py-2">{formatCurrency(p.newBalance)}</td>
                  <td className="px-4 py-2 text-gray-500">{p.receiptNumber}</td>
                  <td className="px-4 py-2 no-print">
                    <button
                      className="text-primary-600 text-xs font-medium hover:underline inline-flex items-center gap-1"
                      onClick={() => handleReceipt(p._id)}
                    >
                      <FileDown className="w-3 h-3" /> Receipt
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`w-8 h-8 rounded-lg text-sm ${p === page ? 'bg-primary-600 text-white' : 'btn-secondary'}`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
