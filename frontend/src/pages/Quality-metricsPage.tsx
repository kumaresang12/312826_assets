import { useState, useEffect } from 'react';
import { list_quality_metrics, list_components, create_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetric, QualityMetricCreate, QualityMetricListParams, Component } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function QualityMetricsPage() {
  const [items, setItems] = useState<QualityMetric[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<QualityMetricCreate>({
    component_id: '',
    metric_type: 'lighthouse',
    value: 0,
    unit: 'score',
    recorded_at: new Date().toISOString().slice(0, 16),
  });
  const [saving, setSaving] = useState(false);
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
  const loadData = async (params: QualityMetricListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_quality_metrics(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setForm({ component_id: '', metric_type: 'lighthouse', value: 0, unit: 'score', recorded_at: new Date().toISOString().slice(0, 16) });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_quality_metric({ ...form, recorded_at: new Date(form.recorded_at).toISOString() });
      setItems((prev) => [created, ...prev]);
      setTotal((t) => t + 1);
      setToast('Metric created');
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_quality_metric(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      setToast('Metric deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<QualityMetric>[] = [
    { key: 'component_name', header: 'Component', render: (v) => v || '-' },
    { key: 'metric_type', header: 'Type', render: (v) => <span className="pill pill-gray">{v}</span> },
    { key: 'value', header: 'Value' },
    { key: 'target_value', header: 'Target', render: (v) => v ?? '-' },
    { key: 'unit', header: 'Unit' },
    { key: 'passes_threshold', header: 'Passes', render: (v) => v === true ? <span className="check-icon">✓</span> : v === false ? <span className="x-icon">✗</span> : <span className="dash-icon">—</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Metric</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Metric Type</label>
          <select className="filter-select" value={filters.metric_type || ''} onChange={(e) => setFilters((f) => ({ ...f, metric_type: e.target.value as QualityMetricListParams['metric_type'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {METRIC_TYPE_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '16px' }}>Error: {error}</div>}
      <div className="table-container">
        {loading ? (
          <div className="loading">Loading metrics...</div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              keyExtractor={(row) => row.id}
              actions={(row) => (
                <button className="btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
              )}
            />
            {items.length > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {items.length} of {total} metrics</div>
                <div className="pagination-controls">
                  <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                  <span style={{ padding: '0 12px', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Quality Metric</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Component <span className="required">*</span></label>
                  <select className="form-select" required value={form.component_id} onChange={(e) => setForm((f) => ({ ...f, component_id: e.target.value }))}>
                    <option value="">Select component</option>
                    {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Metric Type <span className="required">*</span></label>
                    <select className="form-select" required value={form.metric_type} onChange={(e) => setForm((f) => ({ ...f, metric_type: e.target.value as QualityMetricCreate['metric_type'] }))}>
                      {METRIC_TYPE_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Value <span className="required">*</span></label>
                    <input type="number" className="form-input" required step="0.01" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Value</label>
                    <input type="number" className="form-input" step="0.01" value={form.target_value || ''} onChange={(e) => setForm((f) => ({ ...f, target_value: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Recorded At <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" required value={form.recorded_at} onChange={(e) => setForm((f) => ({ ...f, recorded_at: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}