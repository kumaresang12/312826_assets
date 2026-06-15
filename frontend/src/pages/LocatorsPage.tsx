import { useState, useEffect } from 'react';
import { list_locators, list_page_objects, create_locator, update_locator, delete_locator } from '../api-client';
import type { Locator, LocatorCreate, LocatorUpdate, LocatorListParams, PageObject } from '../types';
import { LOCATOR_TYPE_OPTIONS, STABILITY_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function LocatorsPage() {
  const [items, setItems] = useState<Locator[]>([]);
  const [pageObjects, setPageObjects] = useState<PageObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<LocatorListParams>({ search: '', page_object_id: undefined, locator_type: undefined, stability_status: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Locator | null>(null);
  const [form, setForm] = useState<LocatorCreate>({ page_object_id: '', name: '', locator_type: 'css', locator_value: '', element_description: '', notes: null });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  const loadData = async (p: LocatorListParams) => {
    setLoading(true);
    try { const res = await list_locators({ ...p, page: p.page || 1 }); setItems(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); list_page_objects({ page_size: 100 }).then(r => setPageObjects(r.items)).catch(() => {}); }, [filters]);
  const handleSearch = (val: string) => { if (debounce) clearTimeout(debounce); setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300)); };
  const handleCreate = async () => { try { await create_locator(form); setShowModal(false); setForm({ page_object_id: '', name: '', locator_type: 'css', locator_value: '', element_description: '', notes: null }); setToast('Locator created'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleUpdate = async () => { if (!editItem) return; try { const updateData: LocatorUpdate = { name: form.name, locator_type: form.locator_type, locator_value: form.locator_value, element_description: form.element_description, notes: form.notes }; await update_locator(editItem.id, updateData); setShowModal(false); setEditItem(null); setToast('Locator updated'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_locator(id); setToast('Locator deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleStatusChange = async (item: Locator, newStatus: LocatorListParams['stability_status']) => { try { await update_locator(item.id, { stability_status: newStatus }); setDropdownOpen(null); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const openEdit = (item: Locator) => { setEditItem(item); setForm({ page_object_id: item.page_object_id, name: item.name, locator_type: item.locator_type, locator_value: item.locator_value, element_description: item.element_description, notes: item.notes }); setShowModal(true); };
  const getPageObjectName = (id: string) => pageObjects.find(p => p.id === id)?.name || id.slice(0, 8);
  const columns: Column<Locator>[] = [
    { key: 'name', header: 'Name' },
    { key: 'locator_type', header: 'Type', render: v => <span className="pill pill-info">{String(v)}</span> },
    { key: 'locator_value', header: 'Value', render: v => <code style={{ fontSize: '12px', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '4px' }}>{String(v).slice(0, 40)}{String(v).length > 40 ? '...' : ''}</code> },
    { key: 'stability_status', header: 'Stability', render: (v, row) => (<div className="inline-dropdown"><span className={`pill pill-${String(v).replace('_', '-')}`} onClick={e => { e.stopPropagation(); setDropdownOpen(dropdownOpen === row.id ? null : row.id); }}>{String(v).replace(/_/g, ' ')}</span>{dropdownOpen === row.id && (<div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>{STABILITY_STATUS_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace(/_/g, ' ')}</div>)}</div>)}</div>) },
    { key: 'failure_count', header: 'Failures' },
    { key: 'page_object_id', header: 'Page Object', render: v => getPageObjectName(String(v)) },
  ];
  return (
    <div onClick={() => setDropdownOpen(null)}>
      <div className="page-header"><div><h1 className="page-title">Locators</h1><p className="page-subtitle">Manage element locators</p></div><button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ page_object_id: pageObjects[0]?.id || '', name: '', locator_type: 'css', locator_value: '', element_description: '', notes: null }); setShowModal(true); }}>+ Add Locator</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input type="text" className="input search-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} /></div>
          <div className="filter-group"><label className="filter-label">Page Object</label><select className="input" value={filters.page_object_id || ''} onChange={e => setFilters(f => ({ ...f, page_object_id: e.target.value || undefined, page: 1 }))}><option value="">All Page Objects</option>{pageObjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.locator_type || ''} onChange={e => setFilters(f => ({ ...f, locator_type: e.target.value as LocatorListParams['locator_type'] || undefined, page: 1 }))}><option value="">All Types</option>{LOCATOR_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Stability</label><select className="input" value={filters.stability_status || ''} onChange={e => setFilters(f => ({ ...f, stability_status: e.target.value as LocatorListParams['stability_status'] || undefined, page: 1 }))}><option value="">All</option>{STABILITY_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner" /></div> : error ? <p style={{ color: 'var(--error)' }}>{error}</p> : items.length === 0 ? (<div className="empty-state"><div className="empty-icon">🎯</div><h3 className="empty-title">No Locators Found</h3><p className="empty-message">Create your first locator</p><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Locator</button></div>) : (
          <><DataTable data={items} columns={columns} actions={row => (<><button className="btn-icon" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button></>)} /><div className="pagination"><span className="pagination-info">Showing {items.length} of {total}</span><div className="pagination-controls"><button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button><button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button></div></div></>
        )}
      </div>
      {showModal && (<div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Locator' : 'Create Locator'}</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div><div className="modal-body">
        <div className="form-group"><label className="form-label required">Page Object</label><select className="form-input" value={form.page_object_id} onChange={e => setForm(f => ({ ...f, page_object_id: e.target.value }))} disabled={!!editItem}>{pageObjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Locator Type</label><select className="form-input" value={form.locator_type} onChange={e => setForm(f => ({ ...f, locator_type: e.target.value as typeof form.locator_type }))}>{LOCATOR_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Locator Value</label><input className="form-input" value={form.locator_value} onChange={e => setForm(f => ({ ...f, locator_value: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Element Description</label><input className="form-input" value={form.element_description || ''} onChange={e => setForm(f => ({ ...f, element_description: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
      </div><div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div></div></div>)}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}