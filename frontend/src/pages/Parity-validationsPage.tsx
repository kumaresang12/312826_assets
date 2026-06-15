import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_parity_validations, list_test_cases, list_test_executions, create_parity_validation, delete_parity_validation } from '../api-client';
import type { ParityValidation, ParityValidationCreate, ParityValidationListParams, TestCase, TestExecution } from '../types';
import { PARITY_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ParityValidationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ParityValidation[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [playwrightExecs, setPlaywrightExecs] = useState<TestExecution[]>([]);
  const [seleniumExecs, setSeleniumExecs] = useState<TestExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ParityValidationListParams>({ test_case_id: undefined, parity_status: undefined, from_date: '', to_date: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ParityValidationCreate>({ test_case_id: '', playwright_execution_id: '', selenium_execution_id: '', mismatch_details: null, validated_by: '' });
  const loadData = async (p: ParityValidationListParams) => {
    setLoading(true);
    try { const res = await list_parity_validations({ ...p, page: p.page || 1 }); setItems(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => {
    loadData(filters);
    list_test_cases({ page_size: 100 }).then(r => setTestCases(r.items)).catch(() => {});
    list_test_executions({ framework: 'playwright', page_size: 100 }).then(r => setPlaywrightExecs(r.items)).catch(() => {});
    list_test_executions({ framework: 'selenium', page_size: 100 }).then(r => setSeleniumExecs(r.items)).catch(() => {});
  }, [filters]);
  const handleCreate = async () => { try { await create_parity_validation(form); setShowModal(false); setToast('Validation created'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_parity_validation(id); setToast('Validation deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const getTestCaseName = (id: string) => testCases.find(t => t.id === id)?.name || id.slice(0, 8);
  const columns: Column<ParityValidation>[] = [
    { key: 'test_case_id', header: 'Test Case', render: v => getTestCaseName(String(v)) },
    { key: 'parity_status', header: 'Parity Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status_match', header: 'Status Match', render: v => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'assertion_match', header: 'Assertion Match', render: v => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'duration_variance_percent', header: 'Duration Var %', render: v => `${Number(v).toFixed(1)}%` },
    { key: 'validated_at', header: 'Validated', render: v => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Parity Validations</h1><p className="page-subtitle">Compare Playwright vs Selenium results</p></div><button className="btn btn-primary" onClick={() => { setForm({ test_case_id: testCases[0]?.id || '', playwright_execution_id: '', selenium_execution_id: '', mismatch_details: null, validated_by: '' }); setShowModal(true); }}>+ Add Validation</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Test Case</label><select className="input" value={filters.test_case_id || ''} onChange={e => setFilters(f => ({ ...f, test_case_id: e.target.value || undefined, page: 1 }))}><option value="">All Test Cases</option>{testCases.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.parity_status || ''} onChange={e => setFilters(f => ({ ...f, parity_status: e.target.value as ParityValidationListParams['parity_status'] || undefined, page: 1 }))}><option value="">All</option>{PARITY_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">From</label><input type="date" className="input" value={filters.from_date || ''} onChange={e => setFilters(f => ({ ...f, from_date: e.target.value || undefined, page: 1 }))} /></div>
          <div className="filter-group"><label className="filter-label">To</label><input type="date" className="input" value={filters.to_date || ''} onChange={e => setFilters(f => ({ ...f, to_date: e.target.value || undefined, page: 1 }))} /></div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner" /></div> : error ? <p style={{ color: 'var(--error)' }}>{error}</p> : items.length === 0 ? (<div className="empty-state"><div className="empty-icon">⚖️</div><h3 className="empty-title">No Validations Found</h3><p className="empty-message">Create your first parity validation</p><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Validation</button></div>) : (
          <><DataTable data={items} columns={columns} onRowClick={r => navigate(`/parity/${r.id}`)} actions={row => (<><button className="btn-icon" onClick={e => { e.stopPropagation(); navigate(`/parity/${row.id}`); }} title="View">👁️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button></>)} /><div className="pagination"><span className="pagination-info">Showing {items.length} of {total}</span><div className="pagination-controls"><button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button><button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button></div></div></>
        )}
      </div>
      {showModal && (<div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">Create Parity Validation</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div><div className="modal-body">
        <div className="form-group"><label className="form-label required">Test Case</label><select className="form-input" value={form.test_case_id} onChange={e => setForm(f => ({ ...f, test_case_id: e.target.value }))}>{testCases.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Playwright Execution</label><select className="form-input" value={form.playwright_execution_id} onChange={e => setForm(f => ({ ...f, playwright_execution_id: e.target.value }))}><option value="">Select...</option>{playwrightExecs.filter(e => e.test_case_id === form.test_case_id).map(e => <option key={e.id} value={e.id}>{e.execution_number} - {e.status}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Selenium Execution</label><select className="form-input" value={form.selenium_execution_id} onChange={e => setForm(f => ({ ...f, selenium_execution_id: e.target.value }))}><option value="">Select...</option>{seleniumExecs.filter(e => e.test_case_id === form.test_case_id).map(e => <option key={e.id} value={e.id}>{e.execution_number} - {e.status}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Mismatch Details</label><textarea className="form-input" value={form.mismatch_details || ''} onChange={e => setForm(f => ({ ...f, mismatch_details: e.target.value || null }))} /></div>
        <div className="form-group"><label className="form-label required">Validated By</label><input className="form-input" value={form.validated_by} onChange={e => setForm(f => ({ ...f, validated_by: e.target.value }))} /></div>
      </div><div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div></div></div>)}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}