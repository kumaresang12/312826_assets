import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_orders, create_order, update_order, get_restaurants, get_users } from '../api-client';
import type { Order, OrderCreate, OrderUpdate, OrderListParams, Restaurant, User } from '../types';
import { STATUS_OPTIONS, CUSTOMER_SEGMENT_OPTIONS, ORDER_TYPE_OPTIONS } from '../types';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<OrderListParams>({});
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [form, setForm] = useState<OrderCreate>({
    user_id: '',
    restaurant_id: '',
    total_amount: 0,
    delivery_fee: 0,
    customer_segment: 'family',
    order_type: 'immediate',
    delivery_address: '',
    phone: '',
    notes: null
  });

  const loadData = async (params: OrderListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_orders(params);
      setOrders(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRestaurants = async () => {
    try {
      const response = await get_restaurants();
      setRestaurants(response.items);
    } catch (err) {
      console.error('Failed to load restaurants:', err);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await get_users();
      setUsers(response.items);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  useEffect(() => {
    loadData({ ...filters, status: selectedStatuses.length > 0 ? selectedStatuses : undefined });
  }, [filters, selectedStatuses]);

  useEffect(() => {
    loadRestaurants();
    loadUsers();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getRestaurantName = (restaurantId: string) => {
    const restaurant = restaurants.find(r => r.id === restaurantId);
    return restaurant ? restaurant.name : 'Unknown Restaurant';
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : 'Unknown User';
  };

  const handleCreate = async () => {
    try {
      setSubmitting(true);
      const newOrder = await create_order(form);
      setOrders(prev => [newOrder, ...prev]);
      setShowModal(false);
      setForm({
        user_id: '',
        restaurant_id: '',
        total_amount: 0,
        delivery_fee: 0,
        customer_segment: 'family',
        order_type: 'immediate',
        delivery_address: '',
        phone: '',
        notes: null
      });
      setToast('Order created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editingOrder) return;
    try {
      setSubmitting(true);
      const updatedOrder = await update_order(editingOrder.id, form as OrderUpdate);
      setOrders(prev => prev.map(order => order.id === updatedOrder.id ? updatedOrder : order));
      setShowModal(false);
      setEditingOrder(null);
      setToast('Order updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (order: Order, newStatus: string) => {
    try {
      const updated = await update_order(order.id, { status: newStatus as any });
      setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      setToast(`Order status updated to ${newStatus}`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setForm({
      user_id: '',
      restaurant_id: '',
      total_amount: 0,
      delivery_fee: 0,
      customer_segment: 'family',
      order_type: 'immediate',
      delivery_address: '',
      phone: '',
      notes: null
    });
    setEditingOrder(null);
    setShowModal(true);
  };

  const openEditModal = (order: Order) => {
    setForm({
      user_id: order.user_id,
      restaurant_id: order.restaurant_id,
      total_amount: order.total_amount,
      delivery_fee: order.delivery_fee,
      customer_segment: order.customer_segment,
      order_type: order.order_type,
      scheduled_time: order.scheduled_time,
      delivery_address: order.delivery_address,
      phone: order.phone,
      notes: order.notes
    });
    setEditingOrder(order);
    setShowModal(true);
  };

  const handleStatusToggle = (status: string) => {
    setSelectedStatuses(prev => 
      prev.includes(status) 
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
  };

  const columns: Column<Order>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'user_id', header: 'Customer', render: (value) => getUserName(String(value)) },
    { key: 'restaurant_id', header: 'Restaurant', render: (value) => getRestaurantName(String(value)) },
    { key: 'status', header: 'Status', render: (value, row) => (
      <select
        className={`badge badge-${value}`}
        value={String(value)}
        onChange={(e) => handleStatusChange(row, e.target.value)}
        style={{ border: 'none', background: 'transparent', color: 'inherit' }}
      >
        {STATUS_OPTIONS.map(status => (
          <option key={status} value={status}>{status}</option>
        ))}
      </select>
    )},
    { key: 'total_amount', header: 'Total', render: (value) => <span className="currency">₹{Number(value).toFixed(2)}</span> },
    { key: 'customer_segment', header: 'Segment', render: (value) => <span className={`badge badge-${value}`}>{String(value).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Order
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search orders..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="multi-select">
            <button className="filter-input" type="button">
              {selectedStatuses.length === 0 ? 'Select status...' : `${selectedStatuses.length} selected`}
            </button>
            <div className="selected-filters">
              {selectedStatuses.map(status => (
                <span key={status} className="filter-tag">
                  {status}
                  <button onClick={() => handleStatusToggle(status)}>×</button>
                </span>
              ))}
            </div>
          </div>
          <div style={{ marginTop: '8px' }}>
            {STATUS_OPTIONS.map(status => (
              <label key={status} className="checkbox-wrapper" style={{ display: 'block', marginBottom: '4px' }}>
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={selectedStatuses.includes(status)}
                  onChange={() => handleStatusToggle(status)}
                />
                {status}
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer Segment</label>
          <select
            className="filter-input"
            value={filters.customer_segment || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, customer_segment: e.target.value as any }))}
          >
            <option value="">All</option>
            {CUSTOMER_SEGMENT_OPTIONS.map(segment => (
              <option key={segment} value={segment}>{segment.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Order Type</label>
          <select
            className="filter-input"
            value={filters.order_type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, order_type: e.target.value as any }))}
          >
            <option value="">All</option>
            {ORDER_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable 
        data={orders}
        columns={columns}
        loading={loading}
        emptyMessage="No orders found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editingOrder ? 'Edit Order' : 'Create Order'}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Customer *</label>
              <select
                className="form-input"
                value={form.user_id}
                onChange={(e) => setForm(prev => ({ ...prev, user_id: e.target.value }))}
                required
              >
                <option value="">Select Customer</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>{user.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Restaurant *</label>
              <select
                className="form-input"
                value={form.restaurant_id}
                onChange={(e) => setForm(prev => ({ ...prev, restaurant_id: e.target.value }))}
                required
              >
                <option value="">Select Restaurant</option>
                {restaurants.map(restaurant => (
                  <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Total Amount *</label>
              <input
                type="number"
                className="form-input"
                min="0"
                step="0.01"
                value={form.total_amount}
                onChange={(e) => setForm(prev => ({ ...prev, total_amount: Number(e.target.value) }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Delivery Fee *</label>
              <input
                type="number"
                className="form-input"
                min="0"
                step="0.01"
                value={form.delivery_fee}
                onChange={(e) => setForm(prev => ({ ...prev, delivery_fee: Number(e.target.value) }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Customer Segment *</label>
              <select
                className="form-input"
                value={form.customer_segment}
                onChange={(e) => setForm(prev => ({ ...prev, customer_segment: e.target.value as any }))}
                required
              >
                {CUSTOMER_SEGMENT_OPTIONS.map(segment => (
                  <option key={segment} value={segment}>{segment.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Order Type *</label>
              <select
                className="form-input"
                value={form.order_type}
                onChange={(e) => setForm(prev => ({ ...prev, order_type: e.target.value as any }))}
                required
              >
                {ORDER_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            {form.order_type === 'scheduled' && (
              <div className="form-group">
                <label className="form-label">Scheduled Time</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.scheduled_time || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, scheduled_time: e.target.value }))}
                />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Delivery Address *</label>
              <textarea
                className="form-input form-textarea"
                value={form.delivery_address}
                onChange={(e) => setForm(prev => ({ ...prev, delivery_address: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input
                type="text"
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className="form-input form-textarea"
                value={form.notes || ''}
                onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                onClick={editingOrder ? handleEdit : handleCreate}
                disabled={submitting}
              >
                {submitting ? 'Saving...' : editingOrder ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('created') || toast.includes('updated') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}