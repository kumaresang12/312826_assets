import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_transports, create_transport, update_transport, delete_transport, assign_driver_to_transport, list_drivers } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TransportResponse, CreateTransportRequest, TransportListParams, DriverResponse, AssignDriverRequest } from '../types';
import { TRANSPORT_STATUS_OPTIONS, TRANSPORT_PRIORITY_OPTIONS } from '../types';
export default function TransportsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [transports, setTransports] = useState<TransportResponse[]>([]);
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TransportListParams>({
    page: 1, page_size: 20,
    status: searchParams.get('status') as any || undefined,
    priority: searchParams.get('priority') as any || undefined
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [editTransport, setEditTransport] = useState<TransportResponse | null>(null);
  const [assignTransport, setAssignTransport] = useState<TransportResponse | null>(null);
  const [form, setForm] = useState<CreateTransportRequest>({ customer_name: '', customer_phone: '', pickup_address: '', dropoff_address: '', scheduled_time: '', priority: 'medium', notes: '' });
  const [assignForm, setAssignForm] = useState<AssignDriverRequest>({ driver_id: '', force_assign: false });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TransportListParams) => {
    setLoading(true);
    try {
      const res = await list_transports(params);
      setTransports(res.items || []);
      setTotalPages(res.total_pages || 1);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDrivers = async () => {
    try {
      const res = await list_drivers({ status: 'available', page_size: 100 });
      setDrivers(res.items || []);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadDrivers(); }, []);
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
    setEditTransport(null);
    setForm({ customer_name: '', customer_phone: '', pickup_address: '', dropoff_address: '', scheduled_time: '', priority: 'medium', notes: '' });
    setShowModal(true);
  };
  const handleEdit = (transport: TransportResponse) => {
    setEditTransport(transport);
    setForm({ customer_name: transport.customer_name || '', customer_phone: transport.customer_phone || '', pickup_address: transport.pickup_address || '', dropoff_address: transport.dropoff_address || '', scheduled_time: transport.scheduled_time ? transport.scheduled_time.slice(0, 16) : '', priority: transport.priority || 'medium', notes: transport.notes || '' });
    setShowModal(true);
  };
  const handleDelete = async (transport: TransportResponse) => {
    if (!window.confirm(`Delete transport ${transport.transport_number}?`)) return;
    try {
      await delete_transport(transport.id!);
      setToast('Transport deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAssign = (transport: TransportResponse) => {
    setAssignTransport(transport);
    setAssignForm({ driver_id: '', force_assign: false });
    setShowAssignModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editTransport) {
        await update_transport(editTransport.id!, form);
        setToast('Transport updated');
      } else {
        await create_transport(form);
        setToast('Transport created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTransport) return;
    try {
      await assign_driver_to_transport(assignTransport.id!, assignForm);
      setToast('Driver assigned');
      setShowAssignModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TransportResponse>[] = [
    { key: 'transport_number', header: 'Number' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'pickup_address', header: 'Pickup' },
    { key: 'dropoff_address', header: 'Dropoff' },
    { key: 'scheduled_time', header: 'Scheduled', render: (v) => v ? new Date(String(v)).toLocaleString() : '' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assigned_driver_name', header: 'Driver', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); handleAssign(row); }}>Assign</button>}
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
        <button className="icon-btn delete" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transports</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Transport</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Status</option>
            {TRANSPORT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Priority</option>
            {TRANSPORT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
        </div>
        <DataTable data={transports} columns={columns} loading={loading} emptyMessage="No transports found." onRowClick={(row) => navigate(`/transports/${row.id}`)} />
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
              <h2 className="modal-title">{editTransport ? 'Edit Transport' : 'New Transport'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Customer Name</label>
                  <input type="text" className="form-input" value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Customer Phone</label>
                  <input type="text" className="form-input" value={form.customer_phone} onChange={e => setForm({ ...form, customer_phone: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Pickup Address</label>
                  <input type="text" className="form-input" value={form.pickup_address} onChange={e => setForm({ ...form, pickup_address: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Dropoff Address</label>
                  <input type="text" className="form-input" value={form.dropoff_address} onChange={e => setForm({ ...form, dropoff_address: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Scheduled Time</label>
                  <input type="datetime-local" className="form-input" value={form.scheduled_time} onChange={e => setForm({ ...form, scheduled_time: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as any })}>
                    {TRANSPORT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editTransport ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Driver</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Select Driver</label>
                  <select className="form-select" value={assignForm.driver_id} onChange={e => setAssignForm({ ...assignForm, driver_id: e.target.value })} required>
                    <option value="">Select driver...</option>
                    {drivers.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name} - {d.vehicle_plate}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={assignForm.force_assign} onChange={e => setAssignForm({ ...assignForm, force_assign: e.target.checked })} />
                    Force assign (even if driver is busy)
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Assign</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}