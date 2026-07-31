import { useState, useEffect } from 'react';
import { list_serial_numbers, quarantine_serial_number, release_serial_number } from '../api-client';
import type { SerialNumber, SerialNumberListParams, QuarantineRequest, ReleaseRequest } from '../types';
import { SERIAL_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function SerialNumbersPage() {
  const [items, setItems] = useState<SerialNumber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<SerialNumberListParams>({});
  const [showQuarantine, setShowQuarantine] = useState<SerialNumber | null>(null);
  const [showRelease, setShowRelease] = useState<SerialNumber | null>(null);
  const [quarForm, setQuarForm] = useState<QuarantineRequest>({ reason: '', quarantined_by: '' });
  const [relForm, setRelForm] = useState<ReleaseRequest>({ released_by: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try { const res = await list_serial_numbers(filters); setItems(res.items); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const statusPill = (s: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', testing: 'pill-blue', passed: 'pill-green', failed: 'pill-red', on_hold: 'pill-orange', packed: 'pill-green', shipped: 'pill-green' };
    return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
  };
  const columns: Column<SerialNumber>[] = [
    { key: 'serial_number', header: 'Serial Number' },
    { key: 'product_code', header: 'Product Code' },
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'is_quarantined', header: 'Hold', render: (v) => v ? <span className="badge badge-hold">ON HOLD</span> : '-' },
    { key: 'container_barcode', header: 'Container', render: (v) => v || '-' },
  ];
  const handleQuarantine = async () => {
    if (!showQuarantine) return;
    setSubmitting(true);
    try {
      await quarantine_serial_number(showQuarantine.id, quarForm);
      setShowQuarantine(null);
      setQuarForm({ reason: '', quarantined_by: '' });
      setToast('Serial quarantined');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleRelease = async () => {
    if (!showRelease) return;
    setSubmitting(true);
    try {
      await release_serial_number(showRelease.id, relForm);
      setShowRelease(null);
      setRelForm({ released_by: '', password: '' });
      setToast('Serial released');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Serial Numbers</h1><p className="page-subtitle">Track and manage serial numbers</p></div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {SERIAL_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Quarantined Only</label>
          <input type="checkbox" checked={filters.is_quarantined === true} onChange={(e) => setFilters({ ...filters, is_quarantined: e.target.checked ? true : undefined })} style={{ width: 24, height: 24 }} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })} placeholder="Search serial..." />
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead><tr>{columns.map((col) => <th key={String(col.key)}>{col.header}</th>)}<th>Actions</th></tr></thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={columns.length + 1} className="empty-state">No serial numbers found.</td></tr>
                ) : (
                  items.map((row) => (
                    <tr key={row.id}>
                      {columns.map((col) => (<td key={String(col.key)}>{col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}</td>))}
                      <td>
                        {!row.is_quarantined ? (
                          <button className="btn btn-sm btn-warning" onClick={() => { setShowQuarantine(row); setQuarForm({ reason: '', quarantined_by: '' }); }}>Quarantine</button>
                        ) : (
                          <button className="btn btn-sm btn-success" onClick={() => { setShowRelease(row); setRelForm({ released_by: '', password: '' }); }}>Release</button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {showQuarantine && (
        <div className="modal-overlay" onClick={() => setShowQuarantine(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Quarantine - {showQuarantine.serial_number}</span><button className="modal-close" onClick={() => setShowQuarantine(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Reason <span className="form-required">*</span></label><input className="form-input" value={quarForm.reason} onChange={(e) => setQuarForm({ ...quarForm, reason: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Quarantined By <span className="form-required">*</span></label><input className="form-input" value={quarForm.quarantined_by} onChange={(e) => setQuarForm({ ...quarForm, quarantined_by: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowQuarantine(null)}>Cancel</button><button className="btn btn-warning" disabled={submitting} onClick={handleQuarantine}>{submitting ? 'Saving...' : 'Quarantine'}</button></div>
          </div>
        </div>
      )}
      {showRelease && (
        <div className="modal-overlay" onClick={() => setShowRelease(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Release - {showRelease.serial_number}</span><button className="modal-close" onClick={() => setShowRelease(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Released By <span className="form-required">*</span></label><input className="form-input" value={relForm.released_by} onChange={(e) => setRelForm({ ...relForm, released_by: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Password <span className="form-required">*</span></label><input type="password" className="form-input" value={relForm.password} onChange={(e) => setRelForm({ ...relForm, password: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={relForm.notes || ''} onChange={(e) => setRelForm({ ...relForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRelease(null)}>Cancel</button><button className="btn btn-success" disabled={submitting} onClick={handleRelease}>{submitting ? 'Releasing...' : 'Release'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}