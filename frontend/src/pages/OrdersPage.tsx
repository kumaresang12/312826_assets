import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_orders, create_order, update_order, get_restaurants, get_delivery_partners } from '../api-client';
import type { OrderResponse, OrderRequest, OrderUpdateRequest, OrderListParams, RestaurantResponse, DeliveryPartnerResponse } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [partners, setPartners] = useState<DeliveryPartnerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null);
  const [form, setForm] = useState<OrderRequest>({
    restaurant_id: '',
    customer_name: '',
    customer_phone: '',
    delivery_address: '',
    items: [],
    special_instructions: '',
  });
  const [filters, setFilters] = useState<OrderListParams>({});

  const loadOrders = async (params: OrderListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_orders(params);
      setOrders(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRestaurants = async () => {
    try {
      const response = await get_restaurants({ page_size: 100 });
      setRestaurants(response.data);
    } catch (err) {
      console.error('Failed to load restaurants:', err);
    }
  };

  const loadPartners = async () => {
    try {
      const response = await get_delivery_partners({ page_size: 100 });
      setPartners(response.data);
    } catch (err) {
      console.error('Failed to load partners:', err);
    }
  };

  useEffect(() => {
    loadOrders(filters);
  }, [filters]);

  useEffect(() => {
    loadRestaurants();
    loadPartners();
  }, []);

  const handleCreate = async () => {
    try {
      const created = await create_order(form);
      setOrders([...orders, created]);
      setShowCreateModal(false);
      setForm({
        restaurant_id: '',
        customer_name: '',
        customer_phone: '',
        delivery_address: '',
        items: [],
        special_instructions: '',
      });
      setToast('Order created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editingOrder) return;
    try {
      const updateData: OrderUpdateRequest = {
        status: form.status as OrderStatus,
      };
      const updated = await update_order(editingOrder.id, updateData);
      setOrders(orders.map(o => o.id === updated.id ? updated : o));
      setEditingOrder(null);
      setToast('Order updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleQuickStatusUpdate = async (id: string, status: OrderStatus) => {
    try {
      const updated = await update_order(id, { status });
      setOrders(orders.map(o => o.id === updated.id ? updated : o));
      setToast('Order status updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleAssignPartner = async (id: string, partnerId: string) => {
    try {
      const updated = await update_order(id, { delivery_partner_id: partnerId });
      setOrders(orders.map(o => o.id === updated.id ? updated : o));
      setToast('Partner assigned successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (order: OrderResponse) => {
    setEditingOrder(order);
    setForm({
      restaurant_id: order.restaurant_id,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      delivery_address: order.delivery_address,
      items: order.items,
      special_instructions: order.special_instructions || '',
      status: order.status,
    } as OrderRequest & { status: OrderStatus });
  };

  const StatusPill = ({ status, id }: { status: OrderStatus; id: string }) => {
    const [isOpen, setIsOpen] = useState(false);
    const getStatusClass = (s: string) => {
      switch (s) {
        case 'pending': return 'badge-warning';
        case 'confirmed': return 'badge-info';
        case 'preparing': return 'badge-purple';
        case 'ready': return 'badge-teal';
        case 'picked_up': return 'badge-info';
        case 'delivered': return 'badge-success';
        case 'cancelled': return 'badge-error';
        default: return 'badge-secondary';
      }
    };

    return (
      <div style={{ position: 'relative' }}>
        <span className={`badge ${getStatusClass(status)}`} onClick={() => setIsOpen(!isOpen)} style={{ cursor: 'pointer' }}>
          {status}
        </span>
        {isOpen && (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            background: 'white',
            border: '1px solid var(--color-gray-200)',
            borderRadius: 'var(--border-radius)',
            boxShadow: 'var(--shadow-md)',
            zIndex: 10,
            minWidth: '120px'
          }}>
            {ORDER_STATUS_OPTIONS.map(option => (
              <div
                key={option}
                onClick={() => {
                  handleQuickStatusUpdate(id, option);
                  setIsOpen(false);
                }}
                style={{
                  padding: '0.5rem',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--color-gray-100)',
                  fontSize: '0.875rem'
                }}
              >
                {option}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const AssignPartnerButton = ({ orderId, currentPartnerId }: { orderId: string; currentPartnerId: string | null }) => {
    const [isOpen, setIsOpen] = useState(false);
    const currentPartner = partners.find(p => p.id === currentPartnerId);

    return (
      <div style={{ position: 'relative' }}>
        <button className="btn btn-secondary" onClick={() => setIsOpen(!isOpen)}>
          {currentPartner ? currentPartner.name : 'Assign'}
        </button>
        {isOpen && (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            background: 'white',
            border: '1px solid var(--color-gray-200)',
            borderRadius: 'var(--border-radius)',
            boxShadow: 'var(--shadow-md)',
            zIndex: 10,
            minWidth: '200px',
            maxHeight: '200px',
            overflowY: 'auto'
          }}>
            {partners.filter(p => p.status === 'active').map(partner => (
              <div
                key={partner.id}
                onClick={() => {
                  handleAssignPartner(orderId, partner.id);
                  setIsOpen(false);
                }}
                style={{
                  padding: '0.5rem',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--color-gray-100)',
                  fontSize: '0.875rem'
                }}
              >
                {partner.name}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_name', header: 'Customer' },
    { 
      key: 'restaurant_id', 
      header: 'Restaurant',
      render: (value) => {
        const restaurant = restaurants.find(r => r.id === value);
        return restaurant ? restaurant.name : value as string;
      }
    },
    { key: 'total_amount', header: 'Total', render: (value) => `₹${(value as number).toFixed(2)}` },
    { key: 'status', header: 'Status', render: (value, row) => <StatusPill status={value as OrderStatus} id={row.id} /> },
    {
      key: 'delivery_partner_id',
      header: 'Partner',
      render: (value, row) => <AssignPartnerButton orderId={row.id} currentPartnerId={value as string | null} />
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/orders/${row.id}`)}>
            Details
          </button>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <p className="page-subtitle">Manage customer orders</p>
          <button className="btn-icon" onClick={() => loadOrders(filters)} title="Refresh">
            ↻
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Create Order
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search orders..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as OrderStatus || undefined })}
          >
            <option value="">All Status</option>
            {ORDER_STATUS_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Restaurant</label>
          <select
            className="select"
            value={filters.restaurant_id || ''}
            onChange={(e) => setFilters({ ...filters, restaurant_id: e.target.value || undefined })}
          >
            <option value="">All Restaurants</option>
            {restaurants.map(restaurant => (
              <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer Phone</label>
          <input
            type="text"
            className="input"
            placeholder="Customer phone..."
            value={filters.customer_phone || ''}
            onChange={(e) => setFilters({ ...filters, customer_phone: e.target.value })}
          />
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--color-error)', textAlign: 'center' }}>{error}</div>
          </div>
        </div>
      )}

      <DataTable
        data={orders}
        columns={columns}
        loading={loading}
        emptyMessage="No orders found"
      />

      {(showCreateModal || editingOrder) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingOrder ? 'Edit Order' : 'Create Order'}
              </h3>
              <button
                className="btn-icon"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingOrder(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              {!editingOrder && (
                <>
                  <div className="form-group">
                    <label className="form-label">Restaurant *</label>
                    <select
                      className="form-select"
                      value={form.restaurant_id}
                      onChange={(e) => setForm({ ...form, restaurant_id: e.target.value })}
                      required
                    >
                      <option value="">Select Restaurant</option>
                      {restaurants.map(restaurant => (
                        <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                      ))}
                    </select>
                  </div>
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
                    <label className="form-label">Customer Phone *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.customer_phone}
                      onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Delivery Address *</label>
                    <textarea
                      className="form-textarea"
                      value={form.delivery_address}
                      onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Items *</label>
                    <textarea
                      className="form-textarea"
                      placeholder='[{"name": "Item 1", "quantity": 2, "price": 100}]'
                      value={JSON.stringify(form.items, null, 2)}
                      onChange={(e) => {
                        try {
                          const items = JSON.parse(e.target.value);
                          setForm({ ...form, items });
                        } catch (err) {
                          // Invalid JSON, keep current value
                        }
                      }}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Special Instructions</label>
                    <textarea
                      className="form-textarea"
                      value={form.special_instructions}
                      onChange={(e) => setForm({ ...form, special_instructions: e.target.value })}
                    />
                  </div>
                </>
              )}
              {editingOrder && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={(form as any).status || editingOrder.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value } as any)}
                  >
                    {ORDER_STATUS_OPTIONS.map(option => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingOrder(null);
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={editingOrder ? handleEdit : handleCreate}
              >
                {editingOrder ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <div>{toast}</div>
          <button className="btn-icon" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}