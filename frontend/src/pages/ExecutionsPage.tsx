import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_executions, list_test_suites, list_environments, create_execution } from '../api-client';
import { ExecutionResponse, ExecutionCreate, ExecutionListParams, TestSuiteResponse, EnvironmentResponse, EXECUTION_STATUS_OPTIONS, ENVIRONMENT_TYPE_OPTIONS, ExecutionStatus, EnvironmentType } from '../types';
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ExecutionResponse[]>([]);
  const [suites, setSuites] = useState<TestSuiteResponse[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ExecutionCreate>({ test_suite_id: '', environment_id: '', parallel_threads: 1, fail_fast: false });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [suitesRes, envsRes] = await Promise.all([list_test_suites({ page_size: 100, status: 'active' }), list_environments({ page_size: 100, is_active: true })]);
        setSuites(suitesRes.items);
        setEnvironments(envsRes.items);
      } catch { /* ignore */ }
    };
    loadOptions();
  }, []);
  const loadData = async (params: ExecutionListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_executions(params);
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const openCreateModal = () => {
    setForm({ test_suite_id: suites[0]?.id || '', environment_id: environments[0]?.id || '', parallel_threads: 1, fail_fast: false });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await create_execution(form);
      setData((prev) => [created, ...prev]);
      setModalOpen(false);
      setToast('Test execution started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleView = (item: ExecutionResponse) => {
    navigate(`/executions/${item.id}`);
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<ExecutionResponse>[] = [
    { key: 'execution_number', header: 'Execution #' },
    { key: 'test_suite_name', header: 'Test Suite' },
    { key: 'environment_name', header: 'Environment' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v)}`}>{String(v)}</span> },
    { key: 'total_tests', header: 'Total', render: (v) => String(v) },
    { key: 'passed_tests', header: 'Passed', render: (v) => <span style={{ color: 'var(--color-success)' }}>{String(v)}</span> },
    { key: 'failed_tests', header: 'Failed', render: (v) => <span style={{ color: Number(v) > 0 ? 'var(--color-danger)' : 'inherit' }}>{String(v)}</span> },
    { key: 'duration_seconds', header: 'Duration', render: (v) => v !== null ? `${Number(v).toFixed(1)}s` : '-' },
    { key: 'started_at', header: 'Started', render: (v) => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Executions</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Run Tests</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <select className="filter-select" value={filters.test_suite_id || ''} onChange={(e) => setFilters((prev) => ({ ...prev, test_suite_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Suites</option>
          {suites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="filter-select" value={filters.environment || ''} onChange={(e) => setFilters((prev) => ({ ...prev, environment: (e.target.value as EnvironmentType) || undefined, page: 1 }))}>
          <option value="">All Environments</option>
          {ENVIRONMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((prev) => ({ ...prev, status: (e.target.value as ExecutionStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {EXECUTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={data} columns={columns} loading={loading} onView={handleView} emptyMessage="No executions found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {data.length} of {total} items</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Run Tests</h2><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Test Suite</label><select className="form-select" value={form.test_suite_id} onChange={(e) => setForm({ ...form, test_suite_id: e.target.value })} required>{suites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Environment</label><select className="form-select" value={form.environment_id} onChange={(e) => setForm({ ...form, environment_id: e.target.value })} required>{environments.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.environment_type})</option>)}</select></div>
                <div className="form-group"><label className="form-label">Parallel Threads</label><input type="number" className="form-input" value={form.parallel_threads || 1} onChange={(e) => setForm({ ...form, parallel_threads: Number(e.target.value) })} min={1} max={10} /></div>
                <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.fail_fast || false} onChange={(e) => setForm({ ...form, fail_fast: e.target.checked })} /><span>Fail Fast (stop on first failure)</span></label></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Starting...' : 'Run Tests'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}