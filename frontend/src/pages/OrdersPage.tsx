import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_orders, list_products, create_order, update_order, delete_order } from '../api-client';
import type { Order, OrderCreate, OrderUpdate, OrderListParams, OrderStatus, OrderItemCreate, Product } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<OrderListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState<OrderCreate>({
    customer_name: '',
    customer_email: '',
    shipping_address: '',
    notes: '',
    items: [{ product_id: '', quantity: 1 }]
  });
  const [editFormData, setEditFormData] = useState<OrderUpdate>({
    customer_name: '',
    customer_email: '',
    shipping_address: '',
    status: 'pending',
    notes: ''
  });
  const loadOrders = async (params: OrderListParams) => {
    setLoading(true);
    try {
      const res = await list_orders(params);
      setOrders(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  };
  const loadProducts = async () => {
    try {
      const res = await list_products({ page_size: 100, status: 'active' });
      setProducts(res.items);
    } catch (e) {
      console.error('Failed to load products', e);
    }
  };
  useEffect(() => {
    loadOrders(filters);
    loadProducts();
  }, [filters]);
  const showToast = (message: string, error = false) => {
    setToast({ message, error });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_order(formData);
      showToast('Order created successfully');
      setShowModal(false);
      resetForm();
      loadOrders(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleUpdate = async () => {
    if (!editingOrder) return;
    try {
      await update_order(editingOrder.id, editFormData);
      showToast('Order updated successfully');
      setShowModal(false);
      setEditingOrder(null);
      loadOrders(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleDelete = async (id: string, status: OrderStatus) => {
    if (status !== 'pending') {
      showToast('Only pending orders can be deleted', true);
      return;
    }
    if (!window.confirm('Are you sure you want to delete this order?')) return;
    try {
      await delete_order(id);
      showToast('Order deleted successfully');
      loadOrders(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const openEditModal = (order: Order) => {
    setEditingOrder(order);
    setEditFormData({
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      shipping_address: order.shipping_address,
      status: order.status,
      notes: order.notes || ''
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setFormData({
      customer_name: '',
      customer_email: '',
      shipping_address: '',
      notes: '',
      items: [{ product_id: '', quantity: 1 }]
    });
  };
  const addOrderItem = () => {
    setFormData(f => ({
      ...f,
      items: [...f.items, { product_id: '', quantity: 1 }]
    }));
  };
  const removeOrderItem = (index: number) => {
    setFormData(f => ({
      ...f,
      items: f.items.filter((_, i) => i !== index)
    }));
  };
  const updateOrderItem = (index: number, field: keyof OrderItemCreate, value: string | number) => {
    setFormData(f => ({
      ...f,
      items: f.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString();
  };
  const getStatusPill = (status: OrderStatus) => {
    const classes: Record<OrderStatus, string> = {
      pending: 'pill pill-yellow',
      confirmed: 'pill pill-blue',
      processing: 'pill pill-purple',
      shipped: 'pill pill-cyan',
      delivered: 'pill pill-green',
      cancelled: 'pill pill-red'
    };
    return <span className={classes[status]}>{status}</span>;
  };
  const columns: Column<Order>[] = [
    { key: 'order_number', header: 'Order Number' },
    { key: 'customer_name', header: 'Customer Name' },
    { key: 'customer_email', header: 'Customer Email' },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'total_amount', header: 'Total Amount', render: (v) => `$${Number(v).toFixed(2)}` },
    { key: 'created_at', header: 'Created At', render: (v) => formatDate(String(v)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => navigate(`/orders/${row.id}`)} title="View">👁️</button>
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button
            className="action-btn danger"
            onClick={() => handleDelete(row.id, row.status)}
            title="Delete"
            disabled={row.status !== 'pending'}
            style={{ opacity: row.status !== 'pending' ? 0.5 : 1 }}
          >🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingOrder(null); setShowModal(true); }}>
          + Add Order
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by order or customer..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as OrderStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input
          type="date"
          className="filter-input"
          value={filters.date_from || ''}
          onChange={(e) => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))}
          placeholder="From date"
        />
        <input
          type="date"
          className="filter-input"
          value={filters.date_to || ''}
          onChange={(e) => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))}
          placeholder="To date"
        />
      </div>
      <div className="card">
        <DataTable<Order>
          data={orders}
          columns={columns}
          loading={loading}
          emptyMessage="No orders found. Add your first order or adjust your filters."
        />
        {totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {orders.length} of {total} orders</span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}
              >
                Previous
              </button>
              <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: editingOrder ? '500px' : '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">{editingOrder ? 'Edit Order' : 'Add Order'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {editingOrder ? (
                <>
                  <div className="form-group">
                    <label className="form-label required">Customer Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editFormData.customer_name || ''}
                      onChange={(e) => setEditFormData(f => ({ ...f, customer_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Customer Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editFormData.customer_email || ''}
                      onChange={(e) => setEditFormData(f => ({ ...f, customer_email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Shipping Address</label>
                    <textarea
                      className="form-textarea"
                      value={editFormData.shipping_address || ''}
                      onChange={(e) => setEditFormData(f => ({ ...f, shipping_address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editFormData.status || 'pending'}
                      onChange={(e) => setEditFormData(f => ({ ...f, status: e.target.value as OrderStatus }))}
                    >
                      {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={editFormData.notes || ''}
                      onChange={(e) => setEditFormData(f => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label required">Customer Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.customer_name}
                      onChange={(e) => setFormData(f => ({ ...f, customer_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Customer Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={formData.customer_email}
                      onChange={(e) => setFormData(f => ({ ...f, customer_email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Shipping Address</label>
                    <textarea
                      className="form-textarea"
                      value={formData.shipping_address}
                      onChange={(e) => setFormData(f => ({ ...f, shipping_address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={formData.notes || ''}
                      onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Order Items</label>
                    {formData.items.map((item, idx) => (
                      <div key={idx} className="order-item-row">
                        <div className="form-group">
                          <select
                            className="form-select"
                            value={item.product_id}
                            onChange={(e) => updateOrderItem(idx, 'product_id', e.target.value)}
                          >
                            <option value="">Select Product</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.name} (${p.price})</option>)}
                          </select>
                        </div>
                        <div className="form-group">
                          <input
                            type="number"
                            className="form-input"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateOrderItem(idx, 'quantity', parseInt(e.target.value) || 1)}
                            placeholder="Qty"
                          />
                        </div>
                        {formData.items.length > 1 && (
                          <button type="button" className="remove-item-btn" onClick={() => removeOrderItem(idx)}>✕</button>
                        )}
                      </div>
                    ))}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addOrderItem}>+ Add Item</button>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingOrder ? handleUpdate : handleCreate}>
                {editingOrder ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.error ? 'error' : ''}`}>{toast.message}</div>}
    </div>
  );
}