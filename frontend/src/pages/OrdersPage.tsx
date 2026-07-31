import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_orders, get_order, update_order } from '../api-client';
import type { OrderResponse, OrderListParams, OrderStatus } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
import { BASE } from '../api-client';

export default function OrdersPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<OrderListParams>({ page: 1, page_size: 10 });
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [newStatus, setNewStatus] = useState<OrderStatus | ''>('');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await list_orders(filters);
      setOrders(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadOrder = async (orderId: string) => {
    setLoading(true);
    try {
      const order = await get_order(orderId);
      setSelectedOrder(order);
      setTrackingNumber(order.tracking_number || '');
      setNewStatus(order.status);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      loadOrder(id);
    } else {
      loadOrders();
    }
  }, [id, filters]);

  const handleUpdateOrder = async () => {
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      const updated = await update_order(selectedOrder.id, {
        status: newStatus || undefined,
        tracking_number: trackingNumber || undefined
      });
      setSelectedOrder(updated);
      setToast('Order updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusPill = (status: OrderStatus) => {
    const cls = `pill order-status-${status}`;
    return <span className={cls}>{status}</span>;
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  if (selectedOrder) {
    return (
      <div>
        <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedOrder(null); navigate('/orders'); }}
          style={{ marginBottom: '1rem' }}>← Back to Orders</button>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Order {selectedOrder.order_number}</h2>
            {getStatusPill(selectedOrder.status)}
          </div>
          <div className="detail-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="detail-item">
              <div className="detail-label">Order Date</div>
              <div className="detail-value">{new Date(selectedOrder.created_at).toLocaleDateString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Customer Email</div>
              <div className="detail-value">{selectedOrder.customer_email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Amount</div>
              <div className="detail-value">${selectedOrder.total_amount.toFixed(2)}</div>
            </div>
            {selectedOrder.tracking_number && (
              <div className="detail-item">
                <div className="detail-label">Tracking Number</div>
                <div className="detail-value">{selectedOrder.tracking_number}</div>
              </div>
            )}
          </div>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Items</h3>
          {selectedOrder.items.map(item => (
            <div key={item.id} className="cart-item">
              <img src={item.product_image || `${BASE}/placeholder.jpg`} alt={item.product_name} className="cart-item-image" />
              <div className="cart-item-details">
                <div className="cart-item-name">{item.product_name}</div>
                {item.sku && <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>SKU: {item.sku}</div>}
                <div className="cart-item-price">${item.unit_price.toFixed(2)} × {item.quantity}</div>
              </div>
              <div style={{ fontWeight: 600 }}>${item.subtotal.toFixed(2)}</div>
            </div>
          ))}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>Shipping Address</h3>
              <div style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>
                {selectedOrder.shipping_address.address_line1}<br />
                {selectedOrder.shipping_address.address_line2 && <>{selectedOrder.shipping_address.address_line2}<br /></>}
                {selectedOrder.shipping_address.city}, {selectedOrder.shipping_address.state} {selectedOrder.shipping_address.postal_code}<br />
                {selectedOrder.shipping_address.country}
              </div>
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>Order Summary</h3>
              <div className="cart-summary-row"><span>Subtotal</span><span>${selectedOrder.subtotal.toFixed(2)}</span></div>
              <div className="cart-summary-row"><span>Tax</span><span>${selectedOrder.tax_amount.toFixed(2)}</span></div>
              <div className="cart-summary-row"><span>Shipping</span><span>${selectedOrder.shipping_amount.toFixed(2)}</span></div>
              <div className="cart-summary-row cart-summary-total"><span>Total</span><span>${selectedOrder.total_amount.toFixed(2)}</span></div>
            </div>
          </div>
          <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Update Order</h3>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Status</label>
                <select className="form-select" value={newStatus} onChange={(e) => setNewStatus(e.target.value as OrderStatus)}>
                  {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ margin: 0, flex: 1 }}>
                <label className="form-label">Tracking Number</label>
                <input type="text" className="form-input" value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)} placeholder="Enter tracking number" />
              </div>
              <button className="btn btn-primary" onClick={handleUpdateOrder} disabled={updating}
                style={{ alignSelf: 'flex-end' }}>
                {updating ? 'Saving...' : 'Update Order'}
              </button>
            </div>
          </div>
        </div>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'created_at', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'items', header: 'Items', render: (v) => `${(v as OrderResponse['items']).length} item(s)` },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as OrderStatus) },
    { key: 'total_amount', header: 'Total', render: (v) => `$${Number(v).toFixed(2)}` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); navigate(`/orders/${row.id}`); }}>
        View Details
      </button>
    )}
  ];

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Order History</h2>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-input" value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as OrderStatus || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Order # or email"
            value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
      </div>
      {orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <div className="empty-state-title">No orders yet</div>
          <p style={{ marginBottom: '1rem' }}>Your order history will appear here</p>
          <button className="btn btn-primary" onClick={() => navigate('/products')}>Start Shopping</button>
        </div>
      ) : (
        <>
          <DataTable<OrderResponse> data={orders} columns={columns} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1}
                onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
              <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages} ({total} orders)</span>
              <button className="pagination-btn" disabled={page === totalPages}
                onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          )}
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}