import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_orders, list_restaurants, list_menu_items, create_order, update_order_status, delete_order } from '../api-client';
import type { OrderResponse, OrderCreate, OrderListParams, RestaurantResponse, MenuItemResponse, OrderStatus, OrderItemInput } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function OrdersPage() {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<OrderListParams>({
    status: (searchParams.get('status') as OrderStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [formData, setFormData] = useState<OrderCreate>({
    restaurant_id: '',
    customer_name: '',
    customer_phone: '',
    delivery_address: '',
    items: [{ menu_item_id: '', quantity: 1 }],
  });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: OrderListParams) => {
    setLoading(true);
    try {
      const [ordersData, restaurantsData] = await Promise.all([
        list_orders(params),
        list_restaurants({ page_size: 100 }),
      ]);
      setOrders(ordersData.items);
      setTotal(ordersData.total);
      setPage(ordersData.page);
      setTotalPages(ordersData.total_pages);
      setRestaurants(restaurantsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadMenuItems = async (restaurantId: string) => {
    try {
      const data = await list_menu_items({ restaurant_id: restaurantId, is_available: true, page_size: 100 });
      setMenuItems(data.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, customer_name: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      const validItems = formData.items.filter((i) => i.menu_item_id && i.quantity > 0);
      await create_order({ ...formData, items: validItems });
      setToast({ message: 'Order created successfully', type: 'success' });
      setShowCreateModal(false);
      resetForm();
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await update_order_status(orderId, newStatus);
      setToast({ message: 'Status updated', type: 'success' });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleDelete = async (orderId: string) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await delete_order(orderId);
      setToast({ message: 'Order cancelled', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const resetForm = () => {
    setFormData({
      restaurant_id: '',
      customer_name: '',
      customer_phone: '',
      delivery_address: '',
      items: [{ menu_item_id: '', quantity: 1 }],
    });
    setMenuItems([]);
  };

  const addOrderItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { menu_item_id: '', quantity: 1 }],
    });
  };

  const removeOrderItem = (index: number) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index),
    });
  };

  const updateOrderItem = (index: number, field: keyof OrderItemInput, value: string | number) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const formatCurrency = (value: number) => `$${value.toFixed(2)}`;

  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = {
      pending: 'pill-yellow',
      confirmed: 'pill-blue',
      preparing: 'pill-orange',
      ready: 'pill-purple',
      picked_up: 'pill-indigo',
      delivered: 'pill-green',
      cancelled: 'pill-red',
    };
    return classes[status] || 'pill-gray';
  };

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'restaurant_name', header: 'Restaurant' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="inline-dropdown">
          <span
            className={`pill ${getStatusPillClass(String(value))}`}
            style={{ cursor: 'pointer' }}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {String(value)} ▾
          </span>
          {statusDropdown === row.id && (
            <div className="inline-dropdown-menu">
              {ORDER_STATUS_OPTIONS.map((s) => (
                <div key={s} className="inline-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row.id, s); }}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'total_amount',
      header: 'Total',
      render: (value) => formatCurrency(Number(value)),
    },
    {
      key: 'items',
      header: 'Items',
      render: (value) => `${(value as OrderResponse['items']).length} items`,
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          {(row.status === 'pending' || row.status === 'confirmed') && (
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Cancel">🗑️</button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="refresh-btn" onClick={() => loadData(filters)} title="Refresh">🔄</button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Order</button>
        </div>
      </div>

      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.restaurant_id || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, restaurant_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Restaurants</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: (e.target.value || undefined) as OrderStatus | undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {ORDER_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Customer name..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <input
          type="date"
          className="filter-input"
          onChange={(e) => setFilters((prev) => ({ ...prev, date_from: e.target.value || undefined, page: 1 }))}
        />
        <input
          type="date"
          className="filter-input"
          onChange={(e) => setFilters((prev) => ({ ...prev, date_to: e.target.value || undefined, page: 1 }))}
        />
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading orders...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <p>No orders found</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreateModal(true)}>
              Create First Order
            </button>
          </div>
        ) : (
          <>
            <DataTable data={orders} columns={columns} keyField="id" onRowClick={(order) => setSelectedOrder(order)} />
            <div className="pagination">
              <div className="pagination-info">Showing {orders.length} of {total} orders</div>
              <div className="pagination-buttons">
                <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); resetForm(); }}>
          <div className="modal" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Order</h3>
              <button className="icon-btn" onClick={() => { setShowCreateModal(false); resetForm(); }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Restaurant</label>
                <select
                  className="form-select"
                  value={formData.restaurant_id}
                  onChange={(e) => {
                    setFormData({ ...formData, restaurant_id: e.target.value, items: [{ menu_item_id: '', quantity: 1 }] });
                    if (e.target.value) loadMenuItems(e.target.value);
                    else setMenuItems([]);
                  }}
                >
                  <option value="">Select restaurant</option>
                  {restaurants.filter((r) => r.status === 'active' && r.is_open).map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Customer Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.customer_name}
                  onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Customer Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.customer_phone}
                  onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.customer_email || ''}
                  onChange={(e) => setFormData({ ...formData, customer_email: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Delivery Address</label>
                <textarea
                  className="form-textarea"
                  value={formData.delivery_address}
                  onChange={(e) => setFormData({ ...formData, delivery_address: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Delivery Notes</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.delivery_notes || ''}
                  onChange={(e) => setFormData({ ...formData, delivery_notes: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Items</label>
                {formData.items.map((item, index) => (
                  <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <select
                      className="form-select"
                      style={{ flex: 2 }}
                      value={item.menu_item_id}
                      onChange={(e) => updateOrderItem(index, 'menu_item_id', e.target.value)}
                      disabled={!formData.restaurant_id}
                    >
                      <option value="">Select item</option>
                      {menuItems.map((m) => (
                        <option key={m.id} value={m.id}>{m.name} - {formatCurrency(m.price)}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      className="form-input"
                      style={{ flex: 1, maxWidth: '80px' }}
                      min="1"
                      max="20"
                      value={item.quantity}
                      onChange={(e) => updateOrderItem(index, 'quantity', Number(e.target.value))}
                    />
                    <input
                      type="text"
                      className="form-input"
                      style={{ flex: 2 }}
                      placeholder="Special instructions"
                      value={item.special_instructions || ''}
                      onChange={(e) => updateOrderItem(index, 'special_instructions', e.target.value)}
                    />
                    {formData.items.length > 1 && (
                      <button className="icon-btn danger" onClick={() => removeOrderItem(index)}>✕</button>
                    )}
                  </div>
                ))}
                <button className="btn btn-sm btn-secondary" onClick={addOrderItem} disabled={!formData.restaurant_id}>
                  + Add Item
                </button>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowCreateModal(false); resetForm(); }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Order {selectedOrder.order_number}</h3>
              <button className="icon-btn" onClick={() => setSelectedOrder(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Customer</div>
                  <div className="detail-value">{selectedOrder.customer_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Phone</div>
                  <div className="detail-value">{selectedOrder.customer_phone}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Email</div>
                  <div className="detail-value">{selectedOrder.customer_email || '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Restaurant</div>
                  <div className="detail-value">{selectedOrder.restaurant_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value">
                    <span className={`pill ${getStatusPillClass(selectedOrder.status)}`}>{selectedOrder.status}</span>
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Est. Delivery</div>
                  <div className="detail-value">{selectedOrder.estimated_delivery_minutes} min</div>
                </div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                  <div className="detail-label">Delivery Address</div>
                  <div className="detail-value">{selectedOrder.delivery_address}</div>
                </div>
                {selectedOrder.delivery_notes && (
                  <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                    <div className="detail-label">Delivery Notes</div>
                    <div className="detail-value">{selectedOrder.delivery_notes}</div>
                  </div>
                )}
              </div>
              <div style={{ marginTop: '1rem' }}>
                <div className="detail-label">Items</div>
                <div className="order-items-list">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="order-item-row">
                      <span className="order-item-qty">{item.quantity}x</span>
                      <span style={{ flex: 1 }}>{item.menu_item_name}</span>
                      <span>{formatCurrency(item.subtotal)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: '1rem', borderTop: '1px solid var(--gray-200)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>{formatCurrency(selectedOrder.subtotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Delivery Fee:</span>
                  <span>{formatCurrency(selectedOrder.delivery_fee)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Platform Fee:</span>
                  <span>{formatCurrency(selectedOrder.platform_fee)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginTop: '0.5rem' }}>
                  <span>Total:</span>
                  <span>{formatCurrency(selectedOrder.total_amount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                  <span>Restaurant Payout:</span>
                  <span>{formatCurrency(selectedOrder.restaurant_payout)}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedOrder(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}