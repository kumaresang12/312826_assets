import { useState, useEffect } from 'react';
import { list_metrics, create_metric, delete_metric, list_components } from '../api-client';
import type { MetricResponse, MetricCreateRequest, MetricListParams, MetricType, ComponentResponse } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default function MetricsPage() {
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MetricListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MetricCreateRequest>({ component_id: '', metric_type: 'fcp', value: 0 });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: MetricListParams) => {
    setLoading(true);
    try {
      const res = await list_metrics(params);
      setMetrics(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadComponents();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setForm({ component_id: components[0]?.id || '', metric_type: 'fcp', value: 0 });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      await create_metric(form);
      setToast('Metric recorded');
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(id);
      setToast('Metric deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<MetricResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'metric_type', header: 'Type', render: (val) => String(val).toUpperCase() },
    { key: 'value', header: 'Value', render: (val) => String(val) },
    { key: 'target_value', header: 'Target', render: (val) => val !== null ? String(val) : '-' },
    { key: 'unit', header: 'Unit', render: (val) => String(val || '-') },
    { key: 'meets_target', header: 'Meets Target', render: (val) => val ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: (val) => formatDate(String(val)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Metric</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select
            className="select"
            value={filters.component_id || ''}
            onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Metric Type</label>
          <select
            className="select"
            value={filters.metric_type || ''}
            onChange={e => setFilters(f => ({ ...f, metric_type: e.target.value as MetricType || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="input"
            value={filters.from_date || ''}
            onChange={e => setFilters(f => ({ ...f, from_date: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="input"
            value={filters.to_date || ''}
            onChange={e => setFilters(f => ({ ...f, to_date: e.target.value || undefined, page: 1 }))}
          />
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <DataTable
              data={metrics}
              columns={columns}
              actions={(row) => (
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
              )}
            />
            {metrics.length > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {metrics.length} of {total} metrics</span>
                <div className="pagination-controls">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
                  <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Metric</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>
                  <option value="">Select component</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Metric Type</label>
                <select className="form-select" value={form.metric_type} onChange={e => setForm(f => ({ ...f, metric_type: e.target.value as MetricType }))}>
                  {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Value</label>
                <input type="number" step="any" className="form-input" value={form.value} onChange={e => setForm(f => ({ ...f, value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Value</label>
                <input type="number" step="any" className="form-input" value={form.target_value ?? ''} onChange={e => setForm(f => ({ ...f, target_value: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <input className="form-input" placeholder="ms, KB, %" value={form.unit || ''} onChange={e => setForm(f => ({ ...f, unit: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.component_id}>
                {saving ? 'Saving...' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}