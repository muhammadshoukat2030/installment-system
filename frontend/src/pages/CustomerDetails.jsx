import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Printer, Edit, Archive, FileDown } from 'lucide-react';
import { customerApi, planApi, exportApi } from '../api/services';
import { formatCurrency, formatDate } from '../utils/format';
import StatusBadge from '../components/common/StatusBadge';
import InstallmentTable from '../components/installments/InstallmentTable';
import RecordPaymentModal from '../components/payments/RecordPaymentModal';
import { DURATION_OPTIONS } from '../utils/durationOptions';

const TABS = ['Overview', 'Installments', 'Payments', 'Missed', 'Profit/Loss'];

export default function CustomerDetails() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [plans, setPlans] = useState([]);
  const [activePlanId, setActivePlanId] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [tab, setTab] = useState('Overview');
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [durationEdit, setDurationEdit] = useState(false);
  const [monthlyEdit, setMonthlyEdit] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await customerApi.get(id);
    setCustomer(res.data.data.customer);
    setPlans(res.data.data.plans);
    if (res.data.data.plans.length > 0) {
      const pid = activePlanId || res.data.data.plans[0]._id;
      setActivePlanId(pid);
    }
  }, [id, activePlanId]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!activePlanId) return;
    planApi.get(activePlanId).then((res) => setSchedule(res.data.data.schedule));
  }, [activePlanId]);

  async function refreshPlan() {
    if (!activePlanId) return;
    const res = await planApi.get(activePlanId);
    setSchedule(res.data.data.schedule);
    setPlans((prev) => prev.map((p) => (p._id === activePlanId ? res.data.data.plan : p)));
  }

  async function handleArchive() {
    if (!confirm('Archive this customer?')) return;
    try {
      await customerApi.archive(id);
      toast.success('Customer archived.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to archive.');
    }
  }

  if (loading) return <div className="p-8 text-center text-gray-400">Loading...</div>;
  if (!customer) return <div className="p-8 text-center text-gray-400">Customer not found.</div>;

  const activePlan = plans.find((p) => p._id === activePlanId);
  const paidCount = schedule.filter((s) => s.status === 'PAID').length;
  const partialCount = schedule.filter((s) => s.status === 'PARTIAL').length;
  const missedCount = schedule.filter((s) => s.status === 'MISSED').length;
  const pendingCount = schedule.filter((s) => s.status === 'PENDING').length;
  const overdueCount = schedule.filter((s) => s.status === 'OVERDUE').length;
  const missedAmount = schedule.filter((s) => s.status === 'MISSED').reduce((sum, s) => sum + (s.amountDue - s.paidAmount), 0);
  const overdueAmount = schedule.filter((s) => s.status === 'OVERDUE').reduce((sum, s) => sum + (s.amountDue - s.paidAmount), 0);
  const nextDue = schedule.find((s) => ['PENDING', 'OVERDUE'].includes(s.status));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold">{customer.name}</h1>
          <p className="text-sm text-gray-500">
            {customer.customerId} · {customer.contactNumber} {customer.address && `· ${customer.address}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/customers/${id}/edit`} className="btn-secondary">
            <Edit className="w-4 h-4" /> Edit
          </Link>
          <button className="btn-secondary" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> Print
          </button>
          {activePlanId && (
            <button className="btn-secondary" onClick={() => exportApi.installmentSheetPdf(activePlanId).catch(() => toast.error('Failed to export installment sheet.'))}>
              <FileDown className="w-4 h-4" /> Installment Sheet PDF
            </button>
          )}
          <button className="btn-secondary" onClick={() => exportApi.customerLedgerPdf(id).catch(() => toast.error('Failed to export ledger.'))}>
            <FileDown className="w-4 h-4" /> Ledger PDF
          </button>
          <button className="btn-danger" onClick={handleArchive}>
            <Archive className="w-4 h-4" /> Archive
          </button>
        </div>
      </div>

      {plans.length > 1 && (
        <div className="flex gap-2 flex-wrap no-print">
          {plans.map((p) => (
            <button
              key={p._id}
              onClick={() => setActivePlanId(p._id)}
              className={`px-3 py-1.5 rounded-lg text-sm ${p._id === activePlanId ? 'bg-primary-600 text-white' : 'btn-secondary'}`}
            >
              {p.contractId} — {p.productName}
            </button>
          ))}
        </div>
      )}

      {!activePlan && (
        <div className="card text-center py-8">
          <p className="text-gray-500 mb-3">This customer has no installment contract yet.</p>
          <Link to={`/customers/${id}/new-plan`} className="btn-primary inline-flex">
            Create Installment Contract
          </Link>
        </div>
      )}

      {activePlan && (
        <>
          <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <InfoCard label="Purchase Cost" value={formatCurrency(activePlan.purchaseCost)} />
            <InfoCard label="Selling Price" value={formatCurrency(activePlan.sellingPrice)} />
            <InfoCard label="Down Payment" value={formatCurrency(activePlan.downPayment)} />
            <InfoCard label="Total Paid" value={formatCurrency(activePlan.totalPaid)} tone="good" />
            <InfoCard label="Remaining" value={formatCurrency(activePlan.remainingAmount)} tone="warn" />
            <InfoCard label="Monthly Installment" value={formatCurrency(activePlan.monthlyInstallment)} />
            <InfoCard label="Duration" value={`${activePlan.installmentDurationMonths} months`} />
            <InfoCard label="Status" value={<StatusBadge status={activePlan.status} />} />
            <InfoCard
              label={activePlan.expectedLoss > 0 ? 'Expected Loss' : 'Expected Profit'}
              value={formatCurrency(activePlan.expectedLoss > 0 ? activePlan.expectedLoss : activePlan.expectedProfit)}
              tone={activePlan.expectedLoss > 0 ? 'bad' : 'good'}
            />
            <InfoCard label="Profit Margin" value={`${activePlan.profitMargin?.toFixed(2)}%`} />
            <InfoCard label="Missed Amount" value={formatCurrency(missedAmount)} tone="bad" />
            <InfoCard label="Overdue Amount" value={formatCurrency(overdueAmount)} tone="bad" />
          </section>

          <div className="flex items-center justify-between flex-wrap gap-2 no-print">
            <div className="flex gap-1">
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-3 py-1.5 text-sm rounded-lg ${tab === t ? 'bg-primary-600 text-white' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button className="btn-secondary !text-xs" onClick={() => setDurationEdit(true)}>
                Change Duration
              </button>
              <button className="btn-secondary !text-xs" onClick={() => setMonthlyEdit(true)}>
                Change Monthly Amount
              </button>
            </div>
          </div>

          {tab === 'Overview' && (
            <div className="card">
              <h2 className="font-semibold text-sm text-gray-500 mb-3">CONTRACT INFORMATION</h2>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <p><span className="text-gray-500">Product:</span> {activePlan.productName}</p>
                <p><span className="text-gray-500">Description:</span> {activePlan.productDescription || '-'}</p>
                <p><span className="text-gray-500">Start Date:</span> {formatDate(activePlan.startDate)}</p>
                <p><span className="text-gray-500">First Due Date:</span> {formatDate(activePlan.firstDueDate)}</p>
                <p><span className="text-gray-500">Next Due:</span> {nextDue ? `#${nextDue.installmentNumber} — ${formatDate(nextDue.dueDate)}` : 'All settled'}</p>
                <p><span className="text-gray-500">Notes:</span> {activePlan.notes || '-'}</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 text-center">
                <MiniStat label="Paid" value={paidCount} tone="good" />
                <MiniStat label="Partial" value={partialCount} tone="warn" />
                <MiniStat label="Pending" value={pendingCount} />
                <MiniStat label="Missed" value={missedCount} tone="bad" />
                <MiniStat label="Overdue" value={overdueCount} tone="bad" />
              </div>
            </div>
          )}

          {tab === 'Installments' && (
            <div className="card">
              <InstallmentTable schedule={schedule} onRecordPayment={setPaymentTarget} />
            </div>
          )}

          {tab === 'Payments' && (
            <div className="card">
              <InstallmentTable
                schedule={schedule.filter((s) => s.paidAmount > 0)}
                onRecordPayment={setPaymentTarget}
              />
              {schedule.filter((s) => s.paidAmount > 0).length === 0 && (
                <p className="text-sm text-gray-400 py-4 text-center">No payments recorded yet.</p>
              )}
            </div>
          )}

          {tab === 'Missed' && (
            <div className="card">
              <InstallmentTable
                schedule={schedule.filter((s) => s.status === 'MISSED')}
                onRecordPayment={setPaymentTarget}
              />
              {schedule.filter((s) => s.status === 'MISSED').length === 0 && (
                <p className="text-sm text-gray-400 py-4 text-center">No missed installments.</p>
              )}
            </div>
          )}

          {tab === 'Profit/Loss' && (
            <div className="card grid sm:grid-cols-2 gap-4">
              <InfoCard label="Purchase Cost" value={formatCurrency(activePlan.purchaseCost)} />
              <InfoCard label="Selling Price" value={formatCurrency(activePlan.sellingPrice)} />
              <InfoCard label="Expected Profit" value={formatCurrency(activePlan.expectedProfit)} tone="good" />
              <InfoCard label="Expected Loss" value={formatCurrency(activePlan.expectedLoss)} tone="bad" />
              <InfoCard label="Total Collected" value={formatCurrency(activePlan.totalPaid)} tone="good" />
              <InfoCard label="Outstanding" value={formatCurrency(activePlan.remainingAmount)} tone="warn" />
              <InfoCard label="Profit Margin" value={`${activePlan.profitMargin?.toFixed(2)}%`} />
            </div>
          )}
        </>
      )}

      {paymentTarget && (
        <RecordPaymentModal
          installment={paymentTarget}
          onClose={() => setPaymentTarget(null)}
          onSuccess={() => {
            setPaymentTarget(null);
            refreshPlan();
          }}
        />
      )}

      {durationEdit && activePlan && (
        <DurationEditModal plan={activePlan} onClose={() => setDurationEdit(false)} onSuccess={() => { setDurationEdit(false); refreshPlan(); }} />
      )}
      {monthlyEdit && activePlan && (
        <MonthlyEditModal plan={activePlan} onClose={() => setMonthlyEdit(false)} onSuccess={() => { setMonthlyEdit(false); refreshPlan(); }} />
      )}
    </div>
  );
}

