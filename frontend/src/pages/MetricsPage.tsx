import { useState, useEffect } from 'react';
import { list_metrics, create_metric, delete_metric, list_waves } from '../api-client';
import type { MetricResponse, MetricCreate, MetricType, WaveResponse, MetricListParams } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';

const METRIC_TYPE_LABELS: Record<MetricType, string> = {
  unit_coverage: 'Unit Coverage',
  e2e_coverage: 'E2E Coverage',
  lighthouse_score: 'Lighthouse Score',
  bundle_size: 'Bundle Size (KB)',
  load_time: 'Load Time (s)',
};

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MetricListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<MetricCreate>({ metric_type: 'unit_coverage', value: 0, wave_id: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const cleanFilters: MetricListParams = { page: filters.page, page_size: filters.page_size };
      if (filters.wave_id) cleanFilters.wave_id = filters.wave_id;
      if (filters.metric_type) cleanFilters.metric_type = filters.metric_type;
      const data = await list_metrics(cleanFilters);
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

  useEffect(() => {
    loadWaves();
  }, []);

  useEffect(() => {
    loadData();
  }, [filters.wave_id, filters.metric_type, filters.page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_metric(createForm);
      setShowCreateModal(false);
      setCreateForm({ metric_type: 'unit_coverage', value: 0, wave_id: '' });
      setToast('Metric recorded successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (metric: MetricResponse) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(metric.id);
      setToast('Metric deleted');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Record Metric</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id ?? ''} onChange={(e) => setFilters({ ...filters, wave_id: e.target.value, page: 1 })}>
            <option value="">All Waves</option>
            {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Metric Type</label>
          <select className="select" value={filters.metric_type ?? ''} onChange={(e) => setFilters({ ...filters, metric_type: e.target.value as MetricType || undefined, page: 1 })}>
            <option value="">All Types</option>
            {METRIC_TYPE_OPTIONS.map((s) => <option key={s} value={s}>{METRIC_TYPE_LABELS[s]}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <div style={{ padding: '2rem', color: 'var(--color-danger)' }}>Error: {error}</div>
        ) : metrics.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📈</div>
            <p>No metrics found. Click +Record Metric to create one.</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Value</th>
                    <th>Wave</th>
                    <th>Notes</th>
                    <th>Recorded</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((metric) => (
                    <tr key={metric.id}>
                      <td><span className="pill pill-blue">{METRIC_TYPE_LABELS[metric.metric_type]}</span></td>
                      <td style={{ fontWeight: 600 }}>{metric.value}</td>
                      <td>{metric.wave_name}</td>
                      <td>{metric.notes || '-'}</td>
                      <td>{new Date(metric.recorded_at).toLocaleString()}</td>
                      <td className="actions">
                        <button className="btn btn-icon" onClick={() => handleDelete(metric)}>🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Previous</button>
              <span className="page-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Metric</h2>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Metric Type *</label>
                  <select className="form-select" required value={createForm.metric_type} onChange={(e) => setCreateForm({ ...createForm, metric_type: e.target.value as MetricType })}>
                    {METRIC_TYPE_OPTIONS.map((s) => <option key={s} value={s}>{METRIC_TYPE_LABELS[s]}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Value *</label>
                  <input className="form-input" type="number" step="any" required value={createForm.value} onChange={(e) => setCreateForm({ ...createForm, value: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Wave *</label>
                  <select className="form-select" required value={createForm.wave_id} onChange={(e) => setCreateForm({ ...createForm, wave_id: e.target.value })}>
                    <option value="">Select a wave</option>
                    {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <input className="form-input" value={createForm.notes ?? ''} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Recording...' : 'Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}