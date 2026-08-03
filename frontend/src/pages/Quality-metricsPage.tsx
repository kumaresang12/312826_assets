import { useState, useEffect } from 'react';
import { list_quality_metrics, create_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricListParams, MetricType, MetricStatus } from '../types';
import { METRIC_TYPE_OPTIONS, METRIC_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<MetricStatus, string> = { passing: 'pill-green', warning: 'pill-yellow', failing: 'pill-red' };
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({ metric_type: undefined, status: undefined });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<QualityMetricCreate>({
    metric_type: 'test_coverage',
    current_value: 0,
    target_value: 0,
    unit: '%',
    notes: null
  });
  useEffect(() => {
    loadMetrics();
  }, [filters.metric_type, filters.status]);
  const loadMetrics = async () => {
    setLoading(true);
    try {
      const res = await list_quality_metrics(filters);
      setMetrics(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openCreateModal = () => {
    setForm({ metric_type: 'test_coverage', current_value: 0, target_value: 0, unit: '%', notes: null });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      const created = await create_quality_metric(form);
      setMetrics(prev => [...prev, created]);
      setShowModal(false);
      setToast('Metric recorded');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_quality_metric(id);
      setMetrics(prev => prev.filter(m => m.id !== id));
      setToast('Metric deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'metric_type', header: 'Metric Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'current_value', header: 'Current', render: (v, row) => `${v}${row.unit}` },
    { key: 'target_value', header: 'Target', render: (v, row) => `${v}${row.unit}` },
    { key: 'unit', header: 'Unit' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as MetricStatus]}`}>{v}</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Metric</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.metric_type || ''} onChange={e => setFilters(f => ({ ...f, metric_type: e.target.value as MetricType || undefined }))}>
          <option value="">All Types</option>
          {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as MetricStatus || undefined }))}>
          <option value="">All Statuses</option>
          {METRIC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={metrics}
            columns={columns}
            actions={(row) => (
              <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Metric</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Metric Type <span className="required">*</span></label>
                <select className="form-select" value={form.metric_type} onChange={e => setForm(f => ({ ...f, metric_type: e.target.value as MetricType }))}>
                  {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Current Value <span className="required">*</span></label>
                <input type="number" step="0.01" className="form-input" value={form.current_value} onChange={e => setForm(f => ({ ...f, current_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Value <span className="required">*</span></label>
                <input type="number" step="0.01" className="form-input" value={form.target_value} onChange={e => setForm(f => ({ ...f, target_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <input className="form-input" value={form.unit || ''} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="e.g., %, ms, KB" />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}