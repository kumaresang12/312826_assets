import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_test_executions, list_test_cases, create_test_execution, delete_test_execution } from '../api-client';
import type { TestExecution, TestExecutionCreate, TestExecutionListParams, TestCase, Result } from '../types';
import { RESULT_OPTIONS } from '../types';
function formatDate(d: string): string {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
function formatDuration(ms: number | null): string {
  if (ms === null) return '—';
  return (ms / 1000).toFixed(1) + 's';
}
function getResultPill(result: string): string {
  switch (result) {
    case 'passed': return 'pill-green';
    case 'failed': return 'pill-red';
    case 'blocked': return 'pill-orange';
    case 'skipped': return 'pill-gray';
    default: return 'pill-gray';
  }
}
export default function TestExecutionsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<TestExecution[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestExecutionListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestExecutionCreate>({ test_case_id: '', result: 'passed', executed_by: '', executed_at: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadTestCases = async () => {
      try {
        const res = await list_test_cases({ page_size: 100 });
        setTestCases(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadTestCases();
  }, []);
  const loadData = async (params: TestExecutionListParams) => {
    setLoading(true);
    try {
      const res = await list_test_executions({ ...params, page });
      setItems(res.items);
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
  }, [filters, page]);
  const openCreate = () => {
    const now = new Date();
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setForm({ test_case_id: testCases[0]?.id || '', result: 'passed', executed_by: '', executed_at: localIso, duration_ms: undefined, environment: '', notes: '' });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_test_execution({ ...form, executed_at: new Date(form.executed_at).toISOString() });
      setItems((prev) => [created, ...prev]);
      setShowModal(false);
      setToast('Execution recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TestExecution) => {
    if (!window.confirm(`Delete execution "${item.execution_number}"?`)) return;
    try {
      await delete_test_execution(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Execution deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Executions</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Execution</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.test_case_id || ''} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, test_case_id: e.target.value || undefined })); }}>
          <option value="">All Test Cases</option>
          {testCases.map((tc) => (<option key={tc.id} value={tc.id}>{tc.title}</option>))}
        </select>
        <select className="filter-select" value={filters.result || ''} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, result: e.target.value as Result || undefined })); }}>
          <option value="">All Results</option>
          {RESULT_OPTIONS.map((r) => (<option key={r} value={r}>{r}</option>))}
        </select>
        <input className="filter-input" type="date" placeholder="After" value={filters.executed_after || ''} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, executed_after: e.target.value || undefined })); }} />
        <input className="filter-input" type="date" placeholder="Before" value={filters.executed_before || ''} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, executed_before: e.target.value || undefined })); }} />
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No executions yet.</p>
            <button className="btn btn-primary" onClick={openCreate}>Record your first execution</button>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Execution #</th>
                    <th>Test Case</th>
                    <th>Result</th>
                    <th>Executed By</th>
                    <th>Duration</th>
                    <th>Executed At</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.execution_number}</td>
                      <td><span className="link" onClick={() => navigate(`/test-cases/${item.test_case_id}`)}>{item.test_case_title}</span></td>
                      <td><span className={`pill ${getResultPill(item.result)}`}>{item.result}</span></td>
                      <td>{item.executed_by}</td>
                      <td>{formatDuration(item.duration_ms)}</td>
                      <td>{formatDate(item.executed_at)}</td>
                      <td className="actions">
                        <button className="icon-btn danger" onClick={() => handleDelete(item)} title="Delete">🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Execution</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Test Case</label>
                <select className="form-select" value={form.test_case_id} onChange={(e) => setForm({ ...form, test_case_id: e.target.value })} required>
                  <option value="">Select a test case</option>
                  {testCases.map((tc) => (<option key={tc.id} value={tc.id}>{tc.title}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Result</label>
                <select className="form-select" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value as Result })}>
                  {RESULT_OPTIONS.map((r) => (<option key={r} value={r}>{r}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Executed By</label>
                <input className="form-input" type="text" value={form.executed_by} onChange={(e) => setForm({ ...form, executed_by: e.target.value })} required maxLength={100} />
              </div>
              <div className="form-group">
                <label className="form-label required">Executed At</label>
                <input className="form-input" type="datetime-local" value={form.executed_at} onChange={(e) => setForm({ ...form, executed_at: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (ms)</label>
                <input className="form-input" type="number" min="0" value={form.duration_ms ?? ''} onChange={(e) => setForm({ ...form, duration_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Environment</label>
                <input className="form-input" type="text" value={form.environment || ''} onChange={(e) => setForm({ ...form, environment: e.target.value || null })} maxLength={50} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} maxLength={2000} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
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