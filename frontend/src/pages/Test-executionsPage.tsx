import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_test_executions, create_test_execution, delete_test_execution, list_selenium_tests } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TestExecutionResponse, TestExecutionCreate, TestExecutionListParams, Browser, ExecutionMode, Result, SeleniumTestResponse } from '../types';
import { BROWSER_OPTIONS, EXECUTION_MODE_OPTIONS, RESULT_OPTIONS } from '../types';

const resultPillClass: Record<Result, string> = { passed: 'pill-green', failed: 'pill-red', skipped: 'pill-gray', error: 'pill-orange' };

export default function TestExecutionsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<TestExecutionResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TestExecutionListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TestExecutionCreate>({ selenium_test_id: '', browser: 'chrome', execution_mode: 'headless', result: 'passed' });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [seleniumTests, setSeleniumTests] = useState<SeleniumTestResponse[]>([]);

  const load = async (p: TestExecutionListParams) => {
    setLoading(true);
    try { const res = await list_test_executions(p); setData(res.items); setTotal(res.total); setPage(res.page); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };

  const loadSeleniumTests = async () => {
    try { const res = await list_selenium_tests({ page_size: 100 }); setSeleniumTests(res.items); }
    catch (e) { console.error(e); }
  };

  useEffect(() => { load(filters); loadSeleniumTests(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreate = () => { setForm({ selenium_test_id: '', browser: 'chrome', execution_mode: 'headless', result: 'passed' }); setModalOpen(true); };
  const handleSubmit = async () => {
    try {
      await create_test_execution(form);
      setModalOpen(false); load(filters); setToast({ msg: 'Execution recorded', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this execution?')) return;
    try { await delete_test_execution(id); load(filters); setToast({ msg: 'Execution deleted', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };

  const columns: Column<TestExecutionResponse>[] = [
    { key: 'selenium_test_name', header: 'Test' },
    { key: 'browser', header: 'Browser', render: v => <span className="pill pill-purple">{String(v)}</span> },
    { key: 'execution_mode', header: 'Mode', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'result', header: 'Result', render: v => <span className={`pill ${resultPillClass[v as Result]}`}>{String(v)}</span> },
    { key: 'duration_ms', header: 'Duration', render: v => v ? `${v}ms` : '-' },
    { key: 'executed_at', header: 'Executed', render: v => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/executions/${row.id}`)}>View</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Test Executions</h1><p className="page-subtitle">View test execution history</p></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Execution</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.browser || ''} onChange={e => setFilters({ ...filters, browser: e.target.value as Browser || undefined, page: 1 })}>
          <option value="">All Browsers</option>
          {BROWSER_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
        <select className="filter-select" value={filters.execution_mode || ''} onChange={e => setFilters({ ...filters, execution_mode: e.target.value as ExecutionMode || undefined, page: 1 })}>
          <option value="">All Modes</option>
          {EXECUTION_MODE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <select className="filter-select" value={filters.result || ''} onChange={e => setFilters({ ...filters, result: e.target.value as Result || undefined, page: 1 })}>
          <option value="">All Results</option>
          {RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <input className="filter-input" type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
        <input className="filter-input" type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
      </div>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No executions found" />
      {total > 0 && (
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Record Execution</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Selenium Test<span className="required">*</span></label><select className="form-select" value={form.selenium_test_id} onChange={e => setForm({ ...form, selenium_test_id: e.target.value })}><option value="">Select...</option>{seleniumTests.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Browser<span className="required">*</span></label><select className="form-select" value={form.browser} onChange={e => setForm({ ...form, browser: e.target.value as Browser })}>{BROWSER_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Mode<span className="required">*</span></label><select className="form-select" value={form.execution_mode} onChange={e => setForm({ ...form, execution_mode: e.target.value as ExecutionMode })}>{EXECUTION_MODE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Result<span className="required">*</span></label><select className="form-select" value={form.result} onChange={e => setForm({ ...form, result: e.target.value as Result })}>{RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Duration (ms)</label><input className="form-input" type="number" value={form.duration_ms || ''} onChange={e => setForm({ ...form, duration_ms: Number(e.target.value) || undefined })} /></div>
              <div className="form-group"><label className="form-label">Error Message</label><textarea className="form-textarea" value={form.error_message || ''} onChange={e => setForm({ ...form, error_message: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Stack Trace</label><textarea className="form-textarea code" value={form.stack_trace || ''} onChange={e => setForm({ ...form, stack_trace: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Screenshot URL</label><input className="form-input" value={form.screenshot_url || ''} onChange={e => setForm({ ...form, screenshot_url: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Logs</label><textarea className="form-textarea code" value={form.logs || ''} onChange={e => setForm({ ...form, logs: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>Record</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}