import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_order, get_order_items, update_order, cancel_order, add_order_item, remove_order_item, get_products } from '../api-client';
import type { OrderResponse, OrderItemResponse, OrderStatus, ProductResponse, OrderItemCreate } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusClass = (status: string): string => {
  const map: Record<string, string> = {
    CART_ACTIVE: 'status-gray', CHECKOUT_INITIATED: 'status-blue', ORDER_CONFIRMED: 'status-indigo',
    READY_FOR_FULFILLMENT: 'status-yellow', SYNCED_TO_ERP: 'status-purple', FULFILLMENT_IN_PROGRESS: 'status-cyan',
    SHIPPED: 'status-green', CANCELLED: 'status-red',
  };
  return map[status] || 'status-gray';
};
export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [items, setItems] = useState<OrderItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showAddItem, setShowAddItem] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [itemForm, setItemForm] = useState<OrderItemCreate>({ product_id: '', quantity: 1 });
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [orderData, itemsData] = await Promise.all([get_order(id), get_order_items(id)]);
        setOrder(orderData);
        setItems(itemsData.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleStatusChange = async (status: OrderStatus) => {
    if (!order) return;
    try {
      const updated = await update_order(order.id, { status });
      setOrder(updated);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCancel = async () => {
    if (!order || !cancelReason) return;
    try {
      const updated = await cancel_order(order.id, { cancellation_reason: cancelReason });
      setOrder(updated);
      setShowCancel(false);
      setToast('Order cancelled');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openAddItem = async () => {
    try {
      const data = await get_products({ status: 'ACTIVE', page_size: 100 });
      setProducts(data.items);
      setItemForm({ product_id: '', quantity: 1 });
      setShowAddItem(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAddItem = async () => {
    if (!order || !itemForm.product_id) return;
    try {
      const newItem = await add_order_item(order.id, itemForm);
      setItems((prev) => [...prev, newItem]);
      const updated = await get_order(order.id);
      setOrder(updated);
      setShowAddItem(false);
      setToast('Item added');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveItem = async (itemId: string) => {
    if (!order || !window.confirm('Remove this item?')) return;
    try {
      await remove_order_item(order.id, itemId);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      const updated = await get_order(order.id);
      setOrder(updated);
      setToast('Item removed');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!order) return <div className="card">Order not found</div>;
  const canCancel = !['SHIPPED', 'CANCELLED'].includes(order.status);
  const canAddItems = ['CART_ACTIVE', 'CHECKOUT_INITIATED'].includes(order.status);
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/orders')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">Order {order.order_number}</h1>
        </div>
        <div className="detail-actions">
          {canCancel && <button className="btn btn-danger" onClick={() => setShowCancel(true)}>Cancel Order</button>}
        </div>
      </div>
      <div className="card detail-section">
        <div className="section-title">Order Information</div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <select className="form-select" style={{ width: 'auto' }} value={order.status} onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}>
                {ORDER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Order Date</div>
            <div className="detail-value">{new Date(order.order_date).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Customer Email</div>
            <div className="detail-value">{order.customer_email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Customer Name</div>
            <div className="detail-value">{order.customer_name || '-'}</div>
          </div>
        </div>
      </div>
      <div className="card detail-section">
        <div className="section-title">Shipping Address</div>
        <div className="address-block">
          {order.shipping_address.street}<br />
          {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}<br />
          {order.shipping_address.country}
        </div>
      </div>
      <div className="card detail-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="section-title" style={{ border: 'none', margin: 0, padding: 0 }}>Order Items</div>
          {canAddItems && <button className="btn btn-secondary btn-sm" onClick={openAddItem}>+ Add Item</button>}
        </div>
        {items.length === 0 ? (
          <div className="empty-state">No items in this order</div>
        ) : (
          <table className="data-table" style={{ marginTop: '1rem' }}>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Line Total</th>
                {canAddItems && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.sku}</td>
                  <td>{item.product_name}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unit_price)}</td>
                  <td>{formatCurrency(item.line_total)}</td>
                  {canAddItems && (
                    <td>
                      <button className="action-btn danger" onClick={() => handleRemoveItem(item.id)}>🗑️</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="card detail-section">
        <div className="section-title">Order Totals</div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Subtotal</div>
            <div className="detail-value">{formatCurrency(order.subtotal)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Tax</div>
            <div className="detail-value">{formatCurrency(order.tax_total)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Shipping</div>
            <div className="detail-value">{formatCurrency(order.shipping_total)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Discount</div>
            <div className="detail-value">-{formatCurrency(order.discount_total)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Grand Total</div>
            <div className="detail-value" style={{ fontSize: '1.25rem', fontWeight: 700 }}>{formatCurrency(order.grand_total)}</div>
          </div>
        </div>
      </div>
      {order.cancellation_reason && (
        <div className="card detail-section" style={{ borderLeft: '4px solid var(--danger)' }}>
          <div className="section-title">Cancellation Reason</div>
          <p>{order.cancellation_reason}</p>
        </div>
      )}
      {showCancel && (
        <div className="modal-overlay" onClick={() => setShowCancel(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Cancel Order</h3>
              <button className="modal-close" onClick={() => setShowCancel(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Cancellation Reason</label>
                <textarea className="form-textarea" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Enter reason for cancellation..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCancel(false)}>Close</button>
              <button className="btn btn-danger" onClick={handleCancel} disabled={!cancelReason.trim()}>Cancel Order</button>
            </div>
          </div>
        </div>
      )}
      {showAddItem && (
        <div className="modal-overlay" onClick={() => setShowAddItem(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Item</h3>
              <button className="modal-close" onClick={() => setShowAddItem(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Product</label>
                <select className="form-select" value={itemForm.product_id} onChange={(e) => setItemForm({ ...itemForm, product_id: e.target.value })}>
                  <option value="">Select product...</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku}) - {formatCurrency(p.price)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Quantity</label>
                <input className="form-input" type="number" min="1" value={itemForm.quantity} onChange={(e) => setItemForm({ ...itemForm, quantity: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddItem(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddItem} disabled={!itemForm.product_id}>Add Item</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}