import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_orders, create_order, update_order, delete_order, list_time_slots, list_menu_items, list_subscriptions, list_office_clusters } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { OrderResponse, OrderCreate, OrdersListParams, TimeSlotResponse, MenuItemResponse, SubscriptionResponse, OfficeClusterResponse, OrderItemInput } from '../types';
import { ORDER_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
export default function OrdersPage() {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialFilters: OrdersListParams = {
    page: 1,
    page_size: 20,
    status: searchParams.get('status') as OrdersListParams['status'] || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined
  };
  const [filters, setFilters] = useState<OrdersListParams>(initialFilters);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<OrderResponse | null>(null);
  const [timeSlots, setTimeSlots] = useState<TimeSlotResponse[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionResponse[]>([]);
  const [clusters, setClusters] = useState<OfficeClusterResponse[]>([]);
  const [formData, setFormData] = useState<OrderCreate>({
    customer_name: '', customer_email: '', delivery_address: '', time_slot_id: '', items: [], payment_method: 'card'
  });
  const [orderItems, setOrderItems] = useState<OrderItemInput[]>([{ menu_item_id: '', quantity: 1 }]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: OrdersListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_orders(params);
      setOrders(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadFormData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [slotsRes, itemsRes, subsRes, clustersRes] = await Promise.all([
        list_time_slots({ date: today }),
        list_menu_items({ page_size: 100, is_available: true }),
        list_subscriptions({ status: 'active', page_size: 100 }),
        list_office_clusters({ status: 'active', page_size: 100 })
      ]);
      setTimeSlots(slotsRes.items);
      setMenuItems(itemsRes.items);
      setSubscriptions(subsRes.items);
      setClusters(clustersRes.items);
    } catch (e) {
      console.error('Failed to load form data', e);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = async () => {
    setEditItem(null);
    await loadFormData();
    setFormData({ customer_name: '', customer_email: '', delivery_address: '', time_slot_id: '', items: [], payment_method: 'card' });
    setOrderItems([{ menu_item_id: '', quantity: 1 }]);
    setModalOpen(true);
  };
  const openEdit = async (order: OrderResponse) => {
    setEditItem(order);
    await loadFormData();
    setFormData({
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      customer_phone: order.customer_phone || undefined,
      delivery_address: order.delivery_address,
      time_slot_id: order.time_slot_id,
      subscription_id: order.subscription_id || undefined,
      cluster_id: order.cluster_id || undefined,
      items: order.items.map(i => ({ menu_item_id: i.menu_item_id, quantity: i.quantity, special_instructions: i.special_instructions })),
      payment_method: order.payment_method,
      special_instructions: order.special_instructions || undefined
    });
    setOrderItems(order.items.map(i => ({ menu_item_id: i.menu_item_id, quantity: i.quantity, special_instructions: i.special_instructions })));
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const submitData = { ...formData, items: orderItems.filter(i => i.menu_item_id) };
      if (editItem) {
        const updated = await update_order(editItem.id, { status: editItem.status, delivery_address: submitData.delivery_address, special_instructions: submitData.special_instructions });
        setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
        setToast('Order updated');
      } else {
        const created = await create_order(submitData);
        setOrders(prev => [created, ...prev]);
        setToast('Order created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await delete_order(id);
      setOrders(prev => prev.filter(o => o.id !== id));
      setToast('Order cancelled');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (order: OrderResponse, status: OrderResponse['status']) => {
    try {
      const updated = await update_order(order.id, { status });
      setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const addOrderItem = () => setOrderItems([...orderItems, { menu_item_id: '', quantity: 1 }]);
  const removeOrderItem = (idx: number) => setOrderItems(orderItems.filter((_, i) => i !== idx));
  const updateOrderItem = (idx: number, field: keyof OrderItemInput, value: string | number) => {
    setOrderItems(orderItems.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };
  const formatDateTime = (d: string) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const formatCurrency = (n: number) => `₹${n.toFixed(2)}`;
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'pending': return 'pill-gray';
      case 'confirmed': return 'pill-blue';
      case 'preparing': return 'pill-yellow';
      case 'ready': return 'pill-orange';
      case 'out_for_delivery': return 'pill-purple';
      case 'delivered': return 'pill-green';
      case 'cancelled': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const paymentStatusPillClass = (status: string) => {
    switch (status) {
      case 'pending': return 'pill-yellow';
      case 'completed': return 'pill-green';
      case 'failed': return 'pill-red';
      case 'refunded': return 'pill-gray';
      default: return 'pill-gray';
    }
  };
  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'delivery_address', header: 'Address', render: v => <span title={String(v)}>{String(v).substring(0, 30)}...</span> },
    { key: 'time_slot_time', header: 'Delivery Time', render: v => formatDateTime(String(v)) },
    { key: 'total_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'payment_status', header: 'Payment', render: v => <span className={`pill ${paymentStatusPillClass(String(v))}`}>{String(v)}</span> },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select
          className="inline-select"
          value={String(v)}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as OrderResponse['status'])}
        >
          {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )
    },
    { key: 'created_at', header: 'Created', render: v => formatDateTime(String(v)) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  void statusPillClass;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Order</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="input"
          placeholder="Search..."
          value={filters.search || ''}
          onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          className="select"
          value={filters.status || ''}
          onChange={e => setFilters({ ...filters, status: e.target.value as OrdersListParams['status'] || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input
          type="date"
          className="input"
          value={filters.date_from || ''}
          onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })}
        />
        <input
          type="date"
          className="input"
          value={filters.date_to || ''}
          onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })}
        />
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄</button>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading"><div className="spinner"></div>Loading...</div>
          ) : error ? (
            <div className="error">{error}</div>
          ) : (
            <>
              <DataTable data={orders} columns={columns} keyField="id" />
              <div className="pagination">
                <span className="pagination-info">Showing {orders.length} of {total}</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={orders.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Order' : 'New Order'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer Name <span>*</span></label>
                  <input className="form-input" required value={formData.customer_name} onChange={e => setFormData({ ...formData, customer_name: e.target.value })} disabled={!!editItem} />
                </div>
                <div className="form-group">
                  <label className="form-label">Customer Email <span>*</span></label>
                  <input className="form-input" type="email" required value={formData.customer_email} onChange={e => setFormData({ ...formData, customer_email: e.target.value })} disabled={!!editItem} />
                </div>
                <div className="form-group">
                  <label className="form-label">Customer Phone</label>
                  <input className="form-input" value={formData.customer_phone || ''} onChange={e => setFormData({ ...formData, customer_phone: e.target.value || undefined })} disabled={!!editItem} />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Address <span>*</span></label>
                  <input className="form-input" required value={formData.delivery_address} onChange={e => setFormData({ ...formData, delivery_address: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Time Slot <span>*</span></label>
                  <select className="form-select" required value={formData.time_slot_id} onChange={e => setFormData({ ...formData, time_slot_id: e.target.value })} disabled={!!editItem}>
                    <option value="">Select time slot</option>
                    {timeSlots.map(ts => <option key={ts.id} value={ts.id}>{formatDateTime(ts.slot_time)} ({ts.status})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Subscription</label>
                  <select className="form-select" value={formData.subscription_id || ''} onChange={e => setFormData({ ...formData, subscription_id: e.target.value || undefined })} disabled={!!editItem}>
                    <option value="">None</option>
                    {subscriptions.map(s => <option key={s.id} value={s.id}>{s.customer_name} - {s.plan_type}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Cluster</label>
                  <select className="form-select" value={formData.cluster_id || ''} onChange={e => setFormData({ ...formData, cluster_id: e.target.value || undefined })} disabled={!!editItem}>
                    <option value="">None</option>
                    {clusters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method <span>*</span></label>
                  <select className="form-select" required value={formData.payment_method} onChange={e => setFormData({ ...formData, payment_method: e.target.value as OrderCreate['payment_method'] })} disabled={!!editItem}>
                    {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                {!editItem && (
                  <div className="form-group">
                    <label className="form-label">Order Items <span>*</span></label>
                    <div className="order-items-list">
                      {orderItems.map((item, idx) => (
                        <div key={idx} className="order-item-row">
                          <div className="form-group">
                            <select
                              className="form-select"
                              value={item.menu_item_id}
                              onChange={e => updateOrderItem(idx, 'menu_item_id', e.target.value)}
                              required
                            >
                              <option value="">Select item</option>
                              {menuItems.map(mi => <option key={mi.id} value={mi.id}>{mi.name} - {formatCurrency(mi.price)}</option>)}
                            </select>
                          </div>
                          <div className="form-group" style={{ width: '80px' }}>
                            <input
                              className="form-input"
                              type="number"
                              min={1}
                              max={10}
                              value={item.quantity}
                              onChange={e => updateOrderItem(idx, 'quantity', Number(e.target.value))}
                            />
                          </div>
                          {orderItems.length > 1 && (
                            <button type="button" className="btn-icon remove-item-btn" onClick={() => removeOrderItem(idx)}>✕</button>
                          )}
                        </div>
                      ))}
                      <button type="button" className="btn btn-secondary btn-sm" onClick={addOrderItem}>+ Add Item</button>
                    </div>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Special Instructions</label>
                  <textarea className="form-textarea" value={formData.special_instructions || ''} onChange={e => setFormData({ ...formData, special_instructions: e.target.value || undefined })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}