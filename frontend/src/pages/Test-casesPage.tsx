import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { get_test_cases, get_test_case, create_test_case, update_test_case, delete_test_case } from '../api-client';
import type { TestCase, TestCaseCreate, TestCaseUpdate, TestCaseListParams } from '../types';
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestCasesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TestCase[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<TestCase | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestCase | null>(null);
  const [form, setForm] = useState<TestCaseCreate>({ name: '', category: 'authentication', priority: 'p1' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({
    search: searchParams.get('search') || '',
    category: (searchParams.get('category') as TestCaseListParams['category']) || undefined,
    migration_status: (searchParams.get('migration_status') as TestCaseListParams['migration_status']) || undefined,
    priority: (searchParams.get('priority') as TestCaseListParams['priority']) || undefined,
  });
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await get_test_cases({ ...filters, page: p, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (itemId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_test_case(itemId);
      setDetail(data);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setDetailLoading(false);
    }
  };
  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { if (id) { loadDetail(id); } else { setDetail(null); } }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_test_case(form);
      showToast('success', 'Test case created');
      setModalOpen(false);
      setForm({ name: '', category: 'authentication', priority: 'p1' });
      loadData(1);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      const updateData: TestCaseUpdate = { ...form };
      await update_test_case(editItem.id, updateData);
      showToast('success', 'Test case updated');
      setModalOpen(false);
      setEditItem(null);
      loadData();
      if (id === editItem.id) loadDetail(id);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TestCase) => {
    if (!window.confirm(`Delete test case "${item.name}"?`)) return;
    try {
      await delete_test_case(item.id);
      showToast('success', 'Test case deleted');
      loadData();
      if (id === item.id) navigate('/test-cases');
    } catch (e) {
      showToast('error', (e as Error).message);
    }
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', category: 'authentication', priority: 'p1', migration_status: 'pending' });
    setModalOpen(true);
  };
  const openEdit = (item: TestCase) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      category: item.category,
      priority: item.priority,
      migration_status: item.migration_status,
      playwright_file_path: item.playwright_file_path,
      selenium_file_path: item.selenium_file_path,
      assigned_to: item.assigned_to,
      estimated_effort_hours: item.estimated_effort_hours,
      notes: item.notes,
    });
    setModalOpen(true);
  };
  const columns: Column<TestCase>[] = [
    { key: 'test_id', header: 'Test ID' },
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'category', header: 'Category', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'migration_status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => navigate(`/test-cases/${row.id}`)} title="View">👁</button>
          <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑</button>
        </div>
      )
    },
  ];
  if (id && detail) {
    return (
      <div className="detail-page">
        {detailLoading ? (
          <div className="loading-skeleton" style={{ height: '400px' }} />
        ) : (
          <>
            <div className="detail-header">
              <div>
                <div className="detail-title">{detail.name}</div>
                <div className="detail-meta">
                  <span className={`pill pill-${detail.priority}`}>{detail.priority.toUpperCase()}</span>
                  <span className={`pill pill-${detail.migration_status}`}>{detail.migration_status.replace('_', ' ')}</span>
                  <span className={`pill pill-${detail.category}`}>{detail.category.replace('_', ' ')}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" onClick={() => navigate('/test-cases')}>← Back</button>
                <button className="btn btn-primary" onClick={() => openEdit(detail)}>Edit</button>
              </div>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="detail-section">
                  <div className="detail-section-title">Details</div>
                  <div className="detail-grid">
                    <div className="detail-item"><label>Test ID</label><div className="detail-item-value">{detail.test_id}</div></div>
                    <div className="detail-item"><label>Assigned To</label><div className="detail-item-value">{detail.assigned_to || '-'}</div></div>
                    <div className="detail-item"><label>Est. Effort (hrs)</label><div className="detail-item-value">{detail.estimated_effort_hours ?? '-'}</div></div>
                    <div className="detail-item"><label>Actual Effort (hrs)</label><div className="detail-item-value">{detail.actual_effort_hours ?? '-'}</div></div>
                    <div className="detail-item"><label>Playwright Path</label><div className="detail-item-value">{detail.playwright_file_path || '-'}</div></div>
                    <div className="detail-item"><label>Selenium Path</label><div className="detail-item-value">{detail.selenium_file_path || '-'}</div></div>
                    <div className="detail-item"><label>Created</label><div className="detail-item-value">{new Date(detail.created_at).toLocaleString()}</div></div>
                    <div className="detail-item"><label>Updated</label><div className="detail-item-value">{new Date(detail.updated_at).toLocaleString()}</div></div>
                  </div>
                </div>
                {detail.description && (
                  <div className="detail-section">
                    <div className="detail-section-title">Description</div>
                    <div className="detail-content">{detail.description}</div>
                  </div>
                )}
                {detail.notes && (
                  <div className="detail-section">
                    <div className="detail-section-title">Notes</div>
                    <div className="detail-content">{detail.notes}</div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
        {modalOpen && (
          <div className="modal-overlay" onClick={() => setModalOpen(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{editItem ? 'Edit Test Case' : 'Add Test Case'}</h3>
                <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>Name <span className="required">*</span></label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Category <span className="required">*</span></label>
                    <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as typeof form.category })}>
                      {CATEGORY_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Priority <span className="required">*</span></label>
                    <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as typeof form.priority })}>
                      {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o.toUpperCase()}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Migration Status</label>
                  <select className="form-select" value={form.migration_status || 'pending'} onChange={e => setForm({ ...form, migration_status: e.target.value as typeof form.migration_status })}>
                    {MIGRATION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Playwright File Path</label>
                    <input className="form-input" value={form.playwright_file_path || ''} onChange={e => setForm({ ...form, playwright_file_path: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Selenium File Path</label>
                    <input className="form-input" value={form.selenium_file_path || ''} onChange={e => setForm({ ...form, selenium_file_path: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Assigned To</label>
                    <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Estimated Effort (hrs)</label>
                    <input className="form-input" type="number" min="0" step="0.5" value={form.estimated_effort_hours || ''} onChange={e => setForm({ ...form, estimated_effort_hours: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={saving || !form.name}>
                  {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Test Cases</h1>
          <p className="page-subtitle">{total} test cases found</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Case</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="form-input" placeholder="Search tests..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select className="form-select" value={filters.category || ''} onChange={e => setFilters({ ...filters, category: e.target.value as typeof filters.category || undefined })}>
            <option value="">All</option>
            {CATEGORY_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="form-select" value={filters.migration_status || ''} onChange={e => setFilters({ ...filters, migration_status: e.target.value as typeof filters.migration_status || undefined })}>
            <option value="">All</option>
            {MIGRATION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="form-select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as typeof filters.priority || undefined })}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters({ search: '', category: undefined, migration_status: undefined, priority: undefined })}>Clear</button>
        </div>
      </div>
      <DataTable data={items} columns={columns} loading={loading} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => loadData(page - 1)} disabled={page <= 1}>Prev</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const p = i + 1;
              return <button key={p} className={`pagination-btn ${page === p ? 'active' : ''}`} onClick={() => loadData(p)}>{p}</button>;
            })}
            <button className="pagination-btn" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Test Case' : 'Add Test Case'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category <span className="required">*</span></label>
                  <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as typeof form.category })}>
                    {CATEGORY_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority <span className="required">*</span></label>
                  <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as typeof form.priority })}>
                    {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Migration Status</label>
                <select className="form-select" value={form.migration_status || 'pending'} onChange={e => setForm({ ...form, migration_status: e.target.value as typeof form.migration_status })}>
                  {MIGRATION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Playwright File Path</label>
                  <input className="form-input" value={form.playwright_file_path || ''} onChange={e => setForm({ ...form, playwright_file_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Selenium File Path</label>
                  <input className="form-input" value={form.selenium_file_path || ''} onChange={e => setForm({ ...form, selenium_file_path: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Assigned To</label>
                  <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Estimated Effort (hrs)</label>
                  <input className="form-input" type="number" min="0" step="0.5" value={form.estimated_effort_hours || ''} onChange={e => setForm({ ...form, estimated_effort_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={saving || !form.name}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}