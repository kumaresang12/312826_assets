import { useState, useEffect } from 'react';
import { list_quality_metrics, create_quality_metric, update_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricUpdate, QualityMetricListParams, MetricType } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const METRIC_LABELS: Record<MetricType, string> = {
  test_coverage: 'Test Coverage',
  lighthouse_score: 'Lighthouse Score',
  bundle_size: 'Bundle Size',
  tti: 'Time to Interactive',
  error_rate: 'Error Rate',
};
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<QualityMetricListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [editMetric, setEditMetric] = useState<QualityMetricResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<QualityMetricCreate>({
    metric_type: 'test_coverage',
    current_value: 0,
    target_value: 0,
  });
  const [editForm, setEditForm] = useState<QualityMetricUpdate>({});
  const loadMetrics = async (params: QualityMetricListParams) => {
    setLoading(true);
    try {
      const res = await list_quality_metrics(params);
      setMetrics(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadMetrics(filters);
  }, [filters]);
  const handleCreate = async () => {
    try {
      await create_quality_metric(createForm);
      setShowCreate(false);
      setCreateForm({ metric_type: 'test_coverage', current_value: 0, target_value: 0 });
      setToast('Metric recorded successfully');
      loadMetrics(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editMetric) return;
    try {
      await update_quality_metric(editMetric.id, editForm);
      setEditMetric(null);
      setEditForm({});
      setToast('Metric updated successfully');
      loadMetrics(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this metric?')) return;
    try {
      await delete_quality_metric(id);
      setToast('Metric deleted successfully');
      loadMetrics(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (metric: QualityMetricResponse) => {
    setEditMetric(metric);
    setEditForm({
      current_value: metric.current_value,
      target_value: metric.target_value,
      unit: metric.unit || '',
      notes: metric.notes || '',
    });
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'metric_type', header: 'Metric', render: v => METRIC_LABELS[v as MetricType] || v },
    { key: 'current_value', header: 'Current' },
    { key: 'target_value', header: 'Target' },
    { key: 'unit', header: 'Unit', render: v => v || '-' },
    {
      key: 'is_passing',
      header: 'Status',
      render: v => v ? <span className="check-icon">✓ Passing</span> : <span className="x-icon">✗ Failing</span>,
    },
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => loadMetrics(filters)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Record Metric</button>
        </div>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Metric Type</label>
            <select className="filter-select" value={filters.metric_type || ''} onChange={e => setFilters(p => ({ ...p, metric_type: e.target.value as MetricType || undefined }))}>
              <option value="">All</option>
              {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{METRIC_LABELS[m]}</option>)}
            </select>
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : metrics.length === 0 ? (
          <div className="empty-state">No metrics recorded</div>
        ) : (
          <DataTable
            data={metrics}
            columns={columns}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {total > 0 && <div style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Total: {total} metrics</div>}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Quality Metric</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Metric Type</label>
                <select className="form-select" value={createForm.metric_type} onChange={e => setCreateForm(p => ({ ...p, metric_type: e.target.value as MetricType }))}>
                  {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{METRIC_LABELS[m]}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Current Value</label>
                <input className="form-input" type="number" step="0.01" value={createForm.current_value} onChange={e => setCreateForm(p => ({ ...p, current_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Value</label>
                <input className="form-input" type="number" step="0.01" value={createForm.target_value} onChange={e => setCreateForm(p => ({ ...p, target_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <input className="form-input" value={createForm.unit || ''} onChange={e => setCreateForm(p => ({ ...p, unit: e.target.value }))} placeholder="e.g., %, KB, ms" />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Record</button>
            </div>
          </div>
        </div>
      )}
      {editMetric && (
        <div className="modal-overlay" onClick={() => setEditMetric(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Metric: {METRIC_LABELS[editMetric.metric_type]}</h2>
              <button className="modal-close" onClick={() => setEditMetric(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Current Value</label>
                <input className="form-input" type="number" step="0.01" value={editForm.current_value ?? ''} onChange={e => setEditForm(p => ({ ...p, current_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Value</label>
                <input className="form-input" type="number" step="0.01" value={editForm.target_value ?? ''} onChange={e => setEditForm(p => ({ ...p, target_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <input className="form-input" value={editForm.unit || ''} onChange={e => setEditForm(p => ({ ...p, unit: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditMetric(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}