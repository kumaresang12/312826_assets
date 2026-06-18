import { useState, useEffect } from 'react';
import { list_quality_metrics, create_quality_metric, delete_quality_metric, list_projects, list_modules } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricListParams, ProjectResponse, ModuleResponse } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';

export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<QualityMetricCreate>({ project_id: '', metric_type: 'test_coverage', value: 0 });
  const [saving, setSaving] = useState(false);

  const loadMetrics = async (params: QualityMetricListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_quality_metrics(params);
      setMetrics(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadProjects = async () => {
    try {
      const data = await list_projects({ page_size: 100 });
      setProjects(data.items);
    } catch (e) { console.error(e); }
  };

  const loadModulesForProject = async (projectId: string) => {
    if (!projectId) { setModules([]); return; }
    try {
      const data = await list_modules({ project_id: projectId, page_size: 100 });
      setModules(data.items);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadMetrics(filters); }, [filters]);
  useEffect(() => { loadProjects(); }, []);
  useEffect(() => { if (filters.project_id) loadModulesForProject(filters.project_id); }, [filters.project_id]);
  useEffect(() => { if (formData.project_id) loadModulesForProject(formData.project_id); }, [formData.project_id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_quality_metric(formData);
      setShowModal(false);
      setFormData({ project_id: '', metric_type: 'test_coverage', value: 0 });
      setToast('Metric recorded');
      loadMetrics(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try { await delete_quality_metric(id); setToast('Metric deleted'); loadMetrics(filters); }
    catch (e) { setToast((e as Error).message); }
  };

  const formatMetricType = (t: string) => t.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Metric</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.project_id || ''} onChange={e => setFilters(f => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.metric_type || ''} onChange={e => setFilters(f => ({ ...f, metric_type: e.target.value as QualityMetricListParams['metric_type'] || undefined, page: 1 }))}>
          <option value="">All Metric Types</option>
          {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{formatMetricType(m)}</option>)}
        </select>
        <input type="date" className="filter-input" placeholder="From date" value={filters.from_date || ''} onChange={e => setFilters(f => ({ ...f, from_date: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" placeholder="To date" value={filters.to_date || ''} onChange={e => setFilters(f => ({ ...f, to_date: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : metrics.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">📈</div><div className="empty-state-text">No metrics found</div><button className="btn btn-primary" onClick={() => setShowModal(true)}>Record Metric</button></div>
        ) : (
          <>
            <table className="data-table">
              <thead><tr><th>Project</th><th>Module</th><th>Metric Type</th><th>Value</th><th>Target</th><th>Status</th><th>Recorded At</th><th>Actions</th></tr></thead>
              <tbody>
                {metrics.map(m => (
                  <tr key={m.id}>
                    <td>{m.project_name}</td>
                    <td>{m.module_name || '-'}</td>
                    <td>{formatMetricType(m.metric_type)}</td>
                    <td style={{ fontWeight: 500 }}>{m.value}</td>
                    <td>{m.target_value !== null ? m.target_value : '-'}</td>
                    <td><span className={`pill ${m.is_passing ? 'pill-green' : 'pill-red'}`}>{m.is_passing ? 'Passing' : 'Failing'}</span></td>
                    <td>{new Date(m.recorded_at).toLocaleDateString()}</td>
                    <td className="actions-cell">
                      <button className="btn btn-icon btn-sm" onClick={() => handleDelete(m.id)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {Math.ceil(total / 20)}</span>
              <button className="pagination-btn" disabled={page >= Math.ceil(total / 20)} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Quality Metric</h2><button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Project <span className="required">*</span></label><select className="form-select" value={formData.project_id} onChange={e => setFormData(f => ({ ...f, project_id: e.target.value, module_id: null }))}><option value="">Select project</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Module</label><select className="form-select" value={formData.module_id || ''} onChange={e => setFormData(f => ({ ...f, module_id: e.target.value || null }))} disabled={!formData.project_id}><option value="">All / Project-level</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Metric Type <span className="required">*</span></label><select className="form-select" value={formData.metric_type} onChange={e => setFormData(f => ({ ...f, metric_type: e.target.value as QualityMetricCreate['metric_type'] }))}>{METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{formatMetricType(m)}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Value <span className="required">*</span></label><input type="number" className="form-input" step="0.01" value={formData.value} onChange={e => setFormData(f => ({ ...f, value: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">Target Value</label><input type="number" className="form-input" step="0.01" value={formData.target_value || ''} onChange={e => setFormData(f => ({ ...f, target_value: e.target.value ? Number(e.target.value) : null }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={formData.notes || ''} onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving || !formData.project_id}>{saving ? 'Recording...' : 'Record'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}