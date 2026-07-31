import { useEffect, useState } from 'react';
import { list_metrics, create_metric, delete_metric } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { MetricResponse, MetricCreate, MetricListParams, MetricType, Environment } from '../types';
import { METRIC_TYPE_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';

const metricTypeLabels: Record<MetricType, string> = {
  page_load: 'Page Load (s)',
  bundle_size: 'Bundle Size (KB)',
  lighthouse: 'Lighthouse Score',
  test_coverage: 'Test Coverage (%)',
};

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MetricListParams>({ metric_type: undefined, environment: undefined });
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MetricCreate>({
    metric_type: 'page_load',
    value: 0,
    unit: '',
    environment: 'development',
    target_value: undefined,
    notes: '',
  });

  const loadData = async (params: MetricListParams = filters) => {
    setLoading(true);
    try {
      const res = await list_metrics({ ...params, page: pagination.page, page_size: pagination.page_size });
      setMetrics(res.items);
      setPagination({ page: res.page, page_size: res.page_size, total: res.total, total_pages: res.total_pages });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters, pagination.page]);

  const handleFilterChange = (key: keyof MetricListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const openCreate = () => {
    setForm({ metric_type: 'page_load', value: 0, unit: '', environment: 'development', target_value: undefined, notes: '' });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      await create_metric(form);
      setToast('Metric recorded');
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(id);
      setToast('Metric deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const columns: Column<MetricResponse>[] = [
    { key: 'metric_type', header: 'Type', render: (v) => metricTypeLabels[v as MetricType] },
    { key: 'value', header: 'Value' },
    { key: 'unit', header: 'Unit', render: (v) => v || '-' },
    { key: 'environment', header: 'Environment' },
    { key: 'target_value', header: 'Target', render: (v) => v ?? '-' },
    {
      key: 'meets_target',
      header: 'Meets Target',
      render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>,
    },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={() => loadData()}>🔄</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Record Metric</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.metric_type || ''} onChange={(e) => handleFilterChange('metric_type', e.target.value)}>
            <option value="">All</option>
            {METRIC_TYPE_OPTIONS.map((m) => <option key={m} value={m}>{metricTypeLabels[m]}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Environment</label>
          <select className="filter-select" value={filters.environment || ''} onChange={(e) => handleFilterChange('environment', e.target.value)}>
            <option value="">All</option>
            {ENVIRONMENT_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">Error: {error}</div> : <DataTable data={metrics} columns={columns} keyField="id" />}
        {!loading && !error && (
          <div className="pagination">
            <div className="pagination-info">Showing {metrics.length} of {pagination.total}</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={pagination.page === 1} onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={pagination.page >= pagination.total_pages} onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Record Metric</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Type <span className="required">*</span></label>
                <select className="form-select" value={form.metric_type} onChange={(e) => setForm({ ...form, metric_type: e.target.value as MetricType })}>
                  {METRIC_TYPE_OPTIONS.map((m) => <option key={m} value={m}>{metricTypeLabels[m]}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Value <span className="required">*</span></label>
                <input className="form-input" type="number" step="0.01" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <input className="form-input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Environment <span className="required">*</span></label>
                <select className="form-select" value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value as Environment })}>
                  {ENVIRONMENT_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Value</label>
                <input className="form-input" type="number" step="0.01" value={form.target_value || ''} onChange={(e) => setForm({ ...form, target_value: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}