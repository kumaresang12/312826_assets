import { useState, useEffect } from 'react';
import { list_metrics, list_modules, create_metric, delete_metric } from '../api-client';
import type { Metric, MetricCreate, MetricListParams, Module } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MetricListParams>({
    module_id: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<MetricCreate>({
    module_id: '',
    unit_test_coverage: 0,
    integration_test_coverage: 0,
    e2e_test_coverage: 0,
    lighthouse_score: 0,
    bundle_size_kb: 0,
    build_time_seconds: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadMetrics = async (params: MetricListParams) => {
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

  const loadModules = async () => {
    try {
      const res = await list_modules({ page_size: 100 });
      setModules(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  useEffect(() => {
    loadMetrics(filters);
  }, [filters]);

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_metric(createForm);
      setShowCreateModal(false);
      setCreateForm({ module_id: '', unit_test_coverage: 0, integration_test_coverage: 0, e2e_test_coverage: 0, lighthouse_score: 0, bundle_size_kb: 0, build_time_seconds: 0 });
      setToast('Metric recorded successfully');
      loadMetrics(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this metric record?')) return;
    try {
      await delete_metric(id);
      setToast('Metric deleted successfully');
      loadMetrics(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString();

  const coverageClass = (val: number, target: number) => val < target ? 'coverage-value warning' : 'coverage-value success';

  const columns: Column<Metric>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'unit_test_coverage', header: 'Unit Tests', render: (v) => <span className={coverageClass(Number(v), 80)}>{Number(v).toFixed(1)}%</span> },
    { key: 'integration_test_coverage', header: 'Integration', render: (v) => <span className={coverageClass(Number(v), 60)}>{Number(v).toFixed(1)}%</span> },
    { key: 'e2e_test_coverage', header: 'E2E', render: (v) => <span className="coverage-value">{Number(v).toFixed(1)}%</span> },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => <span className={Number(v) >= 90 ? 'coverage-value success' : 'coverage-value warning'}>{v}</span> },
    { key: 'bundle_size_kb', header: 'Bundle (KB)', render: (v) => <span className={Number(v) > 600 ? 'coverage-value warning' : 'coverage-value'}>{v}</span> },
    { key: 'build_time_seconds', header: 'Build (s)' },
    { key: 'recorded_at', header: 'Recorded', render: (v) => formatDate(String(v)) },
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Quality Metrics</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Record Metrics</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="filter-select" value={filters.module_id || ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Modules</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <DataTable
        data={metrics}
        columns={columns}
        loading={loading}
        emptyMessage="No metrics recorded"
        actions={(row) => (
          <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {metrics.length} of {total} records</div>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Metrics</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Module <span className="required">*</span></label>
                <select className="form-select" value={createForm.module_id} onChange={(e) => setCreateForm((f) => ({ ...f, module_id: e.target.value }))}>
                  <option value="">Select Module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Unit Test Coverage (%) <span className="required">*</span></label>
                <input type="number" className="form-input" min={0} max={100} step={0.1} value={createForm.unit_test_coverage} onChange={(e) => setCreateForm((f) => ({ ...f, unit_test_coverage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Integration Test Coverage (%) <span className="required">*</span></label>
                <input type="number" className="form-input" min={0} max={100} step={0.1} value={createForm.integration_test_coverage} onChange={(e) => setCreateForm((f) => ({ ...f, integration_test_coverage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">E2E Test Coverage (%) <span className="required">*</span></label>
                <input type="number" className="form-input" min={0} max={100} step={0.1} value={createForm.e2e_test_coverage} onChange={(e) => setCreateForm((f) => ({ ...f, e2e_test_coverage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score (0-100) <span className="required">*</span></label>
                <input type="number" className="form-input" min={0} max={100} value={createForm.lighthouse_score} onChange={(e) => setCreateForm((f) => ({ ...f, lighthouse_score: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Bundle Size (KB) <span className="required">*</span></label>
                <input type="number" className="form-input" min={0} value={createForm.bundle_size_kb} onChange={(e) => setCreateForm((f) => ({ ...f, bundle_size_kb: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Build Time (seconds) <span className="required">*</span></label>
                <input type="number" className="form-input" min={0} value={createForm.build_time_seconds} onChange={(e) => setCreateForm((f) => ({ ...f, build_time_seconds: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.module_id}>
                {submitting ? 'Recording...' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}