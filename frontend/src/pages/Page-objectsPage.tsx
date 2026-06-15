import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_page_objects, create_page_object, update_page_object, delete_page_object } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { PageObjectResponse, PageObjectCreate, PageObjectUpdate, PageObjectListParams, ComponentType, PageObjectStatus } from '../types';
import { COMPONENT_TYPE_OPTIONS, PAGE_OBJECT_STATUS_OPTIONS } from '../types';

const statusPillClass: Record<PageObjectStatus, string> = { draft: 'pill-gray', implemented: 'pill-blue', tested: 'pill-yellow', approved: 'pill-green' };

export default function PageObjectsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<PageObjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PageObjectListParams>({ search: '', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<PageObjectResponse | null>(null);
  const [form, setForm] = useState<PageObjectCreate>({ name: '', component_type: 'base', class_name: '' });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [methodInput, setMethodInput] = useState('');
  const [locatorKey, setLocatorKey] = useState('');
  const [locatorVal, setLocatorVal] = useState('');

  const load = async (p: PageObjectListParams) => {
    setLoading(true);
    try { const res = await list_page_objects(p); setData(res.items); setTotal(res.total); setPage(res.page); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreate = () => { setEditItem(null); setForm({ name: '', component_type: 'base', class_name: '', methods: [], locators: {} }); setMethodInput(''); setLocatorKey(''); setLocatorVal(''); setModalOpen(true); };
  const openEdit = (item: PageObjectResponse) => { setEditItem(item); setForm({ name: item.name, description: item.description || '', component_type: item.component_type, class_name: item.class_name, package_path: item.package_path || '', source_code: item.source_code || '', methods: item.methods, locators: item.locators, dependencies: item.dependencies }); setMethodInput(''); setLocatorKey(''); setLocatorVal(''); setModalOpen(true); };
  const handleSubmit = async () => {
    try {
      if (editItem) await update_page_object(editItem.id, form as PageObjectUpdate);
      else await create_page_object(form);
      setModalOpen(false); load(filters); setToast({ msg: editItem ? 'Page object updated' : 'Page object created', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this page object?')) return;
    try { await delete_page_object(id); load(filters); setToast({ msg: 'Page object deleted', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const addMethod = () => { if (methodInput.trim() && !form.methods?.includes(methodInput.trim())) { setForm({ ...form, methods: [...(form.methods || []), methodInput.trim()] }); setMethodInput(''); } };
  const removeMethod = (m: string) => setForm({ ...form, methods: form.methods?.filter(x => x !== m) });
  const addLocator = () => { if (locatorKey.trim() && locatorVal.trim()) { setForm({ ...form, locators: { ...(form.locators || {}), [locatorKey.trim()]: locatorVal.trim() } }); setLocatorKey(''); setLocatorVal(''); } };
  const removeLocator = (k: string) => { const l = { ...form.locators }; delete l[k]; setForm({ ...form, locators: l }); };

  const columns: Column<PageObjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: v => <span className="pill pill-purple">{String(v)}</span> },
    { key: 'class_name', header: 'Class' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPillClass[v as PageObjectStatus]}`}>{String(v)}</span> },
    { key: 'reuse_count', header: 'Reuse Count' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/page-objects/${row.id}`)}>View</button>
        <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Page Objects</h1><p className="page-subtitle">Manage reusable page object components</p></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Page Object</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="filter-select" value={filters.component_type || ''} onChange={e => setFilters({ ...filters, component_type: e.target.value as ComponentType || undefined, page: 1 })}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as PageObjectStatus || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {PAGE_OBJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No page objects found" />
      {total > 0 && (
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Page Object' : 'Add Page Object'}</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name<span className="required">*</span></label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Component Type<span className="required">*</span></label><select className="form-select" value={form.component_type} onChange={e => setForm({ ...form, component_type: e.target.value as ComponentType })}>{COMPONENT_TYPE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Class Name<span className="required">*</span></label><input className="form-input" value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Package Path</label><input className="form-input" value={form.package_path || ''} onChange={e => setForm({ ...form, package_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Source Code</label><textarea className="form-textarea code" value={form.source_code || ''} onChange={e => setForm({ ...form, source_code: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Methods</label>
                <div className="multi-input-container">{form.methods?.map(m => <span key={m} className="multi-input-tag">{m}<button onClick={() => removeMethod(m)}>×</button></span>)}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><input className="form-input" value={methodInput} onChange={e => setMethodInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addMethod())} placeholder="Method name" /><button className="btn btn-sm btn-secondary" type="button" onClick={addMethod}>Add</button></div>
              </div>
              <div className="form-group"><label className="form-label">Locators</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>{Object.entries(form.locators || {}).map(([k, v]) => <div key={k} className="multi-input-tag" style={{ justifyContent: 'space-between' }}><span>{k}: {v}</span><button onClick={() => removeLocator(k)}>×</button></div>)}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><input className="form-input" value={locatorKey} onChange={e => setLocatorKey(e.target.value)} placeholder="Key" style={{ flex: 1 }} /><input className="form-input" value={locatorVal} onChange={e => setLocatorVal(e.target.value)} placeholder="Selector" style={{ flex: 2 }} /><button className="btn btn-sm btn-secondary" type="button" onClick={addLocator}>Add</button></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}