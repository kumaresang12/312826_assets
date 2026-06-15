import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_test_executions, list_test_cases, create_test_execution, delete_test_execution } from '../api-client';
import type { TestExecution, TestExecutionCreate, TestExecutionListParams, TestCase } from '../types';
import { FRAMEWORK_OPTIONS, EXECUTION_STATUS_OPTIONS, BROWSER_OPTIONS, EXECUTION_MODE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<TestExecution[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TestExecutionListParams>({ test_case_id: undefined, framework: undefined, status: undefined, browser: undefined, from_date: '', to_date: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestExecutionCreate>({ test_case_id: '', framework: 'playwright', status: 'passed', browser: 'chrome', browser_version: '', execution_mode: 'headless', duration_ms: 0, assertion_results: 0, error_message: null, stack_trace: null, screenshot_path: null, executed_at: new Date().toISOString().slice(0, 16), executed_by: '' });
  const loadData = async (p: TestExecutionListParams) => {
    setLoading(true);
    try { const res = await list_test_executions({ ...p, page: p.page || 1 }); setItems(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); list_test_cases({ page_size: 100 }).then(r => setTestCases(r.items)).catch(() => {}); }, [filters]);
  const handleCreate = async () => { try { await create_test_execution({ ...form, executed_at: new Date(form.executed_at).toISOString() }); setShowModal(false); setForm({ test_case_id: testCases[0]?.id || '', framework: 'playwright', status: 'passed', browser: 'chrome', browser_version: '', execution_mode: 'headless', duration_ms: 0, assertion_results: 0, error_message: null, stack_trace: null, screenshot_path: null, executed_at: new Date().toISOString().slice(0, 16), executed_by: '' }); setToast('Execution recorded'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_test_execution(id); setToast('Execution deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const getTestCaseName = (id: string) => testCases.find(t => t.id === id)?.name || id.slice(0, 8);
  const columns: Column<TestExecution>[] = [
    { key: 'execution_number', header: 'Execution #' },
    { key: 'test_case_id', header: 'Test Case', render: v => getTestCaseName(String(v)) },
    { key: 'framework', header: 'Framework', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'browser', header: 'Browser' },
    { key: 'duration_ms', header: 'Duration', render: v => `${Number(v)}ms` },
    { key: 'executed_at', header: 'Executed', render: v => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Test Executions</h1><p className="page-subtitle">Track test execution results</p></div><button className="btn btn-primary" onClick={() => { setForm({ test_case_id: testCases[0]?.id || '', framework: 'playwright', status: 'passed', browser: 'chrome', browser_version: '', execution_mode: 'headless', duration_ms: 0, assertion_results: 0, error_message: null, stack_trace: null, screenshot_path: null, executed_at: new Date().toISOString().slice(0, 16), executed_by: '' }); setShowModal(true); }}>+ Record Execution</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Test Case</label><select className="input" value={filters.test_case_id || ''} onChange={e => setFilters(f => ({ ...f, test_case_id: e.target.value || undefined, page: 1 }))}><option value="">All Test Cases</option>{testCases.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Framework</label><select className="input" value={filters.framework || ''} onChange={e => setFilters(f => ({ ...f, framework: e.target.value as TestExecutionListParams['framework'] || undefined, page: 1 }))}><option value="">All</option>{FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TestExecutionListParams['status'] || undefined, page: 1 }))}><option value="">All</option>{EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Browser</label><select className="input" value={filters.browser || ''} onChange={e => setFilters(f => ({ ...f, browser: e.target.value as TestExecutionListParams['browser'] || undefined, page: 1 }))}><option value="">All</option>{BROWSER_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">From Date</label><input type="date" className="input" value={filters.from_date || ''} onChange={e => setFilters(f => ({ ...f, from_date: e.target.value || undefined, page: 1 }))} /></div>
          <div className="filter-group"><label className="filter-label">To Date</label><input type="date" className="input" value={filters.to_date || ''} onChange={e => setFilters(f => ({ ...f, to_date: e.target.value || undefined, page: 1 }))} /></div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner" /></div> : error ? <p style={{ color: 'var(--error)' }}>{error}</p> : items.length === 0 ? (<div className="empty-state"><div className="empty-icon">▶️</div><h3 className="empty-title">No Executions Found</h3><p className="empty-message">Record your first execution</p><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Execution</button></div>) : (
          <><DataTable data={items} columns={columns} onRowClick={r => navigate(`/executions/${r.id}`)} actions={row => (<><button className="btn-icon" onClick={e => { e.stopPropagation(); navigate(`/executions/${row.id}`); }} title="View">👁️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button></>)} /><div className="pagination"><span className="pagination-info">Showing {items.length} of {total}</span><div className="pagination-controls"><button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button><button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button></div></div></>
        )}
      </div>
      {showModal && (<div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">Record Test Execution</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div><div className="modal-body">
        <div className="form-group"><label className="form-label required">Test Case</label><select className="form-input" value={form.test_case_id} onChange={e => setForm(f => ({ ...f, test_case_id: e.target.value }))}>{testCases.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Framework</label><select className="form-input" value={form.framework} onChange={e => setForm(f => ({ ...f, framework: e.target.value as typeof form.framework }))}>{FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Status</label><select className="form-input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof form.status }))}>{EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Browser</label><select className="form-input" value={form.browser} onChange={e => setForm(f => ({ ...f, browser: e.target.value as typeof form.browser }))}>{BROWSER_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Browser Version</label><input className="form-input" value={form.browser_version || ''} onChange={e => setForm(f => ({ ...f, browser_version: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Execution Mode</label><select className="form-input" value={form.execution_mode} onChange={e => setForm(f => ({ ...f, execution_mode: e.target.value as typeof form.execution_mode }))}>{EXECUTION_MODE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Duration (ms)</label><input type="number" className="form-input" value={form.duration_ms} onChange={e => setForm(f => ({ ...f, duration_ms: Number(e.target.value) }))} /></div>
        <div className="form-group"><label className="form-label required">Assertion Results</label><input type="number" className="form-input" value={form.assertion_results} onChange={e => setForm(f => ({ ...f, assertion_results: Number(e.target.value) }))} /></div>
        <div className="form-group"><label className="form-label">Error Message</label><textarea className="form-input" value={form.error_message || ''} onChange={e => setForm(f => ({ ...f, error_message: e.target.value || null }))} /></div>
        <div className="form-group"><label className="form-label required">Executed At</label><input type="datetime-local" className="form-input" value={form.executed_at} onChange={e => setForm(f => ({ ...f, executed_at: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Executed By</label><input className="form-input" value={form.executed_by} onChange={e => setForm(f => ({ ...f, executed_by: e.target.value }))} /></div>
      </div><div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div></div></div>)}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}