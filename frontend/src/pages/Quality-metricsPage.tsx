import { useState, useEffect } from 'react';
import { list_quality_metrics, create_quality_metric, delete_quality_metric, list_components } from '../api-client';
import type { QualityMetricResponse, QualityMetricListParams, QualityMetricCreate, MetricType, ComponentResponse } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function QualityMetricsPage() {
  const [items, setItems] = useState<QualityMetricResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [filters, setFilters] = useState<QualityMetricListParams>({
    component_id: undefined,
    metric_type: undefined,
    sort_by: 'recorded_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const [createForm, setCreateForm] = useState<QualityMetricCreate>({
    component_id: '',
    metric_type: 'test_coverage',
    value: 0,
    target_value: undefined,
    unit: '',
    notes: ''
  });
  const loadData = async (params: QualityMetricListParams) => {
    setLoading(true);
    try {
      const data = await list_quality_metrics(params);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadComponents = async () => {
    try {
      const data = await list_components({ page_size: 100 });
      setComponents(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    try {
      await create_quality_metric(createForm);
      setShowCreate(false);
      setCreateForm({ component_id: '', metric_type: 'test_coverage', value: 0, target_value: undefined, unit: '', notes: '' });
      loadData(filters);
      setToast('Metric recorded');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_quality_metric(id);
      loadData(filters);
      setToast('Metric deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'metric_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'value', header: 'Value', render: (v, row) => `${v}${row.unit ? ' ' + row.unit : ''}` },
    { key: 'target_value', header: 'Target', render: (v, row) => v ? `${v}${row.unit ? ' ' + row.unit : ''}` : '—' },
    { key: 'is_passing', header: 'Status', render: (v) => v ? <span className="pill pill-verified">Pass</span> : <span className="pill pill-rolled_back">Fail</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(String(v)).toLocaleString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Record Metric</button>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Component</label>
            <select value={filters.component_id || ''} onChange={(e) => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
              <option value="">All Components</option>
              {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Metric Type</label>
            <select value={filters.metric_type || ''} onChange={(e) => setFilters(f => ({ ...f, metric_type: e.target.value as MetricType || undefined, page: 1 }))}>
              <option value="">All Types</option>
              {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>{error}</p>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No metrics found</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreate(true)}>Record your first metric</button>
          </div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              actions={(row) => (
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const page = i + 1;
                  return <button key={page} className={`page-btn ${filters.page === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page }))}>{page}</button>;
                })}
                <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
        <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>Total: {total} metrics</div>
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Metric</h2>
              <button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Component *</label>
              <select className="form-input" value={createForm.component_id} onChange={e => setCreateForm(f => ({ ...f, component_id: e.target.value }))}>
                <option value="">Select component...</option>
                {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Metric Type *</label>
              <select className="form-input" value={createForm.metric_type} onChange={e => setCreateForm(f => ({ ...f, metric_type: e.target.value as MetricType }))}>
                {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Value *</label>
                <input type="number" className="form-input" value={createForm.value} onChange={e => setCreateForm(f => ({ ...f, value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Value</label>
                <input type="number" className="form-input" value={createForm.target_value || ''} onChange={e => setCreateForm(f => ({ ...f, target_value: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Unit</label>
              <input className="form-input" placeholder="e.g., ms, %, KB" value={createForm.unit || ''} onChange={e => setCreateForm(f => ({ ...f, unit: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-input" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.component_id}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}