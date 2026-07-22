import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { BookingResponse, BookingListParams, CreateBookingRequest, UpdateBookingRequest, CustomerResponse } from '../types';
import { BOOKING_STATUS_OPTIONS, SHIPMENT_TYPE_OPTIONS, SPECIAL_HANDLING_OPTIONS } from '../types';
import { get_bookings, create_booking, update_booking, delete_booking, update_booking_status, get_customers } from '../api-client';

export default function BookingsPage() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState<BookingResponse | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<BookingListParams>({});
  const [createForm, setCreateForm] = useState<CreateBookingRequest>({
    customer_id: '',
    pickup_address: '',
    delivery_address: '',
    pickup_date: '',
    shipment_type: 'PARCEL',
    weight_kg: 1,
    special_handling: []
  });
  const [editForm, setEditForm] = useState<UpdateBookingRequest>({});

  useEffect(() => {
    loadBookings();
    loadCustomers();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadBookings = async () => {
    try {
      setLoading(true);
      const response = await get_bookings(filters);
      setBookings(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await get_customers();
      setCustomers(response.data);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const booking = await create_booking(createForm);
      setBookings(prev => [booking, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        customer_id: '',
        pickup_address: '',
        delivery_address: '',
        pickup_date: '',
        shipment_type: 'PARCEL',
        weight_kg: 1,
        special_handling: []
      });
      setToast('Booking created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    
    try {
      const updated = await update_booking(editingBooking.id, editForm);
      setBookings(prev => prev.map(b => b.id === updated.id ? updated : b));
      setShowEditModal(false);
      setEditingBooking(null);
      setEditForm({});
      setToast('Booking updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this booking?')) return;
    
    try {
      setDeleting(id);
      await delete_booking(id);
      setBookings(prev => prev.filter(b => b.id !== id));
      setToast('Booking deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      setUpdatingStatus(id);
      const updated = await update_booking_status(id, status);
      setBookings(prev => prev.map(b => b.id === updated.id ? updated : b));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const openEditModal = (booking: BookingResponse) => {
    setEditingBooking(booking);
    setEditForm({
      pickup_address: booking.pickup_address,
      delivery_address: booking.delivery_address,
      pickup_date: booking.pickup_date,
      delivery_date: booking.delivery_date,
      weight_kg: booking.weight_kg,
      length_cm: booking.length_cm,
      width_cm: booking.width_cm,
      height_cm: booking.height_cm,
      special_handling: booking.special_handling || [],
      description: booking.description,
      declared_value: booking.declared_value
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'status-draft';
      case 'CONFIRMED': return 'status-confirmed';
      case 'PICKED_UP': return 'status-picked-up';
      case 'IN_TRANSIT': return 'status-in-transit';
      case 'DELIVERED': return 'status-delivered';
      default: return 'status-draft';
    }
  };

  const columns: Column<BookingResponse>[] = [
    { key: 'reference_number', header: 'Reference' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'pickup_address', header: 'Pickup Address' },
    { key: 'delivery_address', header: 'Delivery Address' },
    { key: 'pickup_date', header: 'Pickup Date', render: (value) => formatDate(String(value)) },
    { key: 'shipment_type', header: 'Type' },
    { key: 'weight_kg', header: 'Weight (kg)' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill ${getStatusClass(String(value))}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value)}
          disabled={updatingStatus === row.id}
        >
          {BOOKING_STATUS_OPTIONS.slice(1).map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'total_amount', header: 'Total', render: (value) => formatCurrency(Number(value)) },
    { key: 'created_at', header: 'Created', render: (value) => formatDate(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm"
            onClick={() => navigate(`/bookings/${row.id}`)}
          >
            Details
          </button>
          <button
            className="icon-btn"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="icon-btn danger"
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
            title="Delete"
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bookings</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn" onClick={() => navigate('/estimate')}>
            Get Quote
          </button>
          <button className="btn" onClick={() => setShowCreateModal(true)}>
            + New Booking
          </button>
          <button className="btn btn-secondary" onClick={loadBookings}>
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value || undefined }))}
          >
            <option value="">All</option>
            {BOOKING_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer</label>
          <select
            className="select"
            value={filters.customer_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, customer_id: e.target.value || undefined }))}
          >
            <option value="">All Customers</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>{customer.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Reference</label>
          <input
            type="text"
            className="input"
            placeholder="Search by reference..."
            value={filters.reference_number || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, reference_number: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
          />
        </div>
      </div>

      <DataTable
        data={bookings}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No bookings found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Booking</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Customer</label>
                  <select
                    className="form-input"
                    value={createForm.customer_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, customer_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>{customer.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Pickup Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.pickup_address}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, pickup_address: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Delivery Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.delivery_address}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, delivery_address: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Pickup Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.pickup_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, pickup_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.delivery_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, delivery_date: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Shipment Type</label>
                  <select
                    className="form-input"
                    value={createForm.shipment_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, shipment_type: e.target.value as any }))}
                    required
                  >
                    {SHIPMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    className="form-input"
                    value={createForm.weight_kg}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, weight_kg: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Length (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={createForm.length_cm || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, length_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Width (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={createForm.width_cm || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, width_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Height (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={createForm.height_cm || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, height_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Special Handling</label>
                  <div className="checkbox-group">
                    {SPECIAL_HANDLING_OPTIONS.map(option => (
                      <div key={option} className="checkbox-item">
                        <input
                          type="checkbox"
                          checked={createForm.special_handling?.includes(option) || false}
                          onChange={(e) => {
                            const current = createForm.special_handling || [];
                            if (e.target.checked) {
                              setCreateForm(prev => ({ ...prev, special_handling: [...current, option] }));
                            } else {
                              setCreateForm(prev => ({ ...prev, special_handling: current.filter(h => h !== option) }));
                            }
                          }}
                        />
                        <span>{option}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Declared Value</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={createForm.declared_value || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, declared_value: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Create Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingBooking && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Booking</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Pickup Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.pickup_address || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, pickup_address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.delivery_address || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, delivery_address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pickup Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.pickup_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, pickup_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.delivery_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, delivery_date: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    className="form-input"
                    value={editForm.weight_kg || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, weight_kg: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Length (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={editForm.length_cm || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, length_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Width (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={editForm.width_cm || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, width_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Height (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={editForm.height_cm || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, height_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Special Handling</label>
                  <div className="checkbox-group">
                    {SPECIAL_HANDLING_OPTIONS.map(option => (
                      <div key={option} className="checkbox-item">
                        <input
                          type="checkbox"
                          checked={editForm.special_handling?.includes(option) || false}
                          onChange={(e) => {
                            const current = editForm.special_handling || [];
                            if (e.target.checked) {
                              setEditForm(prev => ({ ...prev, special_handling: [...current, option] }));
                            } else {
                              setEditForm(prev => ({ ...prev, special_handling: current.filter(h => h !== option) }));
                            }
                          }}
                        />
                        <span>{option}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Declared Value</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={editForm.declared_value || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, declared_value: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Update Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}