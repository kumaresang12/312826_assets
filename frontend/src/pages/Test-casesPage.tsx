import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_test_cases, list_test_suites, create_test_case, update_test_case, delete_test_case } from '../api-client';
import type { TestCase, TestCaseCreate, TestCaseUpdate, TestCaseListParams, TestSuite, Priority, TestType } from '../types';
import { PRIORITY_OPTIONS, TEST_TYPE_OPTIONS } from '../types';
function formatDate(d: string): string {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getPriorityPill(p: string): string {
  switch (p) {
    case 'critical': return 'pill-red';
    case 'high': return 'pill-orange';
    case 'medium': return 'pill-blue';
    case 'low': return 'pill-gray';
    default: return 'pill-gray';
  }
}
function getTypePill(t: string): string {
  switch (t) {
    case 'unit': return 'pill-purple';
    case 'integration': return 'pill-teal';
    case 'functional': return 'pill-blue';
    case 'performance': return 'pill-orange';
    case 'acceptance': return 'pill-green';
    default: return 'pill-gray';
  }
}
export default function TestCasesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSuiteId = searchParams.get('test_suite_id') || '';
  const [items, setItems] = useState<TestCase[]>([]);
  const [suites, setSuites] = useState<TestSuite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({ test_suite_id: initialSuiteId || undefined });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestCase | null>(null);
  const [form, setForm] = useState<TestCaseCreate>({ test_suite_id: '', title: '', steps: '', expected_result: '', priority: 'medium', test_type: 'functional' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadSuites = async () => {
      try {
        const res = await list_test_suites({ page_size: 100 });
        setSuites(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadSuites();
  }, []);
  const loadData = async (params: TestCaseListParams) => {
    setLoading(true);
    try {
      const res = await list_test_cases({ ...params, page });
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
  const handleSearch = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setPage(1);
      setFilters((f) => ({ ...f, search: val || undefined }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ test_suite_id: filters.test_suite_id || (suites[0]?.id || ''), title: '', steps: '', expected_result: '', priority: 'medium', test_type: 'functional', description: '', preconditions: '' });
    setShowModal(true);
  };
  const openEdit = (item: TestCase) => {
    setEditItem(item);
    setForm({ test_suite_id: item.test_suite_id, title: item.title, description: item.description || '', preconditions: item.preconditions || '', steps: item.steps, expected_result: item.expected_result, priority: item.priority, test_type: item.test_type });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_test_case(editItem.id, form as TestCaseUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Test case updated');
      } else {
        const created = await create_test_case(form);
        setItems((prev) => [created, ...prev]);
        setToast('Test case created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TestCase) => {
    if (!window.confirm(`Delete test case "${item.title}"?`)) return;
    try {
      await delete_test_case(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Test case deleted');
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
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Case</button>
      </div>
      <div className="filters">
        <input className="filter-input" type="text" placeholder="Search by title..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.test_suite_id || ''} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, test_suite_id: e.target.value || undefined })); }}>
          <option value="">All Test Suites</option>
          {suites.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, priority: e.target.value as Priority || undefined })); }}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => (<option key={p} value={p}>{p}</option>))}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, test_type: e.target.value as TestType || undefined })); }}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => (<option key={t} value={t}>{t}</option>))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No test cases yet.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create your first test case</button>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Test Case #</th>
                    <th>Title</th>
                    <th>Suite</th>
                    <th>Priority</th>
                    <th>Type</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.test_case_number}</td>
                      <td>{item.title}</td>
                      <td>{item.test_suite_name}</td>
                      <td><span className={`pill ${getPriorityPill(item.priority)}`}>{item.priority}</span></td>
                      <td><span className={`pill ${getTypePill(item.test_type)}`}>{item.test_type}</span></td>
                      <td>{formatDate(item.created_at)}</td>
                      <td className="actions">
                        <button className="icon-btn" onClick={() => navigate(`/test-cases/${item.id}`)} title="View">👁️</button>
                        <button className="icon-btn" onClick={() => openEdit(item)} title="Edit">✏️</button>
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
              <h2 className="modal-title">{editItem ? 'Edit Test Case' : 'Create Test Case'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Test Suite</label>
                <select className="form-select" value={form.test_suite_id} onChange={(e) => setForm({ ...form, test_suite_id: e.target.value })} required>
                  <option value="">Select a suite</option>
                  {suites.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={200} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} maxLength={2000} />
              </div>
              <div className="form-group">
                <label className="form-label">Preconditions</label>
                <textarea className="form-textarea" value={form.preconditions || ''} onChange={(e) => setForm({ ...form, preconditions: e.target.value || null })} maxLength={1000} />
              </div>
              <div className="form-group">
                <label className="form-label required">Steps</label>
                <textarea className="form-textarea" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} required maxLength={5000} style={{ minHeight: '100px' }} />
              </div>
              <div className="form-group">
                <label className="form-label required">Expected Result</label>
                <textarea className="form-textarea" value={form.expected_result} onChange={(e) => setForm({ ...form, expected_result: e.target.value })} required maxLength={2000} />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map((p) => (<option key={p} value={p}>{p}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => (<option key={t} value={t}>{t}</option>))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}