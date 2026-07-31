import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_drivers, create_driver, update_driver, delete_driver, update_driver_status, list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DriverResponse, CreateDriverRequest, UpdateDriverRequest, DriverListParams, UserResponse } from '../types';
import { DRIVER_STATUS_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types';
export default function DriversPage() {
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DriverListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editDriver, setEditDriver] = useState<DriverResponse | null>(null);
  const [form, setForm] = useState<CreateDriverRequest>({ user_id: '', first_name: '', last_name: '', phone: '', vehicle_type: 'sedan', vehicle_plate: '', current_location: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DriverListParams) => {
    setLoading(true);
    try {
      const res = await list_drivers(params);
      setDrivers(res.items || []);
      setTotalPages(res.total_pages || 1);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadUsers = async () => {
    try {
      const res = await list_users({ role: 'driver', page_size: 100 });
      setUsers(res.items || []);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadUsers(); }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters({ ...filters, search: value, page: 1 }), 300));
  };
  const handleCreate = () => {
    setEditDriver(null);
    setForm({ user_id: '', first_name: '', last_name: '', phone: '', vehicle_type: 'sedan', vehicle_plate: '', current_location: '' });
    setShowModal(true);
  };
  const handleEdit = (driver: DriverResponse) => {
    setEditDriver(driver);
    setForm({ user_id: driver.user_id || '', first_name: driver.first_name || '', last_name: driver.last_name || '', phone: driver.phone || '', vehicle_type: driver.vehicle_type || 'sedan', vehicle_plate: driver.vehicle_plate || '', current_location: driver.current_location || '' });
    setShowModal(true);
  };
  const handleDelete = async (driver: DriverResponse) => {
    if (!window.confirm(`Delete driver ${driver.first_name} ${driver.last_name}?`)) return;
    try {
      await delete_driver(driver.id!);
      setToast('Driver deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (driver: DriverResponse, status: string) => {
    try {
      await update_driver_status(driver.id!, { status: status as any });
      setToast('Status updated');
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editDriver) {
        const updateData: UpdateDriverRequest = { first_name: form.first_name, last_name: form.last_name, phone: form.phone, vehicle_type: form.vehicle_type, vehicle_plate: form.vehicle_plate, current_location: form.current_location };
        await update_driver(editDriver.id!, updateData);
        setToast('Driver updated');
      } else {
        await create_driver(form);
        setToast('Driver created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<DriverResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'phone', header: 'Phone' },
    { key: 'vehicle_type', header: 'Vehicle Type' },
    { key: 'vehicle_plate', header: 'Plate' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill pill-${v}`} style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id!); }}>{String(v)}</span>
        {statusDropdown === row.id && (
          <div style={{ position: 'absolute', top: '100%', left: 0, background: 'white', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', zIndex: 10, minWidth: '120px' }}>
            {DRIVER_STATUS_OPTIONS.map(s => (
              <div key={s} onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }} style={{ padding: '0.5rem', cursor: 'pointer' }} className="clickable-row">{s}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'current_location', header: 'Location' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
        <button className="icon-btn delete" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Drivers</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Driver</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Status</option>
            {DRIVER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.vehicle_type || ''} onChange={e => setFilters({ ...filters, vehicle_type: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Vehicles</option>
            {VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <DataTable data={drivers} columns={columns} loading={loading} emptyMessage="No drivers found." onRowClick={(row) => navigate(`/drivers/${row.id}`)} />
        <div className="pagination">
          <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
          <span className="pagination-info">Page {filters.page} of {totalPages}</span>
          <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editDriver ? 'Edit Driver' : 'New Driver'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editDriver && (
                  <div className="form-group">
                    <label className="form-label required">User Account</label>
                    <select className="form-select" value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })} required>
                      <option value="">Select user...</option>
                      {users.map(u => <option key={u.id} value={u.id}>{u.email}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input type="text" className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input type="text" className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Vehicle Type</label>
                  <select className="form-select" value={form.vehicle_type} onChange={e => setForm({ ...form, vehicle_type: e.target.value as any })}>
                    {VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Vehicle Plate</label>
                  <input type="text" className="form-input" value={form.vehicle_plate} onChange={e => setForm({ ...form, vehicle_plate: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Current Location</label>
                  <input type="text" className="form-input" value={form.current_location || ''} onChange={e => setForm({ ...form, current_location: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editDriver ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}