import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_results, create_test_result, delete_test_result, list_components } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ComponentResponse, TestType, TestStatus } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getTestStatusPillClass(status: TestStatus): string {
  switch (status) {
    case 'passed': return 'pill pill-green';
    case 'failed': return 'pill pill-red';
    case 'skipped': return 'pill pill-gray';
    default: return 'pill pill-gray';
  }
}
export default function TestResultsPage() {
  const [searchParams] = useSearchParams();
  const [testResults, setTestResults] = useState<TestResultResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({ status: searchParams.get('status') as TestStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({ component_id: '', test_type: 'unit', status: 'passed', executed_at: new Date().toISOString().slice(0, 16) });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    try {
      const [results, comps] = await Promise.all([
        list_test_results({ ...params, page, page_size: 20 }),
        list_components({ page_size: 100 }),
      ]);
      setTestResults(results.items);
      setTotalPages(results.total_pages);
      setComponents(comps.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setForm({ component_id: '', test_type: 'unit', status: 'passed', executed_at: new Date().toISOString().slice(0, 16) });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_test_result({ ...form, executed_at: new Date(form.executed_at).toISOString() });
      setTestResults((t) => [created, ...t]);
      setShowModal(false);
      setToast('Test result added successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (test: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(test.id);
      setTestResults((t) => t.filter((x) => x.id !== test.id));
      setToast('Test result deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestResultResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (v, row) => <span className={getTestStatusPillClass(row.status)}>{String(v)}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '—' },
    { key: 'duration_ms', header: 'Duration', render: (v) => v !== null ? `${v}ms` : '—' },
    { key: 'executed_at', header: 'Executed', render: (v) => new Date(String(v)).toLocaleString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Result</button>
      </div>
      <div className="filters">
        <select className="filter-input" value={filters.component_id || ''} onChange={(e) => { setFilters((f) => ({ ...f, component_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-input" value={filters.test_type || ''} onChange={(e) => { setFilters((f) => ({ ...f, test_type: e.target.value as TestType || undefined })); setPage(1); }}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value as TestStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {error && <div className="empty-state"><p>Error: {error}</p></div>}
        <DataTable
          data={testResults}
          columns={columns}
          loading={loading}
          emptyMessage="No test results found."
        />
        {testResults.length > 0 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Result</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Component *</label>
                <select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })} required>
                  <option value="">Select Component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Type *</label>
                <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TestStatus })}>
                  {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Executed At *</label>
                <input className="form-input" type="datetime-local" value={form.executed_at} onChange={(e) => setForm({ ...form, executed_at: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (ms)</label>
                <input className="form-input" type="number" min="0" value={form.duration_ms || ''} onChange={(e) => setForm({ ...form, duration_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input className="form-input" type="number" min="0" max="100" value={form.coverage_percent || ''} onChange={(e) => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Message</label>
                <textarea className="form-textarea" value={form.error_message || ''} onChange={(e) => setForm({ ...form, error_message: e.target.value })} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}