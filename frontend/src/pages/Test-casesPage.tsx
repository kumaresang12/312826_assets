import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_cases, create_test_case, update_test_case, delete_test_case, list_applications } from '../api-client';
import type { TestCaseResponse, TestCaseCreate, TestCaseUpdate, TestCaseListParams, TestType, TestResult, ApplicationResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestCasesPage() {
  const [searchParams] = useSearchParams();
  const initialResult = searchParams.get('result') as TestResult | null;
  const [items, setItems] = useState<TestCaseResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({ page: 1, page_size: 20, result: initialResult || undefined });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestCaseResponse | null>(null);
  const [form, setForm] = useState<TestCaseCreate>({ name: '', application_id: '', test_type: 'unit' });
  const [editForm, setEditForm] = useState<TestCaseUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadData = async (params: TestCaseListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_test_cases(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApps(res.items);
    } catch (e) { /* ignore */ }
  };
  useEffect(() => { loadApps(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_test_case(form);
      setShowModal(false);
      setForm({ name: '', application_id: '', test_type: 'unit' });
      setToast('Test case created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_test_case(editItem.id, editForm);
      setEditItem(null);
      setToast('Test case updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test case?')) return;
    try {
      await delete_test_case(id);
      setToast('Test case deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleInlineResult = async (item: TestCaseResponse, newResult: TestResult) => {
    try {
      await update_test_case(item.id, { result: newResult });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: TestCaseResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      test_type: item.test_type,
      result: item.result,
      preconditions: item.preconditions,
      test_steps: item.test_steps,
      expected_result: item.expected_result,
      actual_result: item.actual_result,
      executed_by: item.executed_by,
    });
  };
  const columns: Column<TestCaseResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'application_name', header: 'Application' },
    { key: 'test_type', header: 'Type', render: v => <span className="pill pill-pending">{String(v)}</span> },
    { key: 'result', header: 'Result', render: (v, row) => (
      <div className="inline-dropdown">
        <select className={`pill pill-${v}`} value={String(v)} onChange={e => handleInlineResult(row, e.target.value as TestResult)}>
          {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
    )},
    { key: 'executed_by', header: 'Executed By', render: v => v || '-' },
    { key: 'executed_at', header: 'Executed At', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Test Case</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search test cases..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.application_id || ''} onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={e => setFilters(f => ({ ...f, test_type: (e.target.value as TestType) || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.result || ''} onChange={e => setFilters(f => ({ ...f, result: (e.target.value as TestResult) || undefined, page: 1 }))}>
          <option value="">All Results</option>
          {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : items.length === 0 ? (
          <div className="empty-state">
            <p>No test cases found.</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Test Case</button>
          </div>
        ) : (
          <>
            <DataTable data={items} columns={columns} actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <select value={filters.page_size} onChange={e => setFilters(f => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Case</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Application</label>
              <select className="form-select" value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}>
                <option value="">Select application</option>
                {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Test Type</label>
              <select className="form-select" value={form.test_type} onChange={e => setForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Preconditions</label>
              <textarea className="form-textarea" value={form.preconditions || ''} onChange={e => setForm(f => ({ ...f, preconditions: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Test Steps</label>
              <textarea className="form-textarea" value={form.test_steps || ''} onChange={e => setForm(f => ({ ...f, test_steps: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Expected Result</label>
              <textarea className="form-textarea" value={form.expected_result || ''} onChange={e => setForm(f => ({ ...f, expected_result: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.name || !form.application_id}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Case</h2>
              <button className="icon-btn" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Test Type</label>
              <select className="form-select" value={editForm.test_type || ''} onChange={e => setEditForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Result</label>
              <select className="form-select" value={editForm.result || ''} onChange={e => setEditForm(f => ({ ...f, result: e.target.value as TestResult }))}>
                {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Preconditions</label>
              <textarea className="form-textarea" value={editForm.preconditions || ''} onChange={e => setEditForm(f => ({ ...f, preconditions: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Test Steps</label>
              <textarea className="form-textarea" value={editForm.test_steps || ''} onChange={e => setEditForm(f => ({ ...f, test_steps: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Expected Result</label>
              <textarea className="form-textarea" value={editForm.expected_result || ''} onChange={e => setEditForm(f => ({ ...f, expected_result: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Actual Result</label>
              <textarea className="form-textarea" value={editForm.actual_result || ''} onChange={e => setEditForm(f => ({ ...f, actual_result: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Executed By</label>
              <input className="form-input" value={editForm.executed_by || ''} onChange={e => setEditForm(f => ({ ...f, executed_by: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}