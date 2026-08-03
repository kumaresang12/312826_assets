import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_quality_metrics, list_components, create_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricListParams, ComponentResponse, MetricType } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<QualityMetricCreate>({
    component_id: '',
    metric_type: 'lighthouse',
    score: 0
  });
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const res = await list_components({ page_size: 100 });
        setComponents(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const loadData = async (params: QualityMetricListParams) => {
    setLoading(true);
    try {
      const res = await list_quality_metrics(params);
      setMetrics(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openCreateModal = () => {
    setForm({ component_id: components[0]?.id || '', metric_type: 'lighthouse', score: 0 });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      const created = await create_quality_metric(form);
      setMetrics(prev => [...prev, created]);
      setModalOpen(false);
      setToast('Quality metric created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this quality metric?')) return;
    try {
      await delete_quality_metric(id);
      setMetrics(prev => prev.filter(m => m.id !== id));
      setToast('Quality metric deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getScoreClass = (score: number): string => {
    if (score >= 80) return 'score-high';
    if (score >= 60) return 'score-medium';
    return 'score-low';
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'metric_type', header: 'Type', render: v => String(v).replace('_', ' ') },
    { key: 'score', header: 'Score', render: v => <span className={`score-badge ${getScoreClass(Number(v))}`}>{Number(v).toFixed(1)}</span> },
    { key: 'target_score', header: 'Target', render: v => v !== null ? String(v) : '-' },
    { key: 'meets_target', header: 'Meets Target', render: v => v === true ? <span className="check-icon">✓</span> : v === false ? <span className="x-icon">✗</span> : <span className="dash-icon">-</span> },
    { key: 'bundle_size_kb', header: 'Bundle (KB)', render: v => v !== null ? String(v) : '-' },
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Metric</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.component_id || ''}
          onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined }))}
        >
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.metric_type || ''}
          onChange={e => setFilters(f => ({ ...f, metric_type: (e.target.value as MetricType) || undefined }))}
        >
          <option value="">All Types</option>
          {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading quality metrics...</div>
      ) : (
        <DataTable
          data={metrics}
          columns={columns}
          emptyMessage="No quality metrics found. Add your first metric."
          actions={(row) => (
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          )}
        />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Quality Metric</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })}>
                  <option value="">Select component</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Metric Type</label>
                <select className="form-select" value={form.metric_type} onChange={e => setForm({ ...form, metric_type: e.target.value as MetricType })}>
                  {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Score</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={form.score} onChange={e => setForm({ ...form, score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Score</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={form.target_score || ''} onChange={e => setForm({ ...form, target_score: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bundle Size (KB)</label>
                <input type="number" className="form-input" min="0" value={form.bundle_size_kb || ''} onChange={e => setForm({ ...form, bundle_size_kb: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Time to Interactive (ms)</label>
                <input type="number" className="form-input" min="0" value={form.time_to_interactive_ms || ''} onChange={e => setForm({ ...form, time_to_interactive_ms: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Accessibility Violations</label>
                <input type="number" className="form-input" min="0" value={form.accessibility_violations || ''} onChange={e => setForm({ ...form, accessibility_violations: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.component_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}