import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_bookings, create_booking, update_booking, delete_booking, list_customers, auto_assign_booking } from '../api-client';
import type { BookingResponse, BookingCreate, BookingUpdate, BookingListParams, CustomerResponse } from '../types';
import { BOOKING_STATUS_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types';
export default function BookingsPage() {
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BookingListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<BookingResponse | null>(null);
  const [form, setForm] = useState<BookingCreate>({ customer_id: '', pickup_address: '', pickup_latitude: 0, pickup_longitude: 0, dropoff_address: '', dropoff_latitude: 0, dropoff_longitude: 0, scheduled_pickup_time: '', vehicle_type: 'sedan', passenger_count: 1 });
  const [submitting, setSubmitting] = useState(false);
  const [dispatching, setDispatching] = useState<string | null>(null);
  const loadData = async (p: BookingListParams = {}) => {
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([list_bookings(p), list_customers()]);
      setBookings(bRes.items);
      setCustomers(cRes.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => { setEditItem(null); setForm({ customer_id: customers[0]?.id || '', pickup_address: '', pickup_latitude: 0, pickup_longitude: 0, dropoff_address: '', dropoff_latitude: 0, dropoff_longitude: 0, scheduled_pickup_time: '', vehicle_type: 'sedan', passenger_count: 1 }); setShowModal(true); };
  const openEdit = (b: BookingResponse) => { setEditItem(b); setForm({ customer_id: b.customer_id, pickup_address: b.pickup_address, pickup_latitude: b.pickup_latitude, pickup_longitude: b.pickup_longitude, dropoff_address: b.dropoff_address, dropoff_latitude: b.dropoff_latitude, dropoff_longitude: b.dropoff_longitude, scheduled_pickup_time: b.scheduled_pickup_time.slice(0, 16), vehicle_type: b.vehicle_type, passenger_count: b.passenger_count, special_instructions: b.special_instructions }); setShowModal(true); };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: BookingUpdate = { ...form };
        await update_booking(editItem.id, upd);
        showToast('Booking updated');
      } else {
        await create_booking(form);
        showToast('Booking created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this booking?')) return;
    try { await delete_booking(id); showToast('Booking cancelled'); loadData(filters); }
    catch (e) { showToast((e as Error).message); }
  };
  const handleDispatch = async (id: string) => {
    setDispatching(id);
    try { await auto_assign_booking(id); showToast('Booking dispatched'); loadData(filters); }
    catch (e) { showToast((e as Error).message); }
    finally { setDispatching(null); }
  };
  const columns: Column<BookingResponse>[] = [
    { key: 'booking_number', header: 'Booking #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'pickup_address', header: 'Pickup', render: v => <span title={String(v)}>{String(v).slice(0, 30)}...</span> },
    { key: 'dropoff_address', header: 'Dropoff', render: v => <span title={String(v)}>{String(v).slice(0, 30)}...</span> },
    { key: 'scheduled_pickup_time', header: 'Pickup Time', render: v => new Date(String(v)).toLocaleString() },
    { key: 'vehicle_type', header: 'Vehicle', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'estimated_fare', header: 'Est. Fare', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        {row.status === 'confirmed' && <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleDispatch(row.id); }} disabled={dispatching === row.id} title="Dispatch">{dispatching === row.id ? '⏳' : '🚀'}</button>}
        {row.status !== 'cancelled' && row.status !== 'completed' && <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }} title="Cancel">❌</button>}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bookings</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Booking</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {BOOKING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer</label>
          <select className="filter-select" value={filters.customer_id || ''} onChange={e => setFilters({ ...filters, customer_id: e.target.value || undefined })}>
            <option value="">All</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="filter-input" value={filters.scheduled_date_from || ''} onChange={e => setFilters({ ...filters, scheduled_date_from: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="filter-input" value={filters.scheduled_date_to || ''} onChange={e => setFilters({ ...filters, scheduled_date_to: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Booking #" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined })} />
        </div>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>}
      {!loading && !error && bookings.length === 0 && <div className="empty-state"><div className="empty-state-title">No bookings found</div><button className="btn btn-primary" onClick={openCreate}>Create your first booking</button></div>}
      {!loading && !error && bookings.length > 0 && <DataTable data={bookings} columns={columns} />}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Booking' : 'New Booking'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Customer</label>
                <select className="form-select" value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })}>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Pickup Address</label>
                <input className="form-input" value={form.pickup_address} onChange={e => setForm({ ...form, pickup_address: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Pickup Lat</label>
                  <input type="number" step="any" className="form-input" value={form.pickup_latitude} onChange={e => setForm({ ...form, pickup_latitude: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Pickup Lng</label>
                  <input type="number" step="any" className="form-input" value={form.pickup_longitude} onChange={e => setForm({ ...form, pickup_longitude: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Dropoff Address</label>
                <input className="form-input" value={form.dropoff_address} onChange={e => setForm({ ...form, dropoff_address: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Dropoff Lat</label>
                  <input type="number" step="any" className="form-input" value={form.dropoff_latitude} onChange={e => setForm({ ...form, dropoff_latitude: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Dropoff Lng</label>
                  <input type="number" step="any" className="form-input" value={form.dropoff_longitude} onChange={e => setForm({ ...form, dropoff_longitude: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Pickup Time</label>
                <input type="datetime-local" className="form-input" value={form.scheduled_pickup_time} onChange={e => setForm({ ...form, scheduled_pickup_time: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Vehicle Type</label>
                  <select className="form-select" value={form.vehicle_type} onChange={e => setForm({ ...form, vehicle_type: e.target.value as typeof form.vehicle_type })}>
                    {VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Passengers</label>
                  <input type="number" min="1" max="10" className="form-input" value={form.passenger_count || 1} onChange={e => setForm({ ...form, passenger_count: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Special Instructions</label>
                <textarea className="form-textarea" value={form.special_instructions || ''} onChange={e => setForm({ ...form, special_instructions: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}