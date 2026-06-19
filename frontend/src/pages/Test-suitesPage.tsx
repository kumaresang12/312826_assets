import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_test_suites, create_test_suite, update_test_suite, delete_test_suite } from '../api-client';
import type { TestSuite, TestSuiteCreate, TestSuiteUpdate, TestSuiteListParams, TestSuiteStatus } from '../types';
import { TEST_SUITE_STATUS_OPTIONS } from '../types';
function formatDate(d: string): string {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string): string {
  switch (status) {
    case 'active': return 'pill-green';
    case 'archived': return 'pill-gray';
    case 'draft': return 'pill-yellow';
    default: return 'pill-gray';
  }
}
export default function TestSuitesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<TestSuite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestSuiteListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestSuite | null>(null);
  const [form, setForm] = useState<TestSuiteCreate>({ name: '', description: '', status: 'draft' });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: TestSuiteListParams) => {
    setLoading(true);
    try {
      const res = await list_test_suites({ ...params, page });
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
  const handleStatusFilter = (val: string) => {
    setPage(1);
    setFilters((f) => ({ ...f, status: val === '' ? undefined : val as TestSuiteStatus }));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', status: 'draft' });
    setShowModal(true);
  };
  const openEdit = (item: TestSuite) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', status: item.status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_test_suite(editItem.id, form as TestSuiteUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Test suite updated');
      } else {
        const created = await create_test_suite(form);
        setItems((prev) => [created, ...prev]);
        setToast('Test suite created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TestSuite) => {
    if (!window.confirm(`Delete test suite "${item.name}"? This will also delete all associated test cases.`)) return;
    try {
      await delete_test_suite(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Test suite deleted');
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
        <h1 className="page-title">Test Suites</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Suite</button>
      </div>
      <div className="filters">
        <input className="filter-input" type="text" placeholder="Search by name..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={(e) => handleStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {TEST_SUITE_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No test suites yet.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create your first test suite</button>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Status</th>
                    <th>Test Cases</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td><span className="link" onClick={() => navigate(`/test-cases?test_suite_id=${item.id}`)}>{item.name}</span></td>
                      <td><span className={`pill ${getStatusPill(item.status)}`}>{item.status}</span></td>
                      <td>{item.test_case_count}</td>
                      <td>{formatDate(item.created_at)}</td>
                      <td className="actions">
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
              <h2 className="modal-title">{editItem ? 'Edit Test Suite' : 'Create Test Suite'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={150} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} maxLength={1000} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TestSuiteStatus })}>
                  {TEST_SUITE_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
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