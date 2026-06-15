import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_page_objects, create_page_object, update_page_object, delete_page_object } from '../api-client';
import type { PageObject, PageObjectCreate, PageObjectUpdate, PageObjectListParams } from '../types';
import { PAGE_OBJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PageObjectsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PageObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PageObjectListParams>({ search: '', status: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PageObject | null>(null);
  const [form, setForm] = useState<PageObjectCreate>({ name: '', class_name: '', page_url_pattern: '', description: '', extends_base_page: true, method_count: 0, file_path: null, notes: null });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: PageObjectListParams) => {
    setLoading(true);
    try {
      const res = await list_page_objects({ ...p, page: p.page || 1 });
      setItems(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => { if (debounce) clearTimeout(debounce); setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300)); };
  const handleCreate = async () => {
    try { await create_page_object(form); setShowModal(false); setForm({ name: '', class_name: '', page_url_pattern: '', description: '', extends_base_page: true, method_count: 0, file_path: null, notes: null }); setToast('Page object created'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try { const updateData: PageObjectUpdate = { name: form.name, class_name: form.class_name, page_url_pattern: form.page_url_pattern, description: form.description, extends_base_page: form.extends_base_page, method_count: form.method_count, file_path: form.file_path, notes: form.notes }; await update_page_object(editItem.id, updateData); setShowModal(false); setEditItem(null); setToast('Page object updated'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_page_object(id); setToast('Page object deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const openEdit = (item: PageObject) => { setEditItem(item); setForm({ name: item.name, class_name: item.class_name, page_url_pattern: item.page_url_pattern, description: item.description, extends_base_page: item.extends_base_page, method_count: item.method_count, file_path: item.file_path, notes: item.notes }); setShowModal(true); };
  const columns: Column<PageObject>[] = [
    { key: 'name', header: 'Name' },
    { key: 'class_name', header: 'Class Name' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'locator_count', header: 'Locators' },
    { key: 'method_count', header: 'Methods' },
    { key: 'updated_at', header: 'Updated', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Page Objects</h1><p className="page-subtitle">Manage page object models</p></div><button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', class_name: '', page_url_pattern: '', description: '', extends_base_page: true, method_count: 0, file_path: null, notes: null }); setShowModal(true); }}>+ Add Page Object</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input type="text" className="input search-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} /></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PageObjectListParams['status'] || undefined, page: 1 }))}><option value="">All Statuses</option>{PAGE_OBJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner" /></div> : error ? <p style={{ color: 'var(--error)' }}>{error}</p> : items.length === 0 ? (<div className="empty-state"><div className="empty-icon">📄</div><h3 className="empty-title">No Page Objects Found</h3><p className="empty-message">Create your first page object</p><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Page Object</button></div>) : (
          <>
            <DataTable data={items} columns={columns} onRowClick={r => navigate(`/page-objects/${r.id}`)} actions={row => (<><button className="btn-icon" onClick={e => { e.stopPropagation(); navigate(`/page-objects/${row.id}`); }} title="View">👁️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button></>)} />
            <div className="pagination"><span className="pagination-info">Showing {items.length} of {total}</span><div className="pagination-controls"><button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button><button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button></div></div>
          </>
        )}
      </div>
      {showModal && (<div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Page Object' : 'Create Page Object'}</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div><div className="modal-body">
        <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Class Name</label><input className="form-input" value={form.class_name} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Page URL Pattern</label><input className="form-input" value={form.page_url_pattern} onChange={e => setForm(f => ({ ...f, page_url_pattern: e.target.value }))} /></div>
        <div className="form-group"><div className="form-checkbox"><input type="checkbox" checked={form.extends_base_page ?? true} onChange={e => setForm(f => ({ ...f, extends_base_page: e.target.checked }))} /><label>Extends Base Page</label></div></div>
        <div className="form-group"><label className="form-label">Method Count</label><input type="number" className="form-input" value={form.method_count ?? 0} onChange={e => setForm(f => ({ ...f, method_count: Number(e.target.value) }))} /></div>
        <div className="form-group"><label className="form-label">File Path</label><input className="form-input" value={form.file_path || ''} onChange={e => setForm(f => ({ ...f, file_path: e.target.value || null }))} /></div>
        <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
      </div><div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div></div></div>)}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}