import { useState, useEffect } from 'react';
import { list_metrics, delete_metric, list_components } from '../api-client';
import type { MetricResponse, MetricListParams, ComponentResponse } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MetricsPage() {
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<MetricListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const data = await list_components({ page_size: 100 });
        setComponents(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await list_metrics({ ...filters, page });
        setMetrics(data.items);
        setTotal(data.total);
        setTotalPages(data.total_pages);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleFilterChange = (key: keyof MetricListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(id);
      setMetrics((prev) => prev.filter((m) => m.id !== id));
      showToast('Metric deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<MetricResponse>[] = [
    { key: 'component_name', header: 'Component', render: (v) => String(v || '-') },
    { key: 'metric_type', header: 'Type', render: (v) => <span className="pill pill-active">{String(v).replace('_', ' ')}</span> },
    { key: 'value', header: 'Value', render: (v) => <strong>{String(v)}</strong> },
    { key: 'unit', header: 'Unit', render: (v) => String(v || '-') },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(String(v)).toLocaleString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={(e) => handleFilterChange('component_id', e.target.value)}>
            <option value="">All Components</option>
            {components.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Metric Type</label>
          <select className="filter-select" value={filters.metric_type || ''} onChange={(e) => handleFilterChange('metric_type', e.target.value)}>
            <option value="">All Types</option>
            {METRIC_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{t.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <DataTable data={metrics} columns={columns} loading={loading} emptyMessage="No metrics recorded yet." />
      <div className="pagination">
        <div className="pagination-info">Showing {metrics.length} of {total} metrics</div>
        <div className="pagination-controls">
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span style={{ padding: '0 0.75rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}