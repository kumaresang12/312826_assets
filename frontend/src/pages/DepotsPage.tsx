import { useState, useEffect } from 'react';
import { list_depots, create_depot, update_depot, delete_depot } from '../api-client';
import type { DepotResponse, DepotCreate, DepotUpdate, DepotListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DepotsPage() {
  const [depots, setDepots] = useState<DepotResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DepotListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDepot, setEditingDepot] = useState<DepotResponse | null>(null);
  const [form, setForm] = useState<DepotCreate>({ name: '', code: '', address: '', latitude: 0, longitude: 0, is_active: true });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_depots(filters);
      setDepots(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreateModal = () => {
    setEditingDepot(null);
    setForm({ name: '', code: '', address: '', latitude: 0, longitude: 0, is_active: true });
    setModalOpen(true);
  };
  const openEditModal = (d: DepotResponse) => {
    setEditingDepot(d);
    setForm({ name: d.name, code: d.code, address: d.address, latitude: d.latitude, longitude: d.longitude, operating_hours_start: d.operating_hours_start, operating_hours_end: d.operating_hours_end, is_active: d.is_active });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingDepot) {
        const updated = await update_depot(editingDepot.id, form as DepotUpdate);
        setDepots(prev => prev.map(d => d.id === updated.id ? updated : d));
        setToast('Depot updated');
      } else {
        await create_depot(form);
        setToast('Depot created');
        loadData();
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this depot?')) return;
    try {
      await delete_depot(id);
      setDepots(prev => prev.filter(d => d.id !== id));
      setToast('Depot deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleActive = async (d: DepotResponse) => {
    try {
      const updated = await update_depot(d.id, { is_active: !d.is_active });
      setDepots(prev => prev.map(item => item.id === updated.id ? updated : item));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<DepotResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'address', header: 'Address' },
    { key: 'operating_hours_start', header: 'Hours', render: (_, row) => `${row.operating_hours_start || '-'} - ${row.operating_hours_end || '-'}` },
    { key: 'vehicle_count', header: 'Vehicles' },
    { key: 'is_active', header: 'Status', render: (_, row) => (
      <span className={`pill ${row.is_active ? 'pill-green' : 'pill-gray'}`} style={{ cursor: 'pointer' }} onClick={() => handleToggleActive(row)}>
        {row.is_active ? 'Active' : 'Inactive'}
      </span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Depots</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Depot</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        {loading ? <div className="loading-page"><div className="loading-spinner"></div></div> : error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : (
          <>
            <DataTable data={depots} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {depots.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingDepot ? 'Edit Depot' : 'Add Depot'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Code</label>
                  <input className="form-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Address</label>
                <input className="form-input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Latitude</label>
                  <input className="form-input" type="number" step="0.000001" value={form.latitude} onChange={e => setForm({ ...form, latitude: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Longitude</label>
                  <input className="form-input" type="number" step="0.000001" value={form.longitude} onChange={e => setForm({ ...form, longitude: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Operating Start</label>
                  <input className="form-input" type="time" value={form.operating_hours_start || ''} onChange={e => setForm({ ...form, operating_hours_start: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Operating End</label>
                  <input className="form-input" type="time" value={form.operating_hours_end || ''} onChange={e => setForm({ ...form, operating_hours_end: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}