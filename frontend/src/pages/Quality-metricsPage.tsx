import { useState, useEffect } from 'react';
import { list_quality_metrics, create_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricListParams } from '../types';
import { PHASE_OPTIONS, METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const phaseColors: Record<string, string> = { phase_1: 'pill-blue', phase_2: 'pill-purple', phase_3: 'pill-teal', phase_4: 'pill-green' };
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({ phase: undefined, metric_type: undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<QualityMetricCreate>({ phase: 'phase_1', metric_type: 'test_coverage', value: 0, target_value: 0 });
  const loadMetrics = async (p: number = page) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_quality_metrics({ ...filters, page: p, page_size: 20 });
      setMetrics(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadMetrics(1); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_quality_metric(createForm);
      setShowCreateModal(false);
      setCreateForm({ phase: 'phase_1', metric_type: 'test_coverage', value: 0, target_value: 0 });
      setToast('Metric recorded successfully');
      loadMetrics(1);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (metric: QualityMetricResponse) => {
    if (!window.confirm('Delete this metric record?')) return;
    try {
      await delete_quality_metric(metric.id);
      setToast('Metric deleted successfully');
      loadMetrics();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatMetricType = (t: string) => t.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'phase', header: 'Phase', render: v => <span className={`pill ${phaseColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'metric_type', header: 'Metric Type', render: v => formatMetricType(v as string) },
    { key: 'value', header: 'Value', render: v => (v as number).toFixed(2) },
    { key: 'target_value', header: 'Target', render: v => (v as number).toFixed(2) },
    { key: 'is_target_met', header: 'Target Met', render: v => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(v as string).toLocaleString() },
    { key: 'notes', header: 'Notes', render: v => v ? String(v) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Record Metric</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Phase</span>
          <select value={filters.phase || ''} onChange={e => setFilters(f => ({ ...f, phase: e.target.value as QualityMetricListParams['phase'] || undefined }))}>
            <option value="">All</option>
            {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Metric Type</span>
          <select value={filters.metric_type || ''} onChange={e => setFilters(f => ({ ...f, metric_type: e.target.value as QualityMetricListParams['metric_type'] || undefined }))}>
            <option value="">All</option>
            {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{formatMetricType(m)}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading metrics...</div> : (
        <div className="card">
          {metrics.length === 0 ? <div className="empty-state">No metrics recorded. <button className="btn btn-primary btn-sm" style={{ marginLeft: '0.5rem' }} onClick={() => setShowCreateModal(true)}>+ Record Metric</button></div> : (
            <>
              <DataTable data={metrics} columns={columns} />
              {totalPages > 1 && (
                <div className="pagination">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadMetrics(page - 1)}>← Prev</button>
                  <span>Page {page} of {totalPages} ({total} total)</span>
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadMetrics(page + 1)}>Next →</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Record Quality Metric</span>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Phase *</label>
                  <select value={createForm.phase} onChange={e => setCreateForm(f => ({ ...f, phase: e.target.value as QualityMetricCreate['phase'] }))}>
                    {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Metric Type *</label>
                  <select value={createForm.metric_type} onChange={e => setCreateForm(f => ({ ...f, metric_type: e.target.value as QualityMetricCreate['metric_type'] }))}>
                    {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{formatMetricType(m)}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Value *</label>
                  <input type="number" step="0.01" value={createForm.value} onChange={e => setCreateForm(f => ({ ...f, value: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label>Target Value *</label>
                  <input type="number" step="0.01" value={createForm.target_value} onChange={e => setCreateForm(f => ({ ...f, target_value: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}