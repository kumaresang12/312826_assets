import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_orders, create_order, update_order, delete_order, update_order_status, list_restaurants, list_menu_items } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { OrderResponse, OrderCreate, OrderUpdate, OrderListParams, OrderStatus, PaymentStatus, PaymentMethod, RestaurantResponse, MenuItemResponse, OrderItemInput } from '../types';
import { ORDER_STATUS_OPTIONS, PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';

export default function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as OrderStatus | null;
  const [filters, setFilters] = useState<OrderListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<OrderResponse | null>(null);
  const [form, setForm] = useState<OrderCreate>({ restaurant_id: '', customer_name: '', customer_phone: '', delivery_address: '', items: [], payment_method: 'cod' });
  const [orderItems, setOrderItems] = useState<OrderItemInput[]>([{ menu_item_id: '', quantity: 1 }]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = async (params: OrderListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_orders(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRestaurants = async () => {
    try {
      const res = await list_restaurants({ page_size: 100 });
      setRestaurants(res.items);
    } catch (e) { /* ignore */ }
  };

  const loadMenuItems = async (restaurantId: string) => {
    if (!restaurantId) { setMenuItems([]); return; }
    try {
      const res = await list_menu_items({ restaurant_id: restaurantId, page_size: 100, is_available: true });
      setMenuItems(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadRestaurants(); }, []);
  useEffect(() => { load(filters); }, [filters]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const openCreate = () => {
    setEditItem(null);
    setForm({ restaurant_id: '', customer_name: '', customer_phone: '', delivery_address: '', items: [], payment_method: 'cod' });
    setOrderItems([{ menu_item_id: '', quantity: 1 }]);
    setMenuItems([]);
    setModalOpen(true);
  };

  const openEdit = (item: OrderResponse) => {
    setEditItem(item);
    setModalOpen(true);
  };

  const handleRestaurantChange = (restaurantId: string) => {
    setForm({ ...form, restaurant_id: restaurantId });
    setOrderItems([{ menu_item_id: '', quantity: 1 }]);
    loadMenuItems(restaurantId);
  };

  const addOrderItem = () => {
    setOrderItems([...orderItems, { menu_item_id: '', quantity: 1 }]);
  };

  const removeOrderItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const updateOrderItem = (index: number, field: keyof OrderItemInput, value: string | number) => {
    const updated = [...orderItems];
    if (field === 'quantity') {
      updated[index] = { ...updated[index], quantity: Number(value) };
    } else {
      updated[index] = { ...updated[index], menu_item_id: String(value) };
    }
    setOrderItems(updated);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: OrderUpdate = {
          delivery_address: form.delivery_address,
          delivery_instructions: form.delivery_instructions
        };
        const updated = await update_order(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Order updated');
      } else {
        const validItems = orderItems.filter(i => i.menu_item_id && i.quantity > 0);
        if (validItems.length === 0) {
          showToast('Please add at least one item');
          setSaving(false);
          return;
        }
        const created = await create_order({ ...form, items: validItems });
        setItems([created, ...items]);
        showToast('Order created');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this order?')) return;
    try {
      await delete_order(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Order deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: OrderResponse, newStatus: OrderStatus) => {
    try {
      const updated = await update_order_status(item.id, newStatus);
      setItems(items.map(i => i.id === updated.id ? updated : i));
      showToast('Status updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const paymentPillClass = (s: PaymentStatus) => {
    const map: Record<PaymentStatus, string> = {
      pending: 'pill pill-yellow',
      paid: 'pill pill-green',
      failed: 'pill pill-red',
      refunded: 'pill pill-gray'
    };
    return map[s];
  };

  const formatCurrency = (val: number) => `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'restaurant_name', header: 'Restaurant' },
    { key: 'total_amount', header: 'Total', render: v => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value as OrderStatus)}>
        {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
      </select>
    )},
    { key: 'payment_status', header: 'Payment', render: v => <span className={paymentPillClass(v as PaymentStatus)}>{String(v)}</span> },
    { key: 'delivery_partner_name', header: 'Partner', render: v => v ? String(v) : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => navigate(`/orders/${row.id}`)}>👁️</button>
        <button className="action-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Order</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Order # or customer" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as OrderStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Restaurant</label>
          <select value={filters.restaurant_id || ''} onChange={e => setFilters({ ...filters, restaurant_id: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Payment Status</label>
          <select value={filters.payment_status || ''} onChange={e => setFilters({ ...filters, payment_status: e.target.value as PaymentStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>From Date</label>
          <input type="date" value={filters.from_date || ''} onChange={e => setFilters({ ...filters, from_date: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input type="date" value={filters.to_date || ''} onChange={e => setFilters({ ...filters, to_date: e.target.value || undefined, page: 1 })} />
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          )}
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Order' : 'New Order'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            {!editItem && (
              <>
                <div className="form-group">
                  <label className="required">Restaurant</label>
                  <select value={form.restaurant_id} onChange={e => handleRestaurantChange(e.target.value)}>
                    <option value="">Select restaurant</option>
                    {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="required">Customer Name</label>
                    <input value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="required">Phone</label>
                    <input value={form.customer_phone} onChange={e => setForm({ ...form, customer_phone: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={form.customer_email || ''} onChange={e => setForm({ ...form, customer_email: e.target.value })} />
                </div>
              </>
            )}
            <div className="form-group">
              <label className="required">Delivery Address</label>
              <textarea value={editItem ? form.delivery_address : form.delivery_address} onChange={e => setForm({ ...form, delivery_address: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Delivery Instructions</label>
              <textarea value={form.delivery_instructions || ''} onChange={e => setForm({ ...form, delivery_instructions: e.target.value })} />
            </div>
            {!editItem && (
              <>
                <div className="form-group">
                  <label className="required">Payment Method</label>
                  <select value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value as PaymentMethod })}>
                    {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="required">Items</label>
                  <div className="items-manager">
                    {orderItems.map((item, index) => (
                      <div key={index} className="item-row">
                        <select value={item.menu_item_id} onChange={e => updateOrderItem(index, 'menu_item_id', e.target.value)}>
                          <option value="">Select item</option>
                          {menuItems.map(m => <option key={m.id} value={m.id}>{m.name} - ₹{m.price}</option>)}
                        </select>
                        <input type="number" min="1" max="50" value={item.quantity} onChange={e => updateOrderItem(index, 'quantity', e.target.value)} />
                        {orderItems.length > 1 && <button type="button" className="btn btn-sm btn-danger" onClick={() => removeOrderItem(index)}>✕</button>}
                      </div>
                    ))}
                    <button type="button" className="btn btn-sm btn-secondary" onClick={addOrderItem}>+ Add Item</button>
                  </div>
                </div>
              </>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}