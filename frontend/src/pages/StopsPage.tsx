import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_stops, create_stop, update_stop, delete_stop } from '../api-client';
import type { Stop, StopCreate, StopUpdate, StopListParams } from '../types';
import { STOP_TYPE_OPTIONS } from '../types';

const typeColors: Record<string, string> = { warehouse: 'pill-blue', customer: 'pill-green', depot: 'pill-orange', hub: 'pill-purple' };

export default function StopsPage() {
  const [items, setItems] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StopListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Stop | null>(null);
  const [form, setForm] = useState<StopCreate>({ name: '', address: '', type: 'customer' });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: StopListParams) => {
    setLoading(true);
    try {
      const res = await list_stops(params);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_stop(form);
      setShowModal(false);
      setForm({ name: '', address: '', type: 'customer' });
      loadData(filters);
      setToast('Stop created successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      const data: StopUpdate = { ...form };
      await update_stop(editItem.id, data);
      setShowModal(false);
      setEditItem(null);
      loadData(filters);
      setToast('Stop updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: Stop) => {
    if (!window.confirm(`Delete stop "${item.name}"?`)) return;
    try {
      await delete_stop(item.id);
      loadData(filters);
      setToast('Stop deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', address: '', type: 'customer' });
    setShowModal(true);
  };

  const openEdit = (item: Stop) => {
    setEditItem(item);
    setForm({ name: item.name, address: item.address, type: item.type, contact_name: item.contact_name, contact_phone: item.contact_phone, notes: item.notes });
    setShowModal(true);
  };

  const columns: Column<Stop>[] = [
    { key: 'name', header: 'Name' },
    { key: 'address', header: 'Address' },
    { key: 'type', header: 'Type', render: v => <span className={`pill ${typeColors[v as string]}`}>{v as string}</span> },
    { key: 'contact_name', header: 'Contact', render: v => v || '-' },
    { key: 'contact_phone', header: 'Phone', render: v => v || '-' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Stops</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Stop</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search name or address..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.type || ''} onChange={e => setFilters(f => ({ ...f, type: e.target.value as any || undefined, page: 1 }))}>
            <option value="">All</option>
            {STOP_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Active</label>
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onEdit={openEdit} onDelete={handleDelete} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Stop' : 'Add Stop'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Address</label>
                <input className="form-input" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Type</label>
                <select className="form-select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as any }))}>
                  {STOP_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Contact Name</label>
                <input className="form-input" value={form.contact_name || ''} onChange={e => setForm(f => ({ ...f, contact_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input className="form-input" value={form.contact_phone || ''} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={(form as any).is_active !== false} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked } as any))} />
                    Active
                  </label>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={submitting || !form.name || !form.address}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}