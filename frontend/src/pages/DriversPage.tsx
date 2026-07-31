import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_drivers, create_driver, update_driver, delete_driver } from '../api-client';
import type { Driver, DriverCreate, DriverUpdate, DriverListParams } from '../types';
import { LICENSE_CLASS_OPTIONS, DRIVER_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = { available: 'pill-green', assigned: 'pill-blue', on_duty: 'pill-yellow', off_duty: 'pill-gray', on_leave: 'pill-orange' };

export default function DriversPage() {
  const [items, setItems] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DriverListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Driver | null>(null);
  const [form, setForm] = useState<DriverCreate>({ first_name: '', last_name: '', license_number: '', license_class: 'B', license_expiry_date: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: DriverListParams) => {
    setLoading(true);
    try {
      const res = await list_drivers(params);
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
      await create_driver(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', license_number: '', license_class: 'B', license_expiry_date: '' });
      loadData(filters);
      setToast('Driver created successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      const data: DriverUpdate = { ...form };
      await update_driver(editItem.id, data);
      setShowModal(false);
      setEditItem(null);
      loadData(filters);
      setToast('Driver updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: Driver) => {
    if (!window.confirm(`Delete driver "${item.full_name}"?`)) return;
    try {
      await delete_driver(item.id);
      loadData(filters);
      setToast('Driver deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ first_name: '', last_name: '', license_number: '', license_class: 'B', license_expiry_date: '' });
    setShowModal(true);
  };

  const openEdit = (item: Driver) => {
    setEditItem(item);
    setForm({
      first_name: item.first_name, last_name: item.last_name, license_number: item.license_number,
      license_class: item.license_class, license_expiry_date: item.license_expiry_date,
      certifications: item.certifications, phone: item.phone, email: item.email,
      max_daily_hours: item.max_daily_hours, max_weekly_hours: item.max_weekly_hours, notes: item.notes,
      status: item.status, hours_worked_today: item.hours_worked_today, hours_worked_this_week: item.hours_worked_this_week
    } as any);
    setShowModal(true);
  };

  const columns: Column<Driver>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'license_number', header: 'License #' },
    { key: 'license_class', header: 'Class' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'hours_remaining_today', header: 'Daily Hours', render: (v, row) => <span className="hours-display">{v} / {row.max_daily_hours} hrs</span> },
    { key: 'hours_remaining_this_week', header: 'Weekly Hours', render: (v, row) => <span className="hours-display">{v} / {row.max_weekly_hours} hrs</span> },
    { key: 'certifications', header: 'Certifications', render: v => (v as string[]).length > 0 ? <div className="badge-list">{(v as string[]).map((c, i) => <span key={i} className="badge">{c}</span>)}</div> : '-' }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Drivers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Driver</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search name or license..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">License Class</label>
          <select className="filter-select" value={filters.license_class || ''} onChange={e => setFilters(f => ({ ...f, license_class: e.target.value as any || undefined, page: 1 }))}>
            <option value="">All</option>
            {LICENSE_CLASS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as any || undefined, page: 1 }))}>
            <option value="">All</option>
            {DRIVER_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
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
              <h3 className="modal-title">{editItem ? 'Edit Driver' : 'Add Driver'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">First Name</label>
                <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Last Name</label>
                <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">License Number</label>
                <input className="form-input" value={form.license_number} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">License Class</label>
                <select className="form-select" value={form.license_class} onChange={e => setForm(f => ({ ...f, license_class: e.target.value as any }))}>
                  {LICENSE_CLASS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label form-required">License Expiry Date</label>
                <input type="date" className="form-input" value={form.license_expiry_date} onChange={e => setForm(f => ({ ...f, license_expiry_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Certifications (comma separated)</label>
                <input className="form-input" value={(form.certifications || []).join(', ')} onChange={e => setForm(f => ({ ...f, certifications: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Daily Hours</label>
                <input type="number" className="form-input" value={form.max_daily_hours || 10} onChange={e => setForm(f => ({ ...f, max_daily_hours: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Weekly Hours</label>
                <input type="number" className="form-input" value={form.max_weekly_hours || 56} onChange={e => setForm(f => ({ ...f, max_weekly_hours: Number(e.target.value) }))} />
              </div>
              {editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={(form as any).status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}>
                      {DRIVER_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hours Worked Today</label>
                    <input type="number" step="0.5" className="form-input" value={(form as any).hours_worked_today || 0} onChange={e => setForm(f => ({ ...f, hours_worked_today: Number(e.target.value) } as any))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hours Worked This Week</label>
                    <input type="number" step="0.5" className="form-input" value={(form as any).hours_worked_this_week || 0} onChange={e => setForm(f => ({ ...f, hours_worked_this_week: Number(e.target.value) } as any))} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={submitting || !form.first_name || !form.last_name || !form.license_number || !form.license_expiry_date}>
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