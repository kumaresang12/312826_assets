import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_quality_metrics, list_modules, create_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricListParams, QualityMetricCreate, ModuleResponse } from '../types';
export default function QualityMetricsPage() {
  const [items, setItems] = useState<QualityMetricResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<QualityMetricCreate>({ module_id: '', lighthouse_score: 0, test_coverage: 0, bundle_size_kb: 0, tti_ms: 0 });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: QualityMetricListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [res, mods] = await Promise.all([list_quality_metrics(params), list_modules({ page_size: 100 })]);
      setItems(res.items);
      setTotal(res.total);
      setModules(mods.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setForm({ module_id: modules[0]?.id || '', lighthouse_score: 0, test_coverage: 0, bundle_size_kb: 0, tti_ms: 0 });
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      await create_quality_metric(form);
      setToast('Metric recorded');
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try { await delete_quality_metric(id); setToast('Metric deleted'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'lighthouse_score', header: 'Lighthouse' },
    { key: 'test_coverage', header: 'Coverage', render: v => `${Number(v).toFixed(1)}%` },
    { key: 'bundle_size_kb', header: 'Bundle (KB)' },
    { key: 'tti_ms', header: 'TTI (ms)' },
    { key: 'passes_quality_gate', header: 'Passes', render: v => v ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Metric</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Modules</option>
            {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="checkbox-group">
          <input type="checkbox" id="passing" checked={filters.passing_only || false} onChange={e => setFilters(f => ({ ...f, passing_only: e.target.checked || undefined, page: 1 }))} />
          <label htmlFor="passing">Passing only</label>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>{error}</p></div> : items.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">✅</div><div className="empty-state-title">No metrics recorded</div><button className="btn btn-primary" onClick={openCreate}>Record Metric</button></div>
      ) : (
        <>
          <DataTable data={items} columns={columns} actions={row => (<button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>)} />
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Quality Metric</h2><button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Module <span className="required">*</span></label><select className="form-select" value={form.module_id} onChange={e => setForm(f => ({ ...f, module_id: e.target.value }))}>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Lighthouse Score <span className="required">*</span></label><input type="number" className="form-input" min="0" max="100" value={form.lighthouse_score} onChange={e => setForm(f => ({ ...f, lighthouse_score: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Test Coverage % <span className="required">*</span></label><input type="number" className="form-input" min="0" max="100" step="0.1" value={form.test_coverage} onChange={e => setForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Bundle Size (KB) <span className="required">*</span></label><input type="number" className="form-input" min="0" value={form.bundle_size_kb} onChange={e => setForm(f => ({ ...f, bundle_size_kb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">TTI (ms) <span className="required">*</span></label><input type="number" className="form-input" min="0" value={form.tti_ms} onChange={e => setForm(f => ({ ...f, tti_ms: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Accessibility Violations</label><input type="number" className="form-input" min="0" value={form.accessibility_violations ?? 0} onChange={e => setForm(f => ({ ...f, accessibility_violations: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Security Vulnerabilities</label><input type="number" className="form-input" min="0" value={form.security_vulnerabilities ?? 0} onChange={e => setForm(f => ({ ...f, security_vulnerabilities: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}