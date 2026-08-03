import { useEffect, useState } from 'react';
import { list_test_results, list_modules, create_test_result, delete_test_result } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ModuleResponse, TestType } from '../types';
import { TEST_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestResultsPage() {
  const [results, setResults] = useState<TestResultResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TestResultListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({ module_id: '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadResults = async (params: TestResultListParams) => {
    setLoading(true);
    try {
      const data = await list_test_results(params);
      setResults(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadModules();
  }, []);
  useEffect(() => {
    loadResults(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_test_result(form);
      setShowModal(false);
      setForm({ module_id: '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0 });
      setToast('Test result recorded');
      loadResults(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (result: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(result.id);
      setToast('Test result deleted');
      loadResults(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestResultResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'test_type', header: 'Type', render: (v) => String(v).toUpperCase() },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed', render: (v) => <span className="check-icon">{v}</span> },
    { key: 'failed_tests', header: 'Failed', render: (v) => <span className="x-icon">{v}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => v ?? '-' },
    { key: 'passed', header: 'Result', render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'run_date', header: 'Run Date', render: (v) => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Test</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="filter-select" value={filters.module_id || ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select className="filter-select" value={filters.test_type || ''} onChange={(e) => setFilters((f) => ({ ...f, test_type: e.target.value as TestType || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={(e) => setFilters((f) => ({ ...f, passed: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : results.length === 0 ? (
          <div className="empty-state">No test results recorded</div>
        ) : (
          <>
            <DataTable<TestResultResponse> data={results} columns={columns} actions={(row) => (
              <div className="actions">
                <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {results.length} of {total} results</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Prev</button>
                <span style={{ padding: '0 1rem', lineHeight: '2.25rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Result</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })}>
                  <option value="">Select module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Total Tests</label>
                <input type="number" className="form-input" min={0} value={form.total_tests} onChange={(e) => setForm({ ...form, total_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Passed Tests</label>
                <input type="number" className="form-input" min={0} value={form.passed_tests} onChange={(e) => setForm({ ...form, passed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Failed Tests</label>
                <input type="number" className="form-input" min={0} value={form.failed_tests} onChange={(e) => setForm({ ...form, failed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input type="number" className="form-input" min={0} max={100} value={form.coverage_percent ?? ''} onChange={(e) => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input type="number" className="form-input" min={0} max={100} value={form.lighthouse_score ?? ''} onChange={(e) => setForm({ ...form, lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bundle Size (KB)</label>
                <input type="number" className="form-input" min={0} value={form.bundle_size_kb ?? ''} onChange={(e) => setForm({ ...form, bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.module_id}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}