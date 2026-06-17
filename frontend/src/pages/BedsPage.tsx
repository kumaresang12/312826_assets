import { useState, useEffect } from 'react';
import { list_beds, create_bed, update_bed, delete_bed } from '../api-client';
import type { BedResponse, BedCreate, BedUpdate, BedListParams } from '../types';
import { BED_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function BedsPage() {
  const [beds, setBeds] = useState<BedResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BedListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingBed, setEditingBed] = useState<BedResponse | null>(null);
  const [form, setForm] = useState<BedCreate>({ bed_number: '', ward: '', room_number: '', is_isolation: false, notes: '' });
  const [toast, setToast] = useState<string | null>(null);
  const loadBeds = async () => {
    setLoading(true);
    try {
      const data = await list_beds(filters);
      setBeds(data.items);
      setTotal(data.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadBeds(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_bed(form);
      setShowModal(false);
      setForm({ bed_number: '', ward: '', room_number: '', is_isolation: false, notes: '' });
      setToast('Bed created successfully');
      loadBeds();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingBed) return;
    try {
      const updateData: BedUpdate = { status: editingBed.status, is_isolation: editingBed.is_isolation, notes: editingBed.notes || undefined };
      await update_bed(editingBed.id, updateData);
      setEditingBed(null);
      setToast('Bed updated successfully');
      loadBeds();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this bed?')) return;
    try {
      await delete_bed(id);
      setToast('Bed deleted successfully');
      loadBeds();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (bed: BedResponse, newStatus: string) => {
    try {
      await update_bed(bed.id, { status: newStatus as BedUpdate['status'] });
      setToast('Status updated');
      loadBeds();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<BedResponse>[] = [
    { key: 'bed_number', header: 'Bed #' },
    { key: 'room_number', header: 'Room' },
    { key: 'ward', header: 'Ward' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className={`pill pill-${v}`} value={String(v)} onChange={e => handleStatusChange(row, e.target.value)} onClick={e => e.stopPropagation()}>
        {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'patient_name', header: 'Patient', render: v => v || '-' },
    { key: 'is_isolation', header: 'Isolation', render: v => v ? '⚠️ Yes' : 'No' },
    { key: 'last_cleaned_at', header: 'Last Cleaned', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bed Management</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Bed</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Ward</label>
          <input type="text" value={filters.ward || ''} onChange={e => setFilters({ ...filters, ward: e.target.value || undefined, page: 1 })} placeholder="Filter by ward" />
        </div>
        <div className="filter-group">
          <label>Isolation Only</label>
          <input type="checkbox" checked={filters.is_isolation || false} onChange={e => setFilters({ ...filters, is_isolation: e.target.checked || undefined, page: 1 })} />
        </div>
        <button className="btn btn-secondary btn-sm" onClick={loadBeds}>🔄</button>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={beds} columns={columns} actions={row => (
            <>
              <button className="btn btn-icon" onClick={() => setEditingBed(row)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {beds.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-sm btn-secondary" disabled={beds.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Bed</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Bed Number *</label>
                <input value={form.bed_number} onChange={e => setForm({ ...form, bed_number: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Ward *</label>
                  <input value={form.ward} onChange={e => setForm({ ...form, ward: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Room Number *</label>
                  <input value={form.room_number} onChange={e => setForm({ ...form, room_number: e.target.value })} />
                </div>
              </div>
              <div className="form-group checkbox-group">
                <input type="checkbox" checked={form.is_isolation} onChange={e => setForm({ ...form, is_isolation: e.target.checked })} />
                <label>Isolation Room</label>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create Bed</button>
            </div>
          </div>
        </div>
      )}
      {editingBed && (
        <div className="modal-overlay" onClick={() => setEditingBed(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Bed {editingBed.bed_number}</h2>
              <button className="modal-close" onClick={() => setEditingBed(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Status</label>
                <select value={editingBed.status} onChange={e => setEditingBed({ ...editingBed, status: e.target.value as BedResponse['status'] })}>
                  {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group checkbox-group">
                <input type="checkbox" checked={editingBed.is_isolation} onChange={e => setEditingBed({ ...editingBed, is_isolation: e.target.checked })} />
                <label>Isolation Room</label>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={editingBed.notes || ''} onChange={e => setEditingBed({ ...editingBed, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingBed(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}