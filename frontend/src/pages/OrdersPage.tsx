import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_orders, create_order, update_order_status, list_restaurants, list_menu_items } from '../api-client';
import type { OrderResponse, OrderCreate, OrderListParams, RestaurantResponse, MenuItemResponse, OrderStatus } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<OrderListParams>({ status: searchParams.get('status') as OrderStatus | undefined });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<OrderCreate>({ restaurant_id: '', customer_name: '', customer_email: '', customer_phone: '', delivery_address: '', items: [{ menu_item_id: '', quantity: 1 }] });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: OrderListParams) => {
    setLoading(true);
    try {
      const res = await list_orders(params);
      setOrders(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const load = async () => {
      try {
        const r = await list_restaurants({ page_size: 100 });
        setRestaurants(r.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadMenuForRestaurant = async (rid: string) => {
    if (!rid) { setMenuItems([]); return; }
    try {
      const m = await list_menu_items(rid, { page_size: 100 });
      setMenuItems(m.items.filter(i => i.is_available));
    } catch (e) {
      console.error(e);
    }
  };
  const openCreate = () => {
    setForm({ restaurant_id: '', customer_name: '', customer_email: '', customer_phone: '', delivery_address: '', items: [{ menu_item_id: '', quantity: 1 }] });
    setMenuItems([]);
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const created = await create_order(form);
      setOrders(prev => [created, ...prev]);
      setModalOpen(false);
      setToast('Order created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleStatusChange = async (o: OrderResponse, status: OrderStatus) => {
    try {
      const updated = await update_order_status(o.id, status);
      setOrders(prev => prev.map(x => x.id === updated.id ? updated : x));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const clearFilters = () => setFilters({});
  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { menu_item_id: '', quantity: 1 }] }));
  const removeItem = (idx: number) => setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
  const updateItem = (idx: number, key: string, val: string | number) => setForm(f => ({ ...f, items: f.items.map((item, i) => i === idx ? { ...item, [key]: val } : item) }));
  const statusPillClass = (s: OrderStatus) => {
    const map: Record<OrderStatus, string> = { pending: 'pill-yellow', confirmed: 'pill-blue', preparing: 'pill-orange', out_for_delivery: 'pill-purple', delivered: 'pill-green', cancelled: 'pill-red' };
    return map[s];
  };
  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'restaurant_name', header: 'Restaurant' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value as OrderStatus)}>
        {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
      </select>
    )},
    { key: 'total_amount', header: 'Total', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'estimated_delivery_time', header: 'ETA', render: v => new Date(String(v)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    { key: 'is_late', header: 'Late', render: v => v ? <span className="badge badge-late">LATE</span> : '—' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Order</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as OrderStatus || undefined }))}>
            <option value="">All</option>
            {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer Email</label>
          <input className="filter-input" value={filters.customer_email || ''} onChange={e => setFilters(f => ({ ...f, customer_email: e.target.value }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value }))} />
        </div>
        <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear</button>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <DataTable<OrderResponse>
          data={orders}
          columns={columns}
          onRowClick={o => navigate(`/orders/${o.id}`)}
          actions={o => (
            <div className="actions">
              <button className="icon-btn" onClick={() => navigate(`/orders/${o.id}`)}>👁️</button>
            </div>
          )}
        />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header"><h2 className="modal-title">New Order</h2><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Restaurant</label><select className="form-select" value={form.restaurant_id} onChange={e => { setForm(f => ({ ...f, restaurant_id: e.target.value, items: [{ menu_item_id: '', quantity: 1 }] })); loadMenuForRestaurant(e.target.value); }}><option value="">Select...</option>{restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Customer Name</label><input className="form-input" value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Customer Email</label><input type="email" className="form-input" value={form.customer_email} onChange={e => setForm(f => ({ ...f, customer_email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Customer Phone</label><input className="form-input" value={form.customer_phone} onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Delivery Address</label><input className="form-input" value={form.delivery_address} onChange={e => setForm(f => ({ ...f, delivery_address: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Special Instructions</label><textarea className="form-textarea" value={form.special_instructions || ''} onChange={e => setForm(f => ({ ...f, special_instructions: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Items</label>
                <div className="items-list">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="item-row">
                      <div className="form-group"><label className="form-label">Menu Item</label><select className="form-select" value={item.menu_item_id} onChange={e => updateItem(idx, 'menu_item_id', e.target.value)}><option value="">Select...</option>{menuItems.map(m => <option key={m.id} value={m.id}>{m.name} (${m.price.toFixed(2)})</option>)}</select></div>
                      <div className="form-group" style={{ width: '80px' }}><label className="form-label">Qty</label><input type="number" min={1} className="form-input" value={item.quantity} onChange={e => updateItem(idx, 'quantity', Number(e.target.value))} /></div>
                      <div className="form-group" style={{ flex: 1 }}><label className="form-label">Notes</label><input className="form-input" value={item.notes || ''} onChange={e => updateItem(idx, 'notes', e.target.value)} /></div>
                      {form.items.length > 1 && <button className="remove-item" onClick={() => removeItem(idx)}>✕</button>}
                    </div>
                  ))}
                  <button className="btn btn-secondary btn-sm add-item-btn" onClick={addItem}>+ Add Item</button>
                </div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Creating...' : 'Create Order'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}