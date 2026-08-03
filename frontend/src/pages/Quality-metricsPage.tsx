import { useState, useEffect } from 'react';
import { list_quality_metrics, create_quality_metric, delete_quality_metric, list_modules } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricListParams, ModuleResponse } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({
    module_id: undefined,
    metric_type: undefined,
    sort_by: 'recorded_at',
    order: 'desc',
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<QualityMetricCreate>({ module_id: '', metric_type: 'test_coverage', value: 0 });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: QualityMetricListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [metricData, moduleData] = await Promise.all([list_quality_metrics(params), list_modules({ page_size: 100 })]);
      setMetrics(metricData.items);
      setTotal(metricData.total);
      setTotalPages(metricData.total_pages);
      setModules(moduleData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const updateFilters = (updates: Partial<QualityMetricListParams>) => {
    setFilters(prev => ({ ...prev, ...updates, page: updates.page ?? 1 }));
  };
  const handleSort = (key: string) => {
    const newOrder = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    updateFilters({ sort_by: key, order: newOrder });
  };
  const openCreate = () => { setForm({ module_id: modules[0]?.id || '', metric_type: 'test_coverage', value: 0 }); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_quality_metric(form);
      await loadData(filters);
      setToast('Metric recorded successfully');
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this metric?')) return;
    try {
      await delete_quality_metric(id);
      setMetrics(prev => prev.filter(m => m.id !== id));
      setToast('Metric deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'metric_type', header: 'Metric Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'value', header: 'Value', render: (v) => Number(v).toFixed(2) },
    { key: 'target_value', header: 'Target', render: (v) => v !== null ? Number(v).toFixed(2) : '—' },
    { key: 'passes_threshold', header: 'Passes', render: (v) => v ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="filters">
        <select className="filter-select" value={filters.module_id || ''} onChange={e => updateFilters({ module_id: e.target.value || undefined })}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.metric_type || ''} onChange={e => updateFilters({ metric_type: e.target.value as QualityMetricListParams['metric_type'] || undefined })}>
          <option value="">All Metric Types</option>
          {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <div style={{ flex: 1 }}></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Metric</button>
      </div>
      {loading ? <div className="loading">Loading metrics...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : metrics.length === 0 ? (
        <div className="empty-state"><p>No metrics recorded.</p><button className="btn btn-primary" onClick={openCreate}>Record Metric</button></div>
      ) : (
        <div className="card">
          <DataTable data={metrics} columns={columns} sortBy={filters.sort_by} order={filters.order} onSort={handleSort} actions={(row) => (
            <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {metrics.length} of {total} metrics</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => updateFilters({ page: (filters.page || 1) - 1 })}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => updateFilters({ page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Record Metric</h2>
              <button className="btn btn-icon" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={form.module_id} onChange={e => setForm({ ...form, module_id: e.target.value })} required>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Metric Type</label><select className="form-select" value={form.metric_type} onChange={e => setForm({ ...form, metric_type: e.target.value as QualityMetricCreate['metric_type'] })} required>{METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Value</label><input type="number" step="0.01" className="form-input" value={form.value} onChange={e => setForm({ ...form, value: Number(e.target.value) })} required /></div>
                <div className="form-group"><label className="form-label">Target Value</label><input type="number" step="0.01" className="form-input" value={form.target_value ?? ''} onChange={e => setForm({ ...form, target_value: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={500} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}