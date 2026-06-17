import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_beds, create_bed, update_bed, delete_bed } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Bed, BedCreate, BedUpdate, BedListParams, BedStatus } from '../types';
import { BED_STATUS_OPTIONS } from '../types';

export default function BedsPage() {
  const [searchParams] = useSearchParams();
  const [beds, setBeds] = useState<Bed[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BedListParams>({
    status: searchParams.get('status') || '',
    ward: '',
    is_isolation: undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Bed | null>(null);
  const [form, setForm] = useState<BedCreate>({ bed_number: '', ward: '', room_number: '', status: 'vacant', is_isolation: false, notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: BedListParams) => {
    setLoading(true);
    try {
      const res = await list_beds(params);
      setBeds(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof BedListParams, value: string | boolean | undefined) => {
    if (key === 'ward') {
      if (debounceTimer) clearTimeout(debounceTimer);
      const timer = setTimeout(() => {
        setFilters(f => ({ ...f, [key]: value as string, page: 1 }));
      }, 300);
      setDebounceTimer(timer);
    } else {
      setFilters(f => ({ ...f, [key]: value, page: 1 }));
    }
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ bed_number: '', ward: '', room_number: '', status: 'vacant', is_isolation: false, notes: '' });
    setModalOpen(true);
  };

  const openEditModal = (bed: Bed) => {
    setEditItem(bed);
    setForm({ bed_number: bed.bed_number, ward: bed.ward, room_number: bed.room_number, status: bed.status, is_isolation: bed.is_isolation, notes: bed.notes || '' });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: BedUpdate = { status: form.status, is_isolation: form.is_isolation, notes: form.notes || null };
        await update_bed(editItem.id, updateData);
        setToast('Bed updated successfully');
      } else {
        await create_bed(form);
        setToast('Bed created successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this bed?')) return;
    try {
      await delete_bed(id);
      setToast('Bed deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: BedStatus) => {
    const classes: Record<BedStatus, string> = {
      occupied: 'pill pill-danger',
      vacant: 'pill pill-success',
      maintenance: 'pill pill-warning',
      reserved: 'pill pill-info'
    };
    return <span className={classes[status]}>{status}</span>;
  };

  const columns: Column<Bed>[] = [
    { key: 'bed_number', header: 'Bed #', render: (v, row) => (
      <span>{String(v)}{row.is_isolation && <span className="isolation-icon" title="Isolation">☣️</span>}</span>
    )},
    { key: 'room_number', header: 'Room' },
    { key: 'ward', header: 'Ward' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as BedStatus) },
    { key: 'patient_name', header: 'Patient', render: (v) => v || '-' },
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
        <h1 className="page-title">Bed Management</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Bed</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Ward</label>
          <input className="filter-input" placeholder="Filter by ward" defaultValue={filters.ward} onChange={e => handleFilterChange('ward', e.target.value)} />
        </div>
        <div className="filter-checkbox">
          <input type="checkbox" id="isolation" checked={filters.is_isolation === true} onChange={e => handleFilterChange('is_isolation', e.target.checked ? true : undefined)} />
          <label htmlFor="isolation">Isolation Only</label>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={beds} columns={columns} keyExtractor={b => b.id} />
            <div className="pagination">
              <span className="pagination-info">Showing {beds.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={beds.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Bed' : 'Add Bed'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Bed Number</label>
                <input className="form-input" value={form.bed_number} onChange={e => setForm({ ...form, bed_number: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Room Number</label>
                <input className="form-input" value={form.room_number} onChange={e => setForm({ ...form, room_number: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Ward</label>
                <input className="form-input" value={form.ward} onChange={e => setForm({ ...form, ward: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as BedStatus })}>
                  {(editItem ? BED_STATUS_OPTIONS : BED_STATUS_OPTIONS.filter(s => s !== 'occupied')).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_isolation} onChange={e => setForm({ ...form, is_isolation: e.target.checked })} />
                  Isolation Bed
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}