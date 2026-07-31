import { useState, useEffect } from 'react';
import { list_defects, create_defect, disposition_defect, list_defect_codes } from '../api-client';
import type { Defect, DefectListParams, DefectCreate, DefectDispositionRequest, DefectCode, Severity } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const [items, setItems] = useState<Defect[]>([]);
  const [codes, setCodes] = useState<DefectCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [showDisposition, setShowDisposition] = useState<Defect | null>(null);
  const [showDetail, setShowDetail] = useState<Defect | null>(null);
  const [form, setForm] = useState<DefectCreate>({ work_order_id: '', serial_number: '', defect_code: '', severity: 'minor', reported_by: '' });
  const [dispForm, setDispForm] = useState<DefectDispositionRequest>({ disposition: 'rework', approved_by: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [defRes, codeRes] = await Promise.all([list_defects(filters), list_defect_codes({ is_active: true })]);
      setItems(defRes.items);
      setCodes(codeRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const severityPill = (s: string) => {
    const cls = s === 'critical' ? 'pill-red' : s === 'major' ? 'pill-orange' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{s}</span>;
  };
  const statusPill = (s: string) => {
    const cls = s === 'open' ? 'pill-red' : s === 'contained' ? 'pill-orange' : 'pill-green';
    return <span className={`pill ${cls}`}>{s}</span>;
  };
  const dispPill = (d: string | null) => {
    if (!d) return '-';
    const cls = d === 'pending' ? 'pill-gray' : d === 'rework' ? 'pill-blue' : d === 'scrap' ? 'pill-red' : 'pill-green';
    return <span className={`pill ${cls}`}>{d.replace('_', ' ')}</span>;
  };
  const columns: Column<Defect>[] = [
    { key: 'defect_number', header: 'Defect #' },
    { key: 'serial_number', header: 'Serial' },
    { key: 'defect_code', header: 'Code' },
    { key: 'severity', header: 'Severity', render: (v) => severityPill(String(v)) },
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'disposition', header: 'Disposition', render: (v) => dispPill(v as string | null) },
    { key: 'reported_by', header: 'Reported By' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_defect(form);
      setShowCreate(false);
      setForm({ work_order_id: '', serial_number: '', defect_code: '', severity: 'minor', reported_by: '' });
      setToast('Defect logged');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDisposition = async () => {
    if (!showDisposition) return;
    setSubmitting(true);
    try {
      await disposition_defect(showDisposition.id, dispForm);
      setShowDisposition(null);
      setDispForm({ disposition: 'rework', approved_by: '', password: '' });
      setToast('Disposition set');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  return (
    <div>
      <div className="page-header flex-between">
        <div><h1 className="page-title">Defects</h1><p className="page-subtitle">Defect log and management</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Log Defect</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: e.target.value || undefined })}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Defect Code</label>
          <select value={filters.defect_code || ''} onChange={(e) => setFilters({ ...filters, defect_code: e.target.value || undefined })}>
            <option value="">All</option>
            {codes.map((c) => <option key={c.id} value={c.code}>{c.code}</option>)}
          </select>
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
                  <tr><td colSpan={columns.length + 1} className="empty-state">No defects found.</td></tr>
                ) : (
                  items.map((row) => (
                    <tr key={row.id} className="clickable" onClick={() => setShowDetail(row)}>
                      {columns.map((col) => (<td key={String(col.key)}>{col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}</td>))}
                      <td onClick={(e) => e.stopPropagation()}>
                        {(row.status === 'open' || row.status === 'contained') && (
                          <button className="btn btn-sm btn-secondary" onClick={() => { setShowDisposition(row); setDispForm({ disposition: 'rework', approved_by: '', password: '' }); }}>Disposition</button>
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
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Log Defect</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Work Order ID <span className="form-required">*</span></label><input className="form-input" value={form.work_order_id} onChange={(e) => setForm({ ...form, work_order_id: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Serial Number <span className="form-required">*</span></label><input className="form-input" value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Defect Code <span className="form-required">*</span></label><select className="form-input" value={form.defect_code} onChange={(e) => setForm({ ...form, defect_code: e.target.value })}><option value="">Select...</option>{codes.map((c) => <option key={c.id} value={c.code}>{c.code} - {c.description}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Severity <span className="form-required">*</span></label><select className="form-input" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>{SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.defect_description || ''} onChange={(e) => setForm({ ...form, defect_description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Reported By <span className="form-required">*</span></label><input className="form-input" value={form.reported_by} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Logging...' : 'Log Defect'}</button></div>
          </div>
        </div>
      )}
      {showDisposition && (
        <div className="modal-overlay" onClick={() => setShowDisposition(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Set Disposition - {showDisposition.defect_number}</span><button className="modal-close" onClick={() => setShowDisposition(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Disposition <span className="form-required">*</span></label><select className="form-input" value={dispForm.disposition} onChange={(e) => setDispForm({ ...dispForm, disposition: e.target.value as DefectDispositionRequest['disposition'] })}><option value="rework">Rework</option><option value="scrap">Scrap</option><option value="use_as_is">Use As-Is</option></select></div>
              <div className="form-group"><label className="form-label">Approved By <span className="form-required">*</span></label><input className="form-input" value={dispForm.approved_by} onChange={(e) => setDispForm({ ...dispForm, approved_by: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Password <span className="form-required">*</span></label><input type="password" className="form-input" value={dispForm.password} onChange={(e) => setDispForm({ ...dispForm, password: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={dispForm.notes || ''} onChange={(e) => setDispForm({ ...dispForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDisposition(null)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleDisposition}>{submitting ? 'Saving...' : 'Set Disposition'}</button></div>
          </div>
        </div>
      )}
      {showDetail && (
        <div className="modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Defect Details - {showDetail.defect_number}</span><button className="modal-close" onClick={() => setShowDetail(null)}>×</button></div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Serial Number</span><span className="detail-value">{showDetail.serial_number}</span></div>
              <div className="detail-row"><span className="detail-label">Defect Code</span><span className="detail-value">{showDetail.defect_code}</span></div>
              <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{showDetail.defect_description || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Severity</span><span className="detail-value">{severityPill(showDetail.severity)}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{statusPill(showDetail.status)}</span></div>
              <div className="detail-row"><span className="detail-label">Disposition</span><span className="detail-value">{dispPill(showDetail.disposition)}</span></div>
              <div className="detail-row"><span className="detail-label">Reported By</span><span className="detail-value">{showDetail.reported_by}</span></div>
              {showDetail.approved_by && <div className="detail-row"><span className="detail-label">Approved By</span><span className="detail-value">{showDetail.approved_by}</span></div>}
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(showDetail.created_at).toLocaleString()}</span></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDetail(null)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}