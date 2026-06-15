import { useState, useEffect } from 'react';
import { list_metrics, create_metric, delete_metric, list_waves } from '../api-client';
import type { MetricResponse, MetricCreateRequest, MetricListParams, WaveResponse } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MetricsPage() {
  const [items, setItems] = useState<MetricResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MetricListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<MetricCreateRequest>({ metric_type: 'bundle_size', value: 0 });
  const loadData = async () => {
    setLoading(true);
    try {
      const [metrics, w] = await Promise.all([list_metrics(filters), list_waves()]);
      setItems(metrics.items);
      setWaves(w.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_metric(form);
      setShowModal(false);
      setForm({ metric_type: 'bundle_size', value: 0 });
      loadData();
      setToast('Metric recorded');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: MetricResponse) => {
    if (!window.confirm('Delete this metric?')) return;
    try { await delete_metric(item.id); loadData(); setToast('Metric deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const getMetricTypePill = (t: string) => {
    const colors: Record<string, string> = { bundle_size: 'pill-blue', fcp: 'pill-green', tti: 'pill-orange', memory: 'pill-yellow', load_time: 'pill-red', state_sync: 'pill-slate' };
    return <span className={`pill ${colors[t]}`}>{t.replace('_', ' ')}</span>;
  };
  const columns: Column<MetricResponse>[] = [
    { key: 'metric_type', header: 'Type', render: v => getMetricTypePill(String(v)) },
    { key: 'value', header: 'Value', render: (_, row) => <strong>{row.value}{row.unit ? ` ${row.unit}` : ''}</strong> },
    { key: 'unit', header: 'Unit', render: v => v || '-' },
    { key: 'wave_name', header: 'Wave', render: v => v || '-' },
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => setShowModal(false)}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Record Metric</h3>
          <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Metric Type <span className="required">*</span></label>
              <select className="select" value={form.metric_type} onChange={e => setForm({ ...form, metric_type: e.target.value as typeof form.metric_type })}>
                {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Value <span className="required">*</span></label>
              <input type="number" className="input" value={form.value} onChange={e => setForm({ ...form, value: Number(e.target.value) })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Unit</label>
              <input className="input" placeholder="e.g. KB, ms, MB" value={form.unit || ''} onChange={e => setForm({ ...form, unit: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Wave</label>
              <select className="select" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || undefined })}>
                <option value="">No wave</option>
                {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="input textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleCreate}>Record</button>
        </div>
      </div>
    </div>
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Performance Metrics</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ metric_type: 'bundle_size', value: 0 }); setShowModal(true); }}>+ Record Metric</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Metric Type</label>
          <select className="select" value={filters.metric_type || ''} onChange={e => setFilters({ ...filters, metric_type: e.target.value as MetricListParams['metric_type'] || undefined })}>
            <option value="">All Types</option>
            {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.from_date || ''} onChange={e => setFilters({ ...filters, from_date: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.to_date || ''} onChange={e => setFilters({ ...filters, to_date: e.target.value || undefined })} />
        </div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} emptyMessage="No metrics found" />
      </div>
      {showModal && renderModal()}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}