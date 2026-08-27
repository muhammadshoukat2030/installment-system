import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { settingsApi } from '../api/services';

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    settingsApi.get().then((res) => setSettings(res.data.data));
  }, []);

  function update(field, value) {
    setSettings((s) => ({ ...s, [field]: value }));
  }

  async function handleSubmit(
    e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await settingsApi.update(settings);
      setSettings(res.data.data);
      toast.success('Settings saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <div className="p-8 text-center text-gray-400">Loading...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-xl font-bold">Business Settings</h1>
      <form onSubmit={handleSubmit} className="card space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label">Business Name</label>
            <input className="input" value={settings.businessName} onChange={(e) => update('businessName', e.target.value)} />
          </div>
          <div>
            <label className="label">Owner Name</label>
            <input className="input" value={settings.ownerName} onChange={(e) => update('ownerName', e.target.value)} />
          </div>
          <div>
            <label className="label">Currency</label>
            <input className="input" value={settings.currency} onChange={(e) => update('currency', e.target.value)} />
          </div>
          <div>
            <label className="label">Phone 1</label>
            <input className="input" value={settings.phone1} onChange={(e) => update('phone1', e.target.value)} />
          </div>
          <div>
            <label className="label">Phone 2</label>
            <input className="input" value={settings.phone2} onChange={(e) => update('phone2', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Address</label>
            <input className="input" value={settings.address} onChange={(e) => update('address', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Receipt Footer</label>
            <textarea className="input" rows={2} value={settings.receiptFooter} onChange={(e) => update('receiptFooter', e.target.value)} />
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.showProfitOnReceipt}
              onChange={(e) => update('showProfitOnReceipt', e.target.checked)}
            />
            <label className="text-sm">Show profit/cost information on customer receipts (private data — off by default)</label>
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
