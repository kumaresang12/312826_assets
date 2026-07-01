import { useState, useEffect } from 'react';
import { list_riders, create_rider, update_rider, delete_rider, update_rider_status } from '../api-client';
import type { RiderResponse, RiderCreate, RiderUpdate, RiderListParams, RiderStatus, RiderZone } from '../types';
import { RIDER_STATUS_OPTIONS, RIDER_ZONE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RidersPage() {
  const [riders, setRiders] = useState<RiderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RiderListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<RiderResponse | null>(null);
  const [form, setForm] = useState<RiderCreate>({ name: '', phone: '', zone: 'nyc_midtown' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: RiderListParams) => {
    setLoading(true);
    try {
      const res = await list_riders({ ...params, page, page_size: 20 });
      setRiders(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof RiderListParams, value: string) => {
    setPage(1);
    if (key === 'is_lunch_fleet') {
      setFilters(f => ({ ...f, [key]: value === '' ? undefined : value === 'true' }));
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined }));
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({ name: '', phone: '', zone: 'nyc_midtown', is_lunch_fleet: true });
    setShowModal(true);
  };

  const openEditModal = (item: RiderResponse) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      phone: item.phone,
      email: item.email,
      zone: item.zone,
      is_lunch_fleet: item.is_lunch_fleet,
      hourly_rate: item.hourly_rate
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingItem) {
        const updated = await update_rider(editingItem.id, form as RiderUpdate);
        setRiders(r => r.map(x => x.id === updated.id ? updated : x));
        setToast('Rider updated');
      } else {
        const created = await create_rider(form);
        setRiders(r => [...r, created]);
        setToast('Rider created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this rider?')) return;
    try {
      await delete_rider(id);
      setRiders(r => r.filter(x => x.id !== id));
      setToast('Rider deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, newStatus: RiderStatus) => {
    try {
      const updated = await update_rider_status(id, newStatus);
      setRiders(r => r.map(x => x.id === updated.id ? updated : x));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: RiderStatus, riderId: string) => {
    const colors: Record<string, string> = {
      available: 'pill-green', on_delivery: 'pill-blue', offline: 'pill-gray', on_break: 'pill-yellow'
    };
    return (
      <div className="status-dropdown">
        <button className={`pill ${colors[status]}`} onClick={() => setStatusDropdown(statusDropdown === riderId ? null : riderId)} style={{ cursor: 'pointer', border: 'none' }}>
          {status.replace(/_/g, ' ')}
        </button>
        {statusDropdown === riderId && (
          <div className="status-dropdown-menu">
            {RIDER_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(riderId, s)}>{s.replace(/_/g, ' ')}</div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const columns: Column<RiderResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'zone', header: 'Zone', render: v => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v, row) => getStatusPill(v as RiderStatus, row.id) },
    { key: 'rating', header: 'Rating', render: v => v ? `⭐ ${Number(v).toFixed(1)}` : '-' },
    { key: 'total_deliveries', header: 'Deliveries', render: v => String(v || 0) },
    { key: 'on_time_rate', header: 'On Time %', render: v => v ? `${Number(v).toFixed(0)}%` : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div onClick={() => statusDropdown && setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Riders</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Rider</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name or phone..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Zone</label>
          <select className="select" onChange={e => handleFilterChange('zone', e.target.value)}>
            <option value="">All</option>
            {RIDER_ZONE_OPTIONS.map(z => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {RIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Lunch Fleet</label>
          <select className="select" onChange={e => handleFilterChange('is_lunch_fleet', e.target.value)}>
            <option value="">All</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={riders} columns={columns} loading={loading} emptyMessage="No riders found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? 'Edit Rider' : 'Add Rider'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone <span className="required">*</span></label>
                <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Zone <span className="required">*</span></label>
                <select className="form-select" value={form.zone} onChange={e => setForm(f => ({ ...f, zone: e.target.value as RiderZone }))}>
                  {RIDER_ZONE_OPTIONS.map(z => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Hourly Rate ($)</label>
                <input className="form-input" type="number" step="0.01" value={form.hourly_rate || ''} onChange={e => setForm(f => ({ ...f, hourly_rate: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_lunch_fleet !== false} onChange={e => setForm(f => ({ ...f, is_lunch_fleet: e.target.checked }))} />
                  <span>Lunch Fleet</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.phone || !form.zone}>
                {saving ? 'Saving...' : editingItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}