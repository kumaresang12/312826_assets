import { useState, useEffect } from 'react';
import { list_quality_metrics, list_modules, create_quality_metric, delete_quality_metric, list_deployments } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricListParams, ModuleResponse, DeploymentResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<QualityMetricListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<QualityMetricCreate>({ module_id: '', test_coverage: 0, bundle_size_kb: 0, lcp_seconds: 0 });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const [metRes, modRes, depRes] = await Promise.all([list_quality_metrics(filters), list_modules({}), list_deployments({})]);
      setMetrics(metRes.items);
      setModules(modRes.items);
      setDeployments(depRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const created = await create_quality_metric(form);
      setMetrics((prev) => [...prev, created]);
      setShowModal(false);
      setForm({ module_id: '', test_coverage: 0, bundle_size_kb: 0, lcp_seconds: 0 });
      showToast('Metric recorded', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (met: QualityMetricResponse) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_quality_metric(met.id);
      setMetrics((prev) => prev.filter((m) => m.id !== met.id));
      showToast('Metric deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${v}%` },
    { key: 'bundle_size_kb', header: 'Bundle', render: (v) => `${v} KB` },
    { key: 'lcp_seconds', header: 'LCP', render: (v) => `${v}s` },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => v !== null ? String(v) : '-' },
    { key: 'passes_threshold', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Pass' : 'Fail'}</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Metric</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module_id ?? ''} onChange={(e) => setFilters((p) => ({ ...p, module_id: e.target.value || undefined }))}>
            <option value="">All Modules</option>
            {modules.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.passes_threshold === undefined ? '' : String(filters.passes_threshold)} onChange={(e) => setFilters((p) => ({ ...p, passes_threshold: e.target.value === '' ? undefined : e.target.value === 'true' }))}>
            <option value="">All</option>
            <option value="true">Pass</option>
            <option value="false">Fail</option>
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={metrics}
          columns={columns}
          loading={loading}
          emptyMessage="No metrics recorded"
          actions={(row) => (<button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>)}
        />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Record Metric<button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={form.module_id} onChange={(e) => setForm((p) => ({ ...p, module_id: e.target.value }))}><option value="">Select module</option>{modules.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}</select></div>
              <div className="form-group"><label className="form-label">Deployment (optional)</label><select className="form-select" value={form.deployment_id ?? ''} onChange={(e) => setForm((p) => ({ ...p, deployment_id: e.target.value || null }))}><option value="">None</option>{deployments.filter((d) => d.module_id === form.module_id).map((d) => (<option key={d.id} value={d.id}>{d.version}</option>))}</select></div>
              <div className="form-group"><label className="form-label required">Test Coverage (%)</label><input className="form-input" type="number" min="0" max="100" value={form.test_coverage} onChange={(e) => setForm((p) => ({ ...p, test_coverage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Bundle Size (KB)</label><input className="form-input" type="number" min="1" value={form.bundle_size_kb} onChange={(e) => setForm((p) => ({ ...p, bundle_size_kb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">LCP (seconds)</label><input className="form-input" type="number" min="0" step="0.1" value={form.lcp_seconds} onChange={(e) => setForm((p) => ({ ...p, lcp_seconds: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">FID (ms)</label><input className="form-input" type="number" min="0" value={form.fid_ms ?? ''} onChange={(e) => setForm((p) => ({ ...p, fid_ms: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">CLS Score</label><input className="form-input" type="number" min="0" step="0.01" value={form.cls_score ?? ''} onChange={(e) => setForm((p) => ({ ...p, cls_score: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Lighthouse Score</label><input className="form-input" type="number" min="0" max="100" value={form.lighthouse_score ?? ''} onChange={(e) => setForm((p) => ({ ...p, lighthouse_score: e.target.value ? Number(e.target.value) : null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.module_id}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}