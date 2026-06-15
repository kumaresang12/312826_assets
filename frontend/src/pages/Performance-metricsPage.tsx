import { useState, useEffect } from 'react';
import { list_performance_metrics, list_waves, create_performance_metric, delete_performance_metric } from '../api-client';
import type { PerformanceMetricResponse, PerformanceMetricCreateRequest, WaveResponse, MetricType } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function PerformanceMetricsPage() {
  const [metrics, setMetrics] = useState<PerformanceMetricResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ wave_id: '', metric_type: '' as MetricType | '' });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PerformanceMetricCreateRequest>({ metric_type: 'bundle_size', value: 0, unit: 'KB', recorded_at: new Date().toISOString().slice(0, 16) });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [metricsData, wavesData] = await Promise.all([
        list_performance_metrics({ wave_id: filters.wave_id || undefined, metric_type: filters.metric_type || undefined }),
        list_waves()
      ]);
      setMetrics(metricsData.items || []);
      setWaves(wavesData.items || []);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_performance_metric({ ...form, recorded_at: new Date(form.recorded_at).toISOString() });
      setMetrics([created, ...metrics]);
      setShowModal(false);
      setForm({ metric_type: 'bundle_size', value: 0, unit: 'KB', recorded_at: new Date().toISOString().slice(0, 16) });
      setToast('Metric recorded');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_performance_metric(id);
      setMetrics(metrics.filter(m => m.id !== id));
      setToast('Metric deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<PerformanceMetricResponse>[] = [
    { key: 'metric_type', header: 'Type', render: v => <span className="pill blue">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'value', header: 'Value', render: (v, row) => <span style={{ fontWeight: 600 }}>{v} {row.unit}</span> },
    { key: 'unit', header: 'Unit' },
    { key: 'target_value', header: 'Target', render: (v, row) => v !== null ? `${v} ${row.unit}` : '-' },
    { key: 'is_target_met', header: 'Target Met', render: v => (
      <span className={`target-indicator ${v ? 'check-icon' : 'x-icon'}`}>{v ? '✅' : '❌'}</span>
    )},
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Performance Metrics</h1><p className="page-subtitle">Track performance KPIs</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Metric</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id} onChange={e => setFilters({ ...filters, wave_id: e.target.value })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Metric Type</label>
          <select className="select" value={filters.metric_type} onChange={e => setFilters({ ...filters, metric_type: e.target.value as MetricType | '' })}>
            <option value="">All Types</option>
            {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={metrics} columns={columns} loading={loading} emptyMessage="No metrics recorded." actions={row => (
        <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
      )} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Performance Metric</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Metric Type</label>
                <select className="form-input" value={form.metric_type} onChange={e => setForm({ ...form, metric_type: e.target.value as MetricType })}>
                  {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Value</label>
                  <input type="number" className="form-input" step="0.01" value={form.value} onChange={e => setForm({ ...form, value: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Unit</label>
                  <input type="text" className="form-input" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Target Value</label>
                  <input type="number" className="form-input" step="0.01" value={form.target_value || ''} onChange={e => setForm({ ...form, target_value: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-input" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Recorded At</label>
                <input type="datetime-local" className="form-input" value={form.recorded_at} onChange={e => setForm({ ...form, recorded_at: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}