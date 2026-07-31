import { useState, useEffect } from 'react';
import { list_quality_metrics, list_waves, create_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, WaveResponse, MetricType, QualityMetricListParams } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<QualityMetricCreate>({
    wave_id: '',
    metric_type: 'unit_coverage',
    value: 0,
    target_value: 80,
    notes: '',
  });
  const loadMetrics = async (params: QualityMetricListParams) => {
    setLoading(true);
    try {
      const data = await list_quality_metrics(params);
      setMetrics(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadWaves();
  }, []);
  useEffect(() => {
    loadMetrics(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_quality_metric({
        ...form,
        notes: form.notes || undefined,
      });
      setMetrics([created, ...metrics]);
      setShowModal(false);
      setForm({ wave_id: '', metric_type: 'unit_coverage', value: 0, target_value: 80, notes: '' });
      setToast('Metric recorded successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this metric?')) return;
    try {
      await delete_quality_metric(id);
      setMetrics(metrics.filter((m) => m.id !== id));
      setToast('Metric deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatMetricType = (type: MetricType) => {
    return type.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'wave_name', header: 'Wave' },
    { key: 'metric_type', header: 'Metric Type', render: (v) => formatMetricType(v as MetricType) },
    { key: 'value', header: 'Value', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'target_value', header: 'Target', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'meets_target', header: 'Meets Target', render: (v) => v ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(String(v)).toLocaleString() },
  ];
  const renderPagination = () => {
    const pages: number[] = [];
    for (let i = 1; i <= totalPages; i++) pages.push(i);
    return (
      <div className="pagination">
        <div className="pagination-info">
          Showing {metrics.length} of {total} metrics
        </div>
        <div className="pagination-controls">
          <select className="select" value={filters.page_size} onChange={(e) => setFilters({ ...filters, page_size: Number(e.target.value), page: 1 })}>
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
          </select>
          <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>←</button>
          {pages.slice(Math.max(0, (filters.page || 1) - 3), (filters.page || 1) + 2).map((p) => (
            <button key={p} className={`pagination-btn ${p === filters.page ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>
          ))}
          <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>→</button>
        </div>
      </div>
    );
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Metric</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={(e) => setFilters({ ...filters, wave_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Waves</option>
            {waves.map((w) => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Metric Type</label>
          <select className="select" value={filters.metric_type || ''} onChange={(e) => setFilters({ ...filters, metric_type: (e.target.value || undefined) as MetricType | undefined, page: 1 })}>
            <option value="">All Types</option>
            {METRIC_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{formatMetricType(t)}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading metrics...</div>
      ) : metrics.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">No metrics recorded</div>
            <div className="empty-state-text">Record your first quality metric to track progress.</div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Metric</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <DataTable data={metrics} columns={columns} actions={(row) => (
            <button className="btn-icon delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          )} />
          {renderPagination()}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Quality Metric</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave_id} onChange={(e) => setForm({ ...form, wave_id: e.target.value })}>
                  <option value="">Select a wave</option>
                  {waves.map((w) => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Metric Type</label>
                <select className="form-select" value={form.metric_type} onChange={(e) => setForm({ ...form, metric_type: e.target.value as MetricType })}>
                  {METRIC_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{formatMetricType(t)}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Value (%)</label>
                  <input type="number" min="0" max="100" step="0.1" className="form-input" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Value (%)</label>
                  <input type="number" min="0" max="100" step="0.1" className="form-input" value={form.target_value} onChange={(e) => setForm({ ...form, target_value: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}