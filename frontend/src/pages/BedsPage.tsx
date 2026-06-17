import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_beds, create_bed, update_bed, delete_bed } from '../api-client';
import type { BedResponse, BedCreate, BedUpdate, BedListParams, BedStatus } from '../types';
import { BED_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function BedsPage() {
  const [searchParams] = useSearchParams();
  const [beds, setBeds] = useState<BedResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BedListParams>({ status: searchParams.get('status') as BedStatus || undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editBed, setEditBed] = useState<BedResponse | null>(null);
  const [form, setForm] = useState<BedCreate>({ bed_number: '', ward: '', room_number: '', status: 'vacant', is_isolation: false, notes: '' });
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_beds(filters);
      setBeds(data.items);
      setTotal(data.total);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_bed(form);
      setShowModal(false);
      setForm({ bed_number: '', ward: '', room_number: '', status: 'vacant', is_isolation: false, notes: '' });
      setToast('Bed created successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editBed) return;
    const update: BedUpdate = { status: form.status, is_isolation: form.is_isolation, notes: form.notes };
    try {
      await update_bed(editBed.id, update);
      setEditBed(null);
      setToast('Bed updated successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this bed?')) return;
    try {
      await delete_bed(id);
      setToast('Bed deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (bed: BedResponse, newStatus: BedStatus) => {
    try {
      await update_bed(bed.id, { status: newStatus });
      setToast('Status updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleString();
  const columns: Column<BedResponse>[] = [
    { key: 'bed_number', header: 'Bed #' },
    { key: 'ward', header: 'Ward' },
    { key: 'room_number', header: 'Room' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value as BedStatus)}>
        {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'is_isolation', header: 'Isolation', render: v => v ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span> },
    { key: 'patient_name', header: 'Patient', render: v => v || '-' },
    { key: 'updated_at', header: 'Updated', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={e => { e.stopPropagation(); setEditBed(row); setForm({ bed_number: row.bed_number, ward: row.ward, room_number: row.room_number, status: row.status, is_isolation: row.is_isolation, notes: row.notes || '' }); }}>✏️</button>
        <button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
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
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as BedStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Ward</label>
          <input type="text" value={filters.ward || ''} onChange={e => setFilters({ ...filters, ward: e.target.value || undefined, page: 1 })} placeholder="Filter by ward" />
        </div>
        <div className="checkbox-group">
          <input type="checkbox" id="isolation" checked={filters.is_isolation || false} onChange={e => setFilters({ ...filters, is_isolation: e.target.checked || undefined, page: 1 })} />
          <label htmlFor="isolation">Isolation only</label>
        </div>
        <button className="btn btn-secondary" style={{ alignSelf: 'flex-end' }} onClick={loadData}>Apply</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={beds} columns={columns} />}
        <div className="pagination">
          <span className="pagination-info">Showing {beds.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={beds.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {(showModal || editBed) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditBed(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editBed ? 'Edit Bed' : 'Add New Bed'}</h2>
              <button className="btn-icon" onClick={() => { setShowModal(false); setEditBed(null); }}>✕</button>
            </div>
            <div className="modal-body">
              {!editBed && (
                <>
                  <div className="form-group">
                    <label className="required">Bed Number</label>
                    <input type="text" value={form.bed_number} onChange={e => setForm({ ...form, bed_number: e.target.value })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="required">Ward</label>
                      <input type="text" value={form.ward} onChange={e => setForm({ ...form, ward: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="required">Room Number</label>
                      <input type="text" value={form.room_number} onChange={e => setForm({ ...form, room_number: e.target.value })} />
                    </div>
                  </div>
                </>
              )}
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as BedStatus })}>
                  {BED_STATUS_OPTIONS.filter(s => s !== 'occupied').map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label><input type="checkbox" checked={form.is_isolation} onChange={e => setForm({ ...form, is_isolation: e.target.checked })} /> Isolation Room</label>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditBed(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editBed ? handleUpdate : handleCreate}>{editBed ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}