function InfoCard({ label, value, tone = 'default' }) {
  const tones = {
    default: 'text-gray-900 dark:text-gray-100',
    good: 'text-green-600 dark:text-green-400',
    bad: 'text-red-600 dark:text-red-400',
    warn: 'text-orange-600 dark:text-orange-400',
  };
  return (
    <div className="card">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`font-semibold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

function MiniStat({ label, value, tone = 'default' }) {
  const tones = {
    default: 'text-gray-900 dark:text-gray-100',
    good: 'text-green-600 dark:text-green-400',
    bad: 'text-red-600 dark:text-red-400',
    warn: 'text-orange-600 dark:text-orange-400',
  };
  return (
    <div>
      <p className={`text-lg font-bold ${tones[tone]}`}>{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  );
}

function DurationEditModal({ plan, onClose, onSuccess }) {
  const [durationChoice, setDurationChoice] = useState(String(plan.installmentDurationMonths));
  const [custom, setCustom] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit() {
    const newDuration = durationChoice === 'custom' ? Number(custom) : Number(durationChoice);
    if (!newDuration) return;
    if (!confirmStep) {
      setConfirmStep(true);
      return;
    }
    setSaving(true);
    try {
      await planApi.changeDuration(plan._id, newDuration, true);
      toast.success('Duration updated.');
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update duration.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <h3 className="font-semibold mb-4">Change Installment Duration</h3>
        {!confirmStep ? (
          <>
            <label className="label">New Duration</label>
            <select className="input mb-3" value={durationChoice} onChange={(e) => setDurationChoice(e.target.value)}>
              {DURATION_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} Months
                </option>
              ))}
              <option value="custom">Custom</option>
            </select>
            {durationChoice === 'custom' && (
              <input type="number" className="input mb-3" placeholder="Enter months" value={custom} onChange={(e) => setCustom(e.target.value)} />
            )}
          </>
        ) : (
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
            You are changing the installment duration. Existing payment history will remain unchanged. Future unpaid installments will be recalculated.
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : confirmStep ? 'Confirm' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}

function MonthlyEditModal({ plan, onClose, onSuccess }) {
  const [amount, setAmount] = useState(String(plan.monthlyInstallment));
  const [confirmStep, setConfirmStep] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit() {
    const newAmount = Number(amount);
    if (!newAmount || newAmount <= 0) return;
    if (!confirmStep) {
      setConfirmStep(true);
      return;
    }
    setSaving(true);
    try {
      await planApi.changeMonthly(plan._id, newAmount, true);
      toast.success('Monthly installment updated.');
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <h3 className="font-semibold mb-4">Change Monthly Installment</h3>
        {!confirmStep ? (
          <>
            <label className="label">New Monthly Installment</label>
            <input type="number" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </>
        ) : (
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">This will change future installment amounts. Existing payment history remains unchanged.</p>
        )}
        <div className="flex justify-end gap-3 mt-4">
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : confirmStep ? 'Confirm' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
