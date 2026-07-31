import { useState, useEffect } from 'react';
import { reassign_trip, list_drivers } from '../api-client';
import type { DriverResponse } from '../types';
export default function ReassignPage() {
  const [tripId, setTripId] = useState('');
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [form, setForm] = useState({ driver_id: '', reason: '' });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_drivers({ status: 'available' });
        setDrivers(res.items);
        if (res.items.length > 0) setForm(f => ({ ...f, driver_id: res.items[0].id }));
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  const handleSubmit = async () => {
    if (!tripId || !form.driver_id || !form.reason) return;
    setLoading(true);
    try {
      await reassign_trip(tripId, form);
      setToast('Trip reassigned successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) { setToast((e as Error).message); setTimeout(() => setToast(null), 3000); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reassign Trip</h1>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label required">Trip ID</label>
          <input className="form-input" value={tripId} onChange={e => setTripId(e.target.value)} placeholder="Trip UUID" />
        </div>
        <div className="form-group">
          <label className="form-label required">New Driver</label>
          <select className="form-select" value={form.driver_id} onChange={e => setForm({ ...form, driver_id: e.target.value })}>
            {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label required">Reason</label>
          <textarea className="form-textarea" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
        </div>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !tripId || !form.reason}>{loading ? 'Reassigning...' : 'Reassign Trip'}</button>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}