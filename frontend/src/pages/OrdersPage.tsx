import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_orders, 
  create_order, 
  update_order,
  get_restaurants
} from '../api-client';
import type { 
  OrderResponse, 
  OrderRequest, 
  OrderListParams,
  OrderStatus,
  DeliveryType,
  RestaurantResponse,
  OrderUpdateRequest
} from '../types';
import { 
  ORDER_STATUS_OPTIONS, 
  DELIVERY_TYPE_OPTIONS 
} from '../types';

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null);
  const [formData, setFormData] = useState<OrderRequest>({
    restaurant_id: '',
    customer_email: '',
    customer_name: '',
    customer_phone: '',
    delivery_type: 'delivery',
    delivery_address: '',
    special_instructions: '',
    items: '',
    offer_id: '',
    loyalty_points_used: 0
  });
  const [statusData, setStatusData] = useState<OrderUpdateRequest>({
    status: 'pending'
  });
  const [filters, setFilters] = useState<OrderListParams>({});

  const loadOrders = async (params: OrderListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_orders(params);
      setOrders(response.items);
      setError(null);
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

  useEffect(() => {
    loadOrders(filters);
  }, [filters]);

  useEffect(() => {
    loadRestaurants();
  }, []);

  const handleCreate = async () => {
    try {
      const newOrder = await create_order(formData);
      setOrders(prev => [...prev, newOrder]);
      setShowModal(false);
      resetForm();
      setToast('Order created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusUpdate = async () => {
    if (!editingOrder) return;
    try {
      const updated = await update_order(editingOrder.id, statusData);
      setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      setShowStatusModal(false);
      setEditingOrder(null);
      setStatusData({ status: 'pending' });
      setToast('Order status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openStatusModal = (order: OrderResponse) => {
    setEditingOrder(order);
    setStatusData({
      status: order.status,
      estimated_delivery_time: order.estimated_delivery_time || '',
      tracking_url: order.tracking_url || '',
      cancellation_reason: order.cancellation_reason || ''
    });
    setShowStatusModal(true);
  };

  const resetForm = () => {
    setFormData({
      restaurant_id: '',
      customer_email: '',
      customer_name: '',
      customer_phone: '',
      delivery_type: 'delivery',
      delivery_address: '',
      special_instructions: '',
      items: '',
      offer_id: '',
      loyalty_points_used: 0
    });
  };

  const getStatusClass = (status: OrderStatus) => {
    const statusMap = {
      pending: 'status-pending',
      confirmed: 'status-confirmed',
      preparing: 'status-preparing',
      out_for_delivery: 'status-out-for-delivery',
      delivered: 'status-delivered',
      cancelled: 'status-cancelled'
    };
    return statusMap[status] || 'status-pending';
  };

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'restaurant_name', header: 'Restaurant' },
    { key: 'customer_name', header: 'Customer' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <span 
          className={`status-pill ${getStatusClass(value as OrderStatus)} cursor-pointer`}
          onClick={() => openStatusModal(row)}
          style={{ cursor: 'pointer' }}
        >
          {value as string}
        </span>
      )
    },
    { key: 'delivery_type', header: 'Type' },
    { 
      key: 'total_amount', 
      header: 'Total',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <p className="page-subtitle">Manage customer orders and delivery tracking</p>
      </div>

      <div className="filters">
        <div className="filters-header">
          <h3>Filters</h3>
        </div>
        <div className="filters-body">
          <div className="form-group">
            <label className="form-label">Restaurant</label>
            <select
              className="form-select"
              value={filters.restaurant_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, restaurant_id: e.target.value || undefined }))}
            >
              <option value="">All Restaurants</option>
              {restaurants.map(restaurant => (
                <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as OrderStatus || undefined }))}
            >
              <option value="">All Statuses</option>
              {ORDER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Delivery Type</label>
            <select
              className="form-select"
              value={filters.delivery_type || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, delivery_type: e.target.value as DeliveryType || undefined }))}
            >
              <option value="">All Types</option>
              {DELIVERY_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date From</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date To</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Orders</h2>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Create Order
          </button>
        </div>
        <div className="card-body">
          {loading && <div className="loading">Loading orders...</div>}
          {error && <div className="error">{error}</div>}
          {!loading && !error && <DataTable data={orders} columns={columns} />}
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Order</h3>
              <button className="icon-btn" onClick={() => {
                setShowModal(false);
                resetForm();
              }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Restaurant *</label>
                <select
                  className="form-select"
                  value={formData.restaurant_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, restaurant_id: e.target.value }))}
                  required
                >
                  <option value="">Select Restaurant</option>
                  {restaurants.map(restaurant => (
                    <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Customer Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.customer_email}
                    onChange={(e) => setFormData(prev => ({ ...prev, customer_email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Customer Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.customer_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, customer_name: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.customer_phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, customer_phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Type *</label>
                  <select
                    className="form-select"
                    value={formData.delivery_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, delivery_type: e.target.value as DeliveryType }))}
                    required
                  >
                    {DELIVERY_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Delivery Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.delivery_address}
                  onChange={(e) => setFormData(prev => ({ ...prev, delivery_address: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Items (JSON) *</label>
                <textarea
                  className="form-textarea"
                  value={formData.items}
                  onChange={(e) => setFormData(prev => ({ ...prev, items: e.target.value }))}
                  placeholder='[{"name": "Pizza", "quantity": 1, "price": 15.99}]'
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Special Instructions</label>
                <textarea
                  className="form-textarea"
                  value={formData.special_instructions}
                  onChange={(e) => setFormData(prev => ({ ...prev, special_instructions: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Loyalty Points Used</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={formData.loyalty_points_used}
                  onChange={(e) => setFormData(prev => ({ ...prev, loyalty_points_used: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => {
                setShowModal(false);
                resetForm();
              }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {showStatusModal && editingOrder && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Update Order Status</h3>
              <button className="icon-btn" onClick={() => {
                setShowStatusModal(false);
                setEditingOrder(null);
              }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={statusData.status}
                  onChange={(e) => setStatusData(prev => ({ ...prev, status: e.target.value as OrderStatus }))}
                >
                  {ORDER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Delivery Time</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={statusData.estimated_delivery_time}
                  onChange={(e) => setStatusData(prev => ({ ...prev, estimated_delivery_time: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tracking URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={statusData.tracking_url}
                  onChange={(e) => setStatusData(prev => ({ ...prev, tracking_url: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Cancellation Reason</label>
                <textarea
                  className="form-textarea"
                  value={statusData.cancellation_reason}
                  onChange={(e) => setStatusData(prev => ({ ...prev, cancellation_reason: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => {
                setShowStatusModal(false);
                setEditingOrder(null);
              }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleStatusUpdate}>
                Update Status
              </button>
            </div>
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