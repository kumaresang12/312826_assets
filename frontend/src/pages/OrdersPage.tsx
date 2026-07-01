import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_orders, create_order, delete_order, update_order_status, list_restaurants, list_menu_items } from '../api-client';
import type { OrderResponse, OrderCreate, OrderListParams, OrderStatus, RestaurantResponse, MenuItemResponse, OrderItemInput } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<OrderListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<OrderCreate>({ restaurant_id: '', customer_name: '', customer_phone: '', delivery_address: '', items: [{ menu_item_id: '', quantity: 1 }] });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: OrderListParams) => {
    setLoading(true);
    try {
      const res = await list_orders({ ...params, page, page_size: 20 });
      setOrders(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  useEffect(() => {
    const loadRestaurants = async () => {
      try {
        const res = await list_restaurants({ page_size: 100 });
        setRestaurants(res.items);
      } catch (e) { /* ignore */ }
    };
    loadRestaurants();
  }, []);

  useEffect(() => {
    if (form.restaurant_id) {
      const loadMenus = async () => {
        try {
          const res = await list_menu_items({ restaurant_id: form.restaurant_id, is_available: true, page_size: 100 });
          setMenuItems(res.items);
        } catch (e) { /* ignore */ }
      };
      loadMenus();
    } else {
      setMenuItems([]);
    }
  }, [form.restaurant_id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof OrderListParams, value: string) => {
    setPage(1);
    setFilters(f => ({ ...f, [key]: value || undefined }));
  };

  const openCreateModal = () => {
    setForm({ restaurant_id: '', customer_name: '', customer_phone: '', delivery_address: '', items: [{ menu_item_id: '', quantity: 1 }] });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    const validItems = form.items.filter(i => i.menu_item_id && i.quantity > 0);
    if (validItems.length === 0) {
      setToast('Please add at least one item');
      return;
    }
    setSaving(true);
    try {
      const created = await create_order({ ...form, items: validItems });
      setOrders(o => [created, ...o]);
      setShowModal(false);
      setToast('Order created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, status: OrderStatus) => {
    if (status !== 'pending') {
      setToast('Can only delete pending orders');
      return;
    }
    if (!window.confirm('Delete this order?')) return;
    try {
      await delete_order(id);
      setOrders(o => o.filter(x => x.id !== id));
      setToast('Order deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, newStatus: OrderStatus) => {
    try {
      const updated = await update_order_status(id, newStatus);
      setOrders(o => o.map(x => x.id === updated.id ? updated : x));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const addItem = () => {
    setForm(f => ({ ...f, items: [...f.items, { menu_item_id: '', quantity: 1 }] }));
  };

  const removeItem = (idx: number) => {
    setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
  };

  const updateItem = (idx: number, field: keyof OrderItemInput, value: string | number) => {
    setForm(f => ({
      ...f,
      items: f.items.map((item, i) => i === idx ? { ...item, [field]: value } : item)
    }));
  };

  const getStatusPill = (status: OrderStatus, orderId: string) => {
    const colors: Record<string, string> = {
      pending: 'pill-gray', confirmed: 'pill-blue', preparing: 'pill-yellow',
      ready_for_pickup: 'pill-orange', out_for_delivery: 'pill-purple',
      delivered: 'pill-green', cancelled: 'pill-red'
    };
    return (
      <div className="status-dropdown">
        <button className={`pill ${colors[status]}`} onClick={() => setStatusDropdown(statusDropdown === orderId ? null : orderId)} style={{ cursor: 'pointer', border: 'none' }}>
          {status.replace(/_/g, ' ')}
        </button>
        {statusDropdown === orderId && (
          <div className="status-dropdown-menu">
            {ORDER_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(orderId, s)}>{s.replace(/_/g, ' ')}</div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'restaurant_name', header: 'Restaurant' },
    { key: 'total_amount', header: 'Total', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'status', header: 'Status', render: (v, row) => getStatusPill(v as OrderStatus, row.id) },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/orders/${row.id}`)}>View</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleDelete(row.id, row.status)} disabled={row.status !== 'pending'}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div onClick={() => statusDropdown && setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Order</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Order # or customer..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input className="input" type="date" onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input className="input" type="date" onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      <div className="card">
        <DataTable data={orders} columns={columns} loading={loading} emptyMessage="No orders found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">New Order</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Restaurant <span className="required">*</span></label>
                <select className="form-select" value={form.restaurant_id} onChange={e => setForm(f => ({ ...f, restaurant_id: e.target.value, items: [{ menu_item_id: '', quantity: 1 }] }))}>
                  <option value="">Select restaurant</option>
                  {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Customer Name <span className="required">*</span></label>
                <input className="form-input" value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Phone <span className="required">*</span></label>
                <input className="form-input" value={form.customer_phone} onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Email</label>
                <input className="form-input" type="email" value={form.customer_email || ''} onChange={e => setForm(f => ({ ...f, customer_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Delivery Address <span className="required">*</span></label>
                <input className="form-input" value={form.delivery_address} onChange={e => setForm(f => ({ ...f, delivery_address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Requested Delivery Time</label>
                <input className="form-input" type="datetime-local" value={form.requested_delivery_time || ''} onChange={e => setForm(f => ({ ...f, requested_delivery_time: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Special Instructions</label>
                <textarea className="form-textarea" value={form.special_instructions || ''} onChange={e => setForm(f => ({ ...f, special_instructions: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_premium_delivery || false} onChange={e => setForm(f => ({ ...f, is_premium_delivery: e.target.checked }))} />
                  <span>Premium Delivery</span>
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Order Items <span className="required">*</span></label>
                <div className="items-list">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="item-row">
                      <select className="form-select" value={item.menu_item_id} onChange={e => updateItem(idx, 'menu_item_id', e.target.value)} disabled={!form.restaurant_id}>
                        <option value="">Select item</option>
                        {menuItems.map(m => <option key={m.id} value={m.id}>{m.name} - ${m.price.toFixed(2)}</option>)}
                      </select>
                      <input className="form-input" type="number" min="1" value={item.quantity} onChange={e => updateItem(idx, 'quantity', Number(e.target.value))} />
                      {form.items.length > 1 && <button className="btn btn-ghost btn-icon" onClick={() => removeItem(idx)}>✕</button>}
                    </div>
                  ))}
                  <button className="btn btn-secondary btn-sm" onClick={addItem} disabled={!form.restaurant_id}>+ Add Item</button>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.restaurant_id || !form.customer_name || !form.customer_phone || !form.delivery_address}>
                {saving ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}