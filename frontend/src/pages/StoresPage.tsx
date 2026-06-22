import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_stores, create_store, update_store, delete_store } from '../api-client';
import type { StoreResponse, StoreCreate, StoreUpdate, StoreListParams, Priority } from '../types';
import { PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StoresPage() {
  const navigate = useNavigate();
  const [stores, setStores] = useState<StoreResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StoreListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<StoreResponse | null>(null);
  const [form, setForm] = useState<StoreCreate>({ name: '', address: '', latitude: 0, longitude: 0, priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_stores(filters);
      setStores(data.items);
      setTotal(data.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => setFilters({ ...filters, search: value || undefined, page: 1 }), 300);
    setSearchDebounce(timeout);
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', address: '', latitude: 0, longitude: 0, priority: 'medium' }); setShowModal(true); };
  const openEdit = (item: StoreResponse) => { setEditItem(item); setForm({ name: item.name, address: item.address, latitude: item.latitude, longitude: item.longitude, phone: item.phone, priority: item.priority, contact_name: item.contact_name }); setShowModal(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_store(editItem.id, form as StoreUpdate);
        setStores(stores.map(s => s.id === updated.id ? updated : s));
        setToast('Store updated');
      } else {
        const created = await create_store(form);
        setStores([...stores, created]);
        setTotal(total + 1);
        setToast('Store created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this store?')) return;
    try {
      await delete_store(id);
      setStores(stores.filter(s => s.id !== id));
      setTotal(total - 1);
      setToast('Store deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<StoreResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'address', header: 'Address' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'phone', header: 'Phone', render: (v) => v || '-' },
    { key: 'contact_name', header: 'Contact', render: (v) => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Stores</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Store</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search stores..." defaultValue={filters.search || ''} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as Priority || undefined, page: 1 })}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={stores}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="icon-btn" onClick={() => navigate(`/stores/${row.id}`)} title="View">👁️</button>
                  <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
              emptyMessage="No stores found. Add your first store!"
            />
            <div className="pagination">
              <span className="pagination-info">Showing {stores.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={stores.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Store' : 'Create Store'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="input form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={150} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Address</label>
                  <input className="input form-input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} required maxLength={300} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Latitude</label>
                  <input type="number" step="any" min="-90" max="90" className="input form-input" value={form.latitude} onChange={e => setForm({ ...form, latitude: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Longitude</label>
                  <input type="number" step="any" min="-180" max="180" className="input form-input" value={form.longitude} onChange={e => setForm({ ...form, longitude: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="input form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} maxLength={20} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="select form-input" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Name</label>
                  <input className="input form-input" value={form.contact_name || ''} onChange={e => setForm({ ...form, contact_name: e.target.value })} maxLength={100} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}