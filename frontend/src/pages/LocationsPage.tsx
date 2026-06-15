import { useState, useEffect } from 'react';
import { list_locations, create_location, update_location, delete_location } from '../api-client';
import type { LocationResponse, LocationCreate, LocationListParams } from '../types';
import { LOCATION_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function LocationsPage() {
  const [data, setData] = useState<LocationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LocationListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<LocationResponse | null>(null);
  const [form, setForm] = useState<LocationCreate>({ name: '', location_type: 'room', tenant_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const res = await list_locations(filters);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ name: '', location_type: 'room', tenant_id: '' }); setModalOpen(true); };
  const handleEdit = (item: LocationResponse) => { setEditItem(item); setForm({ name: item.name, location_type: item.location_type, building: item.building || undefined, floor: item.floor || undefined, capacity: item.capacity || undefined, tenant_id: item.tenant_id }); setModalOpen(true); };
  const handleDelete = async (item: LocationResponse) => { if (window.confirm('Delete this location?')) { try { await delete_location(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_location(editItem.id, form); } else { await create_location(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<LocationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'location_type', header: 'Type' },
    { key: 'building', header: 'Building', render: v => v ? String(v) : '-' },
    { key: 'capacity', header: 'Capacity', render: v => v ? String(v) : '-' },
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Locations</h1><button className="btn btn-primary" onClick={handleCreate}>+ Add Location</button></div>
      <div className="filters">
        <select value={filters.location_type || ''} onChange={e => setFilters({ ...filters, location_type: e.target.value as LocationListParams['location_type'] || undefined, page: 1 })}><option value="">All Types</option>{LOCATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No locations found.</div> : <DataTable<LocationResponse> data={data} columns={columns} onRowClick={handleEdit} actions={row => (<><button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>Delete</button></>)} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Location' : 'Add Location'}</h2>
            <div className="form-group"><label>Name *</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label>Type *</label><select value={form.location_type} onChange={e => setForm({ ...form, location_type: e.target.value as LocationCreate['location_type'] })}>{LOCATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="form-group"><label>Building</label><input value={form.building || ''} onChange={e => setForm({ ...form, building: e.target.value || undefined })} /></div>
            <div className="form-group"><label>Floor</label><input value={form.floor || ''} onChange={e => setForm({ ...form, floor: e.target.value || undefined })} /></div>
            <div className="form-group"><label>Capacity</label><input type="number" value={form.capacity || ''} onChange={e => setForm({ ...form, capacity: e.target.value ? Number(e.target.value) : undefined })} /></div>
            <div className="form-group"><label>Tenant ID *</label><input value={form.tenant_id} onChange={e => setForm({ ...form, tenant_id: e.target.value })} /></div>
            <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}