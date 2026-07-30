import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_test_suites, create_test_suite, update_test_suite, delete_test_suite } from '../api-client';
import { TestSuiteResponse, TestSuiteCreate, TestSuiteUpdate, TestSuiteListParams, PRIORITY_OPTIONS, SUITE_STATUS_OPTIONS, Priority, SuiteStatus } from '../types';
export default function TestSuitesPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<TestSuiteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestSuiteListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestSuiteResponse | null>(null);
  const [form, setForm] = useState<TestSuiteCreate>({ name: '', priority: 'P1', status: 'active', tags: [] });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TestSuiteListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_test_suites(params);
      setData(res.items);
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
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', priority: 'P1', status: 'active', tags: [] });
    setModalOpen(true);
  };
  const openEditModal = (item: TestSuiteResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', priority: item.priority, status: item.status, tags: item.tags });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditItem(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: TestSuiteUpdate = { ...form };
        const updated = await update_test_suite(editItem.id, updateData);
        setData((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setToast('Test suite updated successfully');
      } else {
        const created = await create_test_suite(form);
        setData((prev) => [created, ...prev]);
        setToast('Test suite created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: TestSuiteResponse) => {
    if (!window.confirm(`Delete "${item.name}"? This will also delete all associated test cases.`)) return;
    try {
      await delete_test_suite(item.id);
      setData((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Test suite deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleView = (item: TestSuiteResponse) => {
    navigate(`/test-suites/${item.id}`);
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<TestSuiteResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v)}`}>{String(v)}</span> },
    { key: 'test_case_count', header: 'Test Cases', render: (v) => String(v) },
    { key: 'tags', header: 'Tags', render: (v) => (Array.isArray(v) ? v.map((t) => <span key={t} className="tag">{t}</span>) : null) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Suite</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters((prev) => ({ ...prev, priority: (e.target.value as Priority) || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((prev) => ({ ...prev, status: (e.target.value as SuiteStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {SUITE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={data} columns={columns} loading={loading} onEdit={openEditModal} onDelete={handleDelete} onView={handleView} emptyMessage="No test suites found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {data.length} of {total} items</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Test Suite' : 'Create Test Suite'}</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={200} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={1000} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })} required>
                    {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'active'} onChange={(e) => setForm({ ...form, status: e.target.value as SuiteStatus })}>
                    {SUITE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tags (comma separated)</label>
                  <input type="text" className="form-input" value={(form.tags || []).join(', ')} onChange={(e) => setForm({ ...form, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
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