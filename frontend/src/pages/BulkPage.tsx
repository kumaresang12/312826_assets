import { useState } from 'react';
import { bulk_update_requests } from '../api-client';
import { REQUEST_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

export default function BulkPage() {
  const [ids, setIds] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const request_ids = ids.split(',').map(s => s.trim()).filter(Boolean);
    if (request_ids.length === 0) { setToast('Enter at least one ID'); return; }
    setLoading(true);
    try {
      const res = await bulk_update_requests({ request_ids, status: status as 'open' | undefined, priority: priority as 'high' | undefined });
      setToast(res.message);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <h1 className="page-title">Bulk Update</h1>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Request IDs (comma separated)</label>
            <input className="form-input" value={ids} onChange={e => setIds(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">No change</option>
              {REQUEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select className="form-select" value={priority} onChange={e => setPriority(e.target.value)}>
              <option value="">No change</option>
              {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Updating...' : 'Update'}</button>
        </form>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}