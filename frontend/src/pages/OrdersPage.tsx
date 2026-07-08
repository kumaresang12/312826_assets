import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_orders, create_order, update_order, get_restaurants } from '../api-client';
import { OrderResponse, OrdersListParams, OrderRequest, OrderStatusRequest, ORDER_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS, RestaurantResponse } from '../types';

function OrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [deliveryPartners, setDeliveryPartners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<OrdersListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updatingOrder, setUpdatingOrder] = useState<OrderResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [createForm, setCreateForm] = useState<OrderRequest>({
    restaurant_id: '',
    customer_name: '',
    customer_phone: '',
    delivery_address: '',
    items: '{}',
    special_instructions: '',
    payment_method: 'cod'
  });

  const [updateForm, setUpdateForm] = useState<OrderStatusRequest>({
    status: 'pending',
    delivery_partner_id: null
  });

  useEffect(() => {
    const statusFromUrl = searchParams.get('status');
    if (statusFromUrl) {
      setFilters(prev => ({ ...prev, status: statusFromUrl as any }));
    }
  }, [searchParams]);

  useEffect(() => {
    loadData();
    loadRestaurants();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_orders(filters);
      setOrders(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRestaurants = async () => {
    try {
      const response = await get_restaurants({ page_size: 100 });
      setRestaurants(response.items);
    } catch (error) {
      console.error('Failed to load restaurants:', error);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newOrder = await create_order(createForm);
      setOrders(prev => [newOrder, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        restaurant_id: '',
        customer_name: '',
        customer_phone: '',
        delivery_address: '',
        items: '{}',
        special_instructions: '',
        payment_method: 'cod'
      });
      setToast('Order created successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatingOrder) return;
    try {
      setSubmitting(true);
      const updated = await update_order(updatingOrder.id, updateForm);
      setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      setShowUpdateModal(false);
      setUpdatingOrder(null);
      setToast('Order status updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openUpdateModal = (order: OrderResponse) => {
    setUpdatingOrder(order);
    setUpdateForm({
      status: order.status,
      delivery_partner_id: order.delivery_partner_id || null
    });
    setShowUpdateModal(true);
  };

  const getStatusClass = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: 'status-pending',
      confirmed: 'status-confirmed',
      preparing: 'status-preparing',
      out_for_delivery: 'status-out_for_delivery',
      delivered: 'status-delivered',
      cancelled: 'status-cancelled'
    };
    return statusMap[status] || '';
  };

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'restaurant_name', header: 'Restaurant' },
    { key: 'customer_name', header: 'Customer' },
    {
      key: 'total_amount',
      header: 'Amount',
      render: (value) => `₹${Number(value).toFixed(2)}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'delivery_partner_name',
      header: 'Delivery Partner',
      render: (value) => value || 'Not assigned'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-sm btn-secondary" onClick={() => openUpdateModal(row)}>
            Update Status
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/orders/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadData()}>
            🔄 Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Create Order
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
            >
              <option value="">All statuses</option>
              {ORDER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Restaurant</label>
            <select
              className="form-select"
              value={filters.restaurant_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, restaurant_id: e.target.value }))}
            >
              <option value="">All restaurants</option>
              {restaurants.map(restaurant => (
                <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
            />
          </div>
        </div>
      </div>

      <DataTable data={orders} columns={columns} loading={loading} emptyMessage="No orders found" />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <form onSubmit={handleCreate}>
              <div className="modal-header">
                <h3 className="modal-title">Create New Order</h3>
                <button type="button" className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Restaurant *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.restaurant_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, restaurant_id: e.target.value }))}
                    >
                      <option value="">Select restaurant</option>
                      {restaurants.map(restaurant => (
                        <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.payment_method}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, payment_method: e.target.value as any }))}
                    >
                      {PAYMENT_METHOD_OPTIONS.map(method => (
                        <option key={method} value={method}>{method.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Customer Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.customer_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, customer_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Customer Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={createForm.customer_phone}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Delivery Address *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.delivery_address}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, delivery_address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Items (JSON) *</label>
                    <textarea
                      className="form-input"
                      required
                      rows={4}
                      value={createForm.items}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, items: e.target.value }))}
                      placeholder='{"item1": {"name": "Pizza", "price": 299, "qty": 1}}'
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Special Instructions</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={createForm.special_instructions}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, special_instructions: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner"></span> : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showUpdateModal && updatingOrder && (
        <div className="modal-overlay">
          <div className="modal">
            <form onSubmit={handleUpdateStatus}>
              <div className="modal-header">
                <h3 className="modal-title">Update Order Status</h3>
                <button type="button" className="modal-close" onClick={() => setShowUpdateModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Order Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={updatingOrder.order_number}
                      readOnly
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Current Status</label>
                    <input
                      type="text"
                      className="form-input"
                      value={updatingOrder.status}
                      readOnly
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">New Status *</label>
                    <select
                      className="form-select"
                      required
                      value={updateForm.status}
                      onChange={(e) => setUpdateForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {ORDER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUpdateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner"></span> : 'Update Status'}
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

export default OrdersPage;