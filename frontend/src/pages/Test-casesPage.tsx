import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_test_cases, create_test_case, update_test_case, delete_test_case } from '../api-client';
import type { TestCase, TestCaseCreate, TestCaseUpdate, TestCaseListParams } from '../types';
import { CATEGORY_OPTIONS, MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestCasesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TestCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TestCaseListParams>({
    search: '',
    category: searchParams.get('category') as TestCaseListParams['category'] || undefined,
    migration_status: searchParams.get('migration_status') as TestCaseListParams['migration_status'] || undefined,
    priority: searchParams.get('priority') as TestCaseListParams['priority'] || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestCase | null>(null);
  const [form, setForm] = useState<TestCaseCreate>({ name: '', category: 'login_authentication', priority: 'p2', playwright_file_path: '', assertion_count: 0, description: '', tags: [], notes: null });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  const loadData = async (p: TestCaseListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_test_cases({ ...p, page: p.page || 1 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_test_case(form);
      setShowModal(false);
      setForm({ name: '', category: 'login_authentication', priority: 'p2', playwright_file_path: '', assertion_count: 0, description: '', tags: [], notes: null });
      setToast('Test case created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: TestCaseUpdate = { name: form.name, description: form.description, category: form.category, priority: form.priority, assertion_count: form.assertion_count, tags: form.tags, notes: form.notes };
      await update_test_case(editItem.id, updateData);
      setShowModal(false);
      setEditItem(null);
      setToast('Test case updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure?')) return;
    try { await delete_test_case(id); setToast('Test case deleted'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (item: TestCase, newStatus: TestCaseListParams['migration_status']) => {
    try {
      await update_test_case(item.id, { migration_status: newStatus });
      setDropdownOpen(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: TestCase) => {
    setEditItem(item);
    setForm({ name: item.name, category: item.category, priority: item.priority, playwright_file_path: item.playwright_file_path, assertion_count: item.assertion_count, description: item.description, tags: item.tags, notes: item.notes });
    setShowModal(true);
  };
  const columns: Column<TestCase>[] = [
    { key: 'test_id', header: 'Test ID' },
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'migration_status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill pill-${String(v).replace('_', '-')}`} onClick={e => { e.stopPropagation(); setDropdownOpen(dropdownOpen === row.id ? null : row.id); }}>{String(v).replace(/_/g, ' ')}</span>
        {dropdownOpen === row.id && (
          <div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>
            {MIGRATION_STATUS_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace(/_/g, ' ')}</div>)}
          </div>
        )}
      </div>
    )},
    { key: 'assertion_count', header: 'Assertions' },
    { key: 'updated_at', header: 'Updated', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div onClick={() => setDropdownOpen(null)}>
      <div className="page-header">
        <div><h1 className="page-title">Test Cases</h1><p className="page-subtitle">Manage test cases for migration</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', category: 'login_authentication', priority: 'p2', playwright_file_path: '', assertion_count: 0, description: '', tags: [], notes: null }); setShowModal(true); }}>+ Add Test Case</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input type="text" className="input search-input" placeholder="Search test cases..." onChange={e => handleSearch(e.target.value)} /></div>
          <div className="filter-group"><label className="filter-label">Category</label><select className="input" value={filters.category || ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value as TestCaseListParams['category'] || undefined, page: 1 }))}><option value="">All Categories</option>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.migration_status || ''} onChange={e => setFilters(f => ({ ...f, migration_status: e.target.value as TestCaseListParams['migration_status'] || undefined, page: 1 }))}><option value="">All Statuses</option>{MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Priority</label><select className="input" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as TestCaseListParams['priority'] || undefined, page: 1 }))}><option value="">All Priorities</option>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}</select></div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner" /></div> : error ? <p style={{ color: 'var(--error)' }}>{error}</p> : items.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">🧪</div><h3 className="empty-title">No Test Cases Found</h3><p className="empty-message">Create your first test case to get started</p><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Test Case</button></div>
        ) : (
          <>
            <DataTable data={items} columns={columns} onRowClick={r => navigate(`/test-cases/${r.id}`)} actions={row => (
              <>
                <button className="btn-icon" onClick={e => { e.stopPropagation(); navigate(`/test-cases/${row.id}`); }} title="View">👁️</button>
                <button className="btn-icon" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
                <button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total} results</span>
              <div className="pagination-controls">
                <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: p }))}>{p}</button>)}
                <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Test Case' : 'Create Test Case'}</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Category</label><select className="form-input" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as typeof form.category }))}>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as typeof form.priority }))}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Playwright File Path</label><input className="form-input" value={form.playwright_file_path} onChange={e => setForm(f => ({ ...f, playwright_file_path: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Assertion Count</label><input type="number" className="form-input" value={form.assertion_count} onChange={e => setForm(f => ({ ...f, assertion_count: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Tags (comma-separated)</label><input className="form-input" value={(form.tags || []).join(', ')} onChange={e => setForm(f => ({ ...f, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}