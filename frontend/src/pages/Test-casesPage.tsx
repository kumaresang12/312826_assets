import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_cases, create_test_case, update_test_case, delete_test_case, list_modules } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { TEST_TYPE_OPTIONS, TEST_CASE_STATUS_OPTIONS } from '../types';
import type { TestCaseResponse, TestCaseCreate, TestCaseUpdate, TestCaseListParams, TestType, TestCaseStatus, ModuleResponse } from '../types';
const typeColors: Record<TestType, string> = { regression: 'pill-purple', smoke: 'pill-blue', integration: 'pill-teal', e2e: 'pill-indigo' };
const statusColors: Record<TestCaseStatus, string> = { draft: 'pill-gray', active: 'pill-green', deprecated: 'pill-red' };
export default function TestCasesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestCaseResponse | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({
    search: searchParams.get('search') || '',
    module_id: searchParams.get('module_id') || undefined,
    test_type: (searchParams.get('test_type') as TestType) || undefined,
    status: (searchParams.get('status') as TestCaseStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<TestCaseCreate>({ title: '', test_type: 'regression', steps: '', status: 'draft' });
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TestCaseListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [tcRes, modRes] = await Promise.all([list_test_cases(params), list_modules({ page_size: 100 })]);
      setTestCases(tcRes.items);
      setTotal(tcRes.total);
      setPage(tcRes.page);
      setTotalPages(tcRes.total_pages);
      setModules(modRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof TestCaseListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set(key, value);
    else newParams.delete(key);
    setSearchParams(newParams);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', test_type: 'regression', steps: '', status: 'draft' });
    setModalOpen(true);
  };
  const openEdit = (item: TestCaseResponse) => {
    setEditItem(item);
    setForm({ title: item.title, description: item.description, module_id: item.module_id, test_type: item.test_type, preconditions: item.preconditions, steps: item.steps, expected_result: item.expected_result, status: item.status });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_test_case(editItem.id, form as TestCaseUpdate);
        setTestCases((m) => m.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Test case updated');
      } else {
        const created = await create_test_case(form);
        setTestCases((m) => [created, ...m]);
        setTotal((t) => t + 1);
        setToast('Test case created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test case?')) return;
    try {
      await delete_test_case(id);
      setTestCases((m) => m.filter((x) => x.id !== id));
      setTotal((t) => t - 1);
      setToast('Test case deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestCaseResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module', render: (v) => v || '-' },
    { key: 'test_type', header: 'Type', render: (v) => <span className={`pill ${typeColors[v as TestType]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as TestCaseStatus]}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Case</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.module_id || ''} onChange={(e) => handleFilterChange('module_id', e.target.value)}>
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={(e) => handleFilterChange('test_type', e.target.value)}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {TEST_CASE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DataTable data={testCases} columns={columns} keyField="id" loading={loading} emptyMessage="No test cases found. Create your first test case!" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {testCases.length} of {total}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Test Case' : 'Create Test Case'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Module</label>
                  <select className="form-select" value={form.module_id || ''} onChange={(e) => setForm({ ...form, module_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Type <span className="required">*</span></label>
                  <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })} required>
                    {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Preconditions</label>
                  <textarea className="form-textarea" value={form.preconditions || ''} onChange={(e) => setForm({ ...form, preconditions: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Steps <span className="required">*</span></label>
                  <textarea className="form-textarea" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Result</label>
                  <textarea className="form-textarea" value={form.expected_result || ''} onChange={(e) => setForm({ ...form, expected_result: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'draft'} onChange={(e) => setForm({ ...form, status: e.target.value as TestCaseStatus })}>
                    {TEST_CASE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}