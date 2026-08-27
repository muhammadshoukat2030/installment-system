import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { customerApi, planApi } from '../api/services';
import { DURATION_OPTIONS } from '../utils/durationOptions';

const emptyCustomer = {
  name: '',
  fatherName: '',
  cnic: '',
  contactNumber: '',
  alternateContact: '',
  address: '',
  city: '',
  notes: '',
};

const emptyPlan = {
  productName: '',
  productDescription: '',
  purchaseCost: '',
  sellingPrice: '',
  downPayment: '',
  monthlyInstallment: '',
  installmentDurationMonths: '',
  customDuration: '',
  startDate: new Date().toISOString().slice(0, 10),
  firstDueDate: '',
  notes: '',
};

export default function AddCustomer() {
  const [customer, setCustomer] = useState(emptyCustomer);
  const [addPlan, setAddPlan] = useState(true);
  const [plan, setPlan] = useState(emptyPlan);
  const [durationChoice, setDurationChoice] = useState('10');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const purchaseCost = Number(plan.purchaseCost) || 0;
  const sellingPrice = Number(plan.sellingPrice) || 0;
  const profit = sellingPrice - purchaseCost;

  function updateCustomer(field, value) {
    setCustomer((c) => ({ ...c, [field]: value }));
  }
  function updatePlan(field, value) {
    setPlan((p) => ({ ...p, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!customer.name || !customer.contactNumber) {
      toast.error('Name and contact number are required.');
      return;
    }

    setSaving(true);
    try {
      const custRes = await customerApi.create(customer);
      const createdCustomer = custRes.data.data;

      if (addPlan) {
        const duration = durationChoice === 'custom' ? Number(plan.customDuration) : Number(durationChoice);
        if (!plan.productName || !plan.purchaseCost || !plan.sellingPrice || !plan.monthlyInstallment || !duration || !plan.firstDueDate) {
          toast.error('Please complete all required contract fields.');
          setSaving(false);
          return;
        }
        await planApi.create({
          customerId: createdCustomer._id,
          productName: plan.productName,
          productDescription: plan.productDescription,
          purchaseCost: Number(plan.purchaseCost),
          sellingPrice: Number(plan.sellingPrice),
          downPayment: Number(plan.downPayment) || 0,
          monthlyInstallment: Number(plan.monthlyInstallment),
          installmentDurationMonths: duration,
          startDate: plan.startDate,
          firstDueDate: plan.firstDueDate,
          notes: plan.notes,
        });
      }

      toast.success('Customer added successfully.');
      navigate(`/customers/${createdCustomer._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save customer.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-xl font-bold">Add Customer</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-4">
          <h2 className="font-semibold text-sm text-gray-500">CUSTOMER INFORMATION</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Name *</label>
              <input className="input" value={customer.name} onChange={(e) => updateCustomer('name', e.target.value)} required />
            </div>
            <div>
              <label className="label">Contact Number *</label>
              <input className="input" value={customer.contactNumber} onChange={(e) => updateCustomer('contactNumber', e.target.value)} required />
            </div>
            <div>
              <label className="label">Father Name</label>
              <input className="input" value={customer.fatherName} onChange={(e) => updateCustomer('fatherName', e.target.value)} />
            </div>
            <div>
              <label className="label">CNIC</label>
              <input className="input" value={customer.cnic} onChange={(e) => updateCustomer('cnic', e.target.value)} />
            </div>
            <div>
              <label className="label">Alternate Contact</label>
              <input className="input" value={customer.alternateContact} onChange={(e) => updateCustomer('alternateContact', e.target.value)} />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input" value={customer.city} onChange={(e) => updateCustomer('city', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <input className="input" value={customer.address} onChange={(e) => updateCustomer('address', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={customer.notes} onChange={(e) => updateCustomer('notes', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="card space-y-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-500">
            <input type="checkbox" checked={addPlan} onChange={(e) => setAddPlan(e.target.checked)} />
            CREATE INSTALLMENT CONTRACT NOW
          </label>

          {addPlan && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label">Product Name *</label>
                <input className="input" value={plan.productName} onChange={(e) => updatePlan('productName', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Product Description</label>
                <input className="input" value={plan.productDescription} onChange={(e) => updatePlan('productDescription', e.target.value)} />
              </div>
              <div>
                <label className="label">Purchase / Cost Price *</label>
                <input type="number" className="input" value={plan.purchaseCost} onChange={(e) => updatePlan('purchaseCost', e.target.value)} />
              </div>
              <div>
                <label className="label">Selling Price *</label>
                <input type="number" className="input" value={plan.sellingPrice} onChange={(e) => updatePlan('sellingPrice', e.target.value)} />
              </div>
              <div>
                <label className="label">Down Payment</label>
                <input type="number" className="input" value={plan.downPayment} onChange={(e) => updatePlan('downPayment', e.target.value)} />
              </div>
              <div>
                <label className="label">Monthly Installment *</label>
                <input type="number" className="input" value={plan.monthlyInstallment} onChange={(e) => updatePlan('monthlyInstallment', e.target.value)} />
              </div>
              <div>
                <label className="label">Duration *</label>
                <select className="input" value={durationChoice} onChange={(e) => setDurationChoice(e.target.value)}>
                  {DURATION_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m} Month{m > 1 ? 's' : ''}
                    </option>
                  ))}
                  <option value="custom">Custom Duration</option>
                </select>
              </div>
              {durationChoice === 'custom' && (
                <div>
                  <label className="label">Custom Duration (months) *</label>
                  <input type="number" className="input" value={plan.customDuration} onChange={(e) => updatePlan('customDuration', e.target.value)} />
                </div>
              )}
              <div>
                <label className="label">Start Date *</label>
                <input type="date" className="input" value={plan.startDate} onChange={(e) => updatePlan('startDate', e.target.value)} />
              </div>
              <div>
                <label className="label">First Due Date *</label>
                <input type="date" className="input" value={plan.firstDueDate} onChange={(e) => updatePlan('firstDueDate', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Notes</label>
                <textarea className="input" rows={2} value={plan.notes} onChange={(e) => updatePlan('notes', e.target.value)} />
              </div>

              {plan.purchaseCost && plan.sellingPrice && (
                <div className={`sm:col-span-2 rounded-lg p-3 text-sm ${profit >= 0 ? 'bg-green-50 text-green-700 dark:bg-green-900/30' : 'bg-red-50 text-red-700 dark:bg-red-900/30'}`}>
                  {profit > 0 && `Expected Profit: PKR ${profit.toLocaleString()}`}
                  {profit < 0 && `⚠ Expected Loss: PKR ${Math.abs(profit).toLocaleString()}`}
                  {profit === 0 && 'Break-even contract'}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Customer'}
          </button>
        </div>
      </form>
    </div>
  );
}
