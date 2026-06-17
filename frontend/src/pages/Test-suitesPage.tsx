import { useEffect, useState } from 'react';
import { list_test_suites, create_test_suite, update_test_suite, delete_test_suite, list_components } from '../api-client';
import type { TestSuiteResponse, TestSuiteCreateRequest, TestSuiteUpdateRequest, TestSuiteListParams, ComponentResponse } from '../types';
import { TEST_SUITE_STATUS_OPTIONS, TEST_TYPE_OPTIONS, FRAMEWORK_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TestSuitesPage() {
  const [items, setItems] = useState<TestSuiteResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestSuiteListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestSuiteResponse | null>(null);
  const [form, setForm] = useState<TestSuiteCreateRequest>({ name: '', component_id: '', test_type: 'unit' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TestSuiteListParams) => {
    setLoading(true);
    try {
      const data = await list_test_suites(params);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const data = await list_components({ page_size: 100 });
      setComponents(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadComponents();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', component_id: components[0]?.id || '', test_type: 'unit' });
    setShowModal(true);
  };

  const openEdit = (item: TestSuiteResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      component_id: item.component_id,
      test_type: item.test_type,
      framework: item.framework,
      status: item.status,
      test_count: item.test_count,
      passing_count: item.passing_count,
      file_path: item.file_path
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updated = await update_test_suite(editItem.id, form as TestSuiteUpdateRequest);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Test suite updated');
      } else {
        const created = await create_test_suite(form);
        setItems([created, ...items]);
        setToast('Test suite created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test suite?')) return;
    try {
      await delete_test_suite(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Test suite deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TestSuiteResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'test_type', header: 'Type', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'framework', header: 'Framework', render: v => String(v).replace('_', '/') },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'test_count', header: 'Tests' },
    { key: 'passing_count', header: 'Passing' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Suite</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.component_id || ''}
          onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.test_type || ''}
          onChange={e => setFilters(f => ({ ...f, test_type: e.target.value as TestSuiteListParams['test_type'] || undefined, page: 1 }))}
        >
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as TestSuiteListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {TEST_SUITE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div style={{ color: 'var(--priority-critical)' }}>Error: {error}</div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="btn-icon delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-secondary"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
                <button
                  className="btn btn-secondary"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Test Suite' : 'Add Test Suite'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-control"
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select
                  className="form-control"
                  value={form.component_id}
                  onChange={e => setForm({ ...form, component_id: e.target.value })}
                  required
                >
                  <option value="">Select component...</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select
                  className="form-control"
                  value={form.test_type}
                  onChange={e => setForm({ ...form, test_type: e.target.value as TestSuiteCreateRequest['test_type'] })}
                  required
                >
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Framework</label>
                <select
                  className="form-control"
                  value={form.framework || 'jasmine_karma'}
                  onChange={e => setForm({ ...form, framework: e.target.value as TestSuiteCreateRequest['framework'] })}
                >
                  {FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f.replace('_', '/')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  value={form.status || 'not_started'}
                  onChange={e => setForm({ ...form, status: e.target.value as TestSuiteCreateRequest['status'] })}
                >
                  {TEST_SUITE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Count</label>
                <input
                  type="number"
                  className="form-control"
                  min="0"
                  value={form.test_count || 0}
                  onChange={e => setForm({ ...form, test_count: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Passing Count</label>
                <input
                  type="number"
                  className="form-control"
                  min="0"
                  value={form.passing_count || 0}
                  onChange={e => setForm({ ...form, passing_count: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">File Path</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.file_path || ''}
                  onChange={e => setForm({ ...form, file_path: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}