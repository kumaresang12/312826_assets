import { useState, useEffect } from 'react';
import { list_metrics, create_metric, delete_metric } from '../api-client';
import type { MetricResponse, MetricCreate, MetricListParams, MetricType } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const metricPill = (t: MetricType) => {
  const cls = t === 'test_coverage' ? 'pill-green' : t === 'performance' ? 'pill-blue' : t === 'build_time' ? 'pill-purple' : 'pill-red';
  return <span className={`pill ${cls}`}>{t.replace('_', ' ')}</span>;
};

export default function MetricsPage() {
  const [items, setItems] = useState<MetricResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MetricListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MetricCreate>({ metric_type: 'test_coverage', value: 0 });

  const loadData = async (p: MetricListParams) => {
    setLoading(true);
    try {
      const data = await list_metrics(p);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreate = () => { setForm({ metric_type: 'test_coverage', value: 0 }); setModalOpen(true); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_metric(form);
      setItems([created, ...items]);
      setToast('Metric recorded');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Metric deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<MetricResponse>[] = [
    { key: 'metric_type', header: 'Type', render: (_, r) => metricPill(r.metric_type) },
    { key: 'value', header: 'Value', render: v => Number(v).toFixed(2) },
    { key: 'target_value', header: 'Target', render: v => v !== null ? Number(v).toFixed(2) : '-' },
    { key: 'unit', header: 'Unit', render: v => v || '-' },
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(String(v)).toLocaleString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Metric</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.metric_type || ''} onChange={e => setFilters(f => ({ ...f, metric_type: e.target.value as MetricType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <input className="filter-input" type="date" value={filters.start_date || ''} onChange={e => setFilters(f => ({ ...f, start_date: e.target.value || undefined, page: 1 }))} placeholder="Start Date" />
        <input className="filter-input" type="date" value={filters.end_date || ''} onChange={e => setFilters(f => ({ ...f, end_date: e.target.value || undefined, page: 1 }))} placeholder="End Date" />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            actions={r => (
              <button className="btn btn-icon btn-sm" onClick={() => handleDelete(r.id)} title="Delete">🗑️</button>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Metric</span>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" value={form.metric_type} onChange={e => setForm({ ...form, metric_type: e.target.value as MetricType })} required>
                    {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Value <span className="required">*</span></label>
                  <input className="form-input" type="number" step="0.01" value={form.value} onChange={e => setForm({ ...form, value: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Value</label>
                  <input className="form-input" type="number" step="0.01" value={form.target_value ?? ''} onChange={e => setForm({ ...form, target_value: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input className="form-input" value={form.unit || ''} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="e.g., %, ms, s" />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}