import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { OrderResponse, CreateOrderRequest, UpdateOrderRequest, OrderListParams, ORDER_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import { get_orders, create_order, update_order, delete_order } from '../api-client';

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null);
  const [form, setForm] = useState<CreateOrderRequest>({
    customer_name: '',
    delivery_address: '',
    delivery_city: '',
    delivery_postcode: '',
    priority: 'NORMAL',
    delivery_date: '',
    weight_kg: 0,
    volume_m3: 0,
    pallet_positions: 0,
  });
  const [editForm, setEditForm] = useState<UpdateOrderRequest>({});
  const [filters, setFilters] = useState<OrderListParams>({});
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadOrders();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await get_orders({ ...filters, priority: selectedPriorities });
      setOrders(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newOrder = await create_order(form);
      setOrders([newOrder, ...orders]);
      setShowCreateModal(false);
      setForm({
        customer_name: '',
        delivery_address: '',
        delivery_city: '',
        delivery_postcode: '',
        priority: 'NORMAL',
        delivery_date: '',
        weight_kg: 0,
        volume_m3: 0,
        pallet_positions: 0,
      });
      setToast('Order created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      const updatedOrder = await update_order(editingOrder.id, editForm);
      setOrders(orders.map(o => o.id === updatedOrder.id ? updatedOrder : o));
      setShowEditModal(false);
      setEditingOrder(null);
      setEditForm({});
      setToast('Order updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this order?')) return;
    try {
      await delete_order(id);
      setOrders(orders.filter(o => o.id !== id));
      setToast('Order deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (order: OrderResponse) => {
    setEditingOrder(order);
    setEditForm({
      customer_name: order.customer_name,
      delivery_address: order.delivery_address,
      delivery_city: order.delivery_city,
      delivery_postcode: order.delivery_postcode,
      priority: order.priority,
      delivery_date: order.delivery_date,
      delivery_time_window_start: order.delivery_time_window_start,
      delivery_time_window_end: order.delivery_time_window_end,
      weight_kg: order.weight_kg,
      volume_m3: order.volume_m3,
      pallet_positions: order.pallet_positions,
      special_requirements: order.special_requirements,
    });
    setShowEditModal(true);
  };

  const handlePriorityFilterChange = (priority: string, checked: boolean) => {
    if (checked) {
      setSelectedPriorities([...selectedPriorities, priority]);
    } else {
      setSelectedPriorities(selectedPriorities.filter(p => p !== priority));
    }
  };

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order Number' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'delivery_city', header: 'City' },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`status-pill priority-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      ),
    },
    { key: 'delivery_date', header: 'Delivery Date' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      ),
    },
    { key: 'weight_kg', header: 'Weight (kg)', render: (value) => Number(value).toFixed(1) },
    { key: 'volume_m3', header: 'Volume (m³)', render: (value) => Number(value).toFixed(2) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, order) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(order)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(order.id)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <p className="page-subtitle">Manage delivery orders and requirements</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Orders</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Create Order
          </button>
        </div>

        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
              >
                <option value="">All Statuses</option>
                {ORDER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Priority</label>
              <div className="checkbox-group">
                {PRIORITY_OPTIONS.map(priority => (
                  <div key={priority} className="checkbox-item">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={selectedPriorities.includes(priority)}
                      onChange={(e) => handlePriorityFilterChange(priority, e.target.checked)}
                    />
                    <span>{priority}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="filter-group">
              <label className="filter-label">Delivery Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.delivery_date || ''}
                onChange={(e) => setFilters({ ...filters, delivery_date: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Customer name or order number"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
              />
            </div>
            <button className="btn btn-secondary" onClick={loadOrders}>
              Refresh
            </button>
          </div>

          <DataTable<OrderResponse>
            data={orders}
            columns={columns}
            loading={loading}
            emptyMessage="No orders found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Order</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowCreateModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Address *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.delivery_address}
                    onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.delivery_city}
                    onChange={(e) => setForm({ ...form, delivery_city: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Postcode *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.delivery_postcode}
                    onChange={(e) => setForm({ ...form, delivery_postcode: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.delivery_date}
                    onChange={(e) => setForm({ ...form, delivery_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Weight (kg) *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.1"
                    value={form.weight_kg}
                    onChange={(e) => setForm({ ...form, weight_kg: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Volume (m³) *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={form.volume_m3}
                    onChange={(e) => setForm({ ...form, volume_m3: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pallet Positions *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={form.pallet_positions}
                    onChange={(e) => setForm({ ...form, pallet_positions: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Special Requirements</label>
                  <textarea
                    className="form-textarea"
                    value={form.special_requirements || ''}
                    onChange={(e) => setForm({ ...form, special_requirements: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingOrder && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Order</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowEditModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.customer_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, customer_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.delivery_address || ''}
                    onChange={(e) => setEditForm({ ...editForm, delivery_address: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.delivery_city || ''}
                    onChange={(e) => setEditForm({ ...editForm, delivery_city: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as any })}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.delivery_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, delivery_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.1"
                    value={editForm.weight_kg || ''}
                    onChange={(e) => setEditForm({ ...editForm, weight_kg: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}