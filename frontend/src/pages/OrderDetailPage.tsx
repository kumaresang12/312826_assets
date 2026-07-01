import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_order, cancel_order, add_cart_item } from '../api-client';
import type { OrderResponse, OrderStatus } from '../types';
import { SESSION_ID } from '../components/Layout';
import { BASE } from '../api-client';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const res = await get_order(id);
        setOrder(res);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCancel = async () => {
    if (!order || !window.confirm('Cancel this order?')) return;
    setCancelling(true);
    try {
      const res = await cancel_order(order.id);
      setOrder(res);
      setToast('Order cancelled');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    if (!order) return;
    setReordering(true);
    try {
      for (const item of order.items) {
        await add_cart_item({
          session_id: SESSION_ID,
          product_id: item.product_id,
          quantity: item.quantity,
          selected_size: item.selected_size as 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | null,
          selected_color: item.selected_color
        });
      }
      navigate('/cart');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setReordering(false);
    }
  };

  const getStatusClass = (status: OrderStatus): string => {
    return `badge status-${status}`;
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!order) {
    return (
      <div className="empty-state">
        <h3>Order not found</h3>
        <button className="btn btn-primary" onClick={() => navigate('/orders')}>
          Back to Orders
        </button>
      </div>
    );
  }

  const canCancel = order.status === 'pending' || order.status === 'confirmed';

  return (
    <div>
      <button className="btn btn-secondary" onClick={() => navigate('/orders')} style={{ marginBottom: '20px' }}>
        ← Back to Orders
      </button>
      <div className="page-header flex flex-between flex-center">
        <div>
          <h1>Order #{order.order_number}</h1>
          <p>Placed on {formatDate(order.created_at)}</p>
        </div>
        <span className={getStatusClass(order.status)} style={{ fontSize: '16px', padding: '8px 16px' }}>
          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </span>
      </div>
      <div className="grid grid-2" style={{ gap: '24px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>Order Items</h3>
          {order.items.map(item => (
            <div key={item.id} className="cart-item">
              <img
                className="cart-item-image"
                src={item.product_image || `${BASE}/placeholder-product.jpg`}
                alt={item.product_name}
              />
              <div className="cart-item-details">
                <div className="cart-item-title">{item.product_name}</div>
                <div className="cart-item-meta">
                  {item.selected_size && <span>Size: {item.selected_size}</span>}
                  {item.selected_size && item.selected_color && <span> • </span>}
                  {item.selected_color && <span>Color: {item.selected_color}</span>}
                </div>
                <div style={{ fontSize: '14px', color: '#64748b' }}>
                  ${item.unit_price.toFixed(2)} × {item.quantity}
                </div>
              </div>
              <div style={{ fontWeight: 600 }}>${item.subtotal.toFixed(2)}</div>
            </div>
          ))}
        </div>
        <div>
          <div className="card" style={{ marginBottom: '16px' }}>
            <h3 style={{ marginBottom: '16px' }}>Order Summary</h3>
            <div className="cart-summary-row">
              <span>Subtotal</span>
              <span>${order.subtotal.toFixed(2)}</span>
            </div>
            <div className="cart-summary-row">
              <span>Tax</span>
              <span>${order.tax.toFixed(2)}</span>
            </div>
            <div className="cart-summary-row">
              <span>Shipping</span>
              <span>{order.shipping === 0 ? 'Free' : `$${order.shipping.toFixed(2)}`}</span>
            </div>
            <div className="cart-summary-row total">
              <span>Total</span>
              <span>${order.total.toFixed(2)}</span>
            </div>
          </div>
          <div className="card" style={{ marginBottom: '16px' }}>
            <h3 style={{ marginBottom: '12px' }}>Shipping Address</h3>
            <p style={{ fontSize: '14px', lineHeight: 1.6 }}>
              {order.shipping_address.full_name}<br />
              {order.shipping_address.street}<br />
              {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}<br />
              {order.shipping_address.country}
              {order.shipping_address.phone && <><br />{order.shipping_address.phone}</>}
            </p>
          </div>
          <div className="card" style={{ marginBottom: '16px' }}>
            <h3 style={{ marginBottom: '12px' }}>Payment Method</h3>
            <p style={{ fontSize: '14px' }}>
              {order.payment_method.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </p>
          </div>
          {order.notes && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <h3 style={{ marginBottom: '12px' }}>Notes</h3>
              <p style={{ fontSize: '14px' }}>{order.notes}</p>
            </div>
          )}
          <div className="flex gap-8">
            <button
              className="btn btn-primary"
              onClick={handleReorder}
              disabled={reordering}
            >
              {reordering ? 'Adding...' : 'Reorder'}
            </button>
            {canCancel && (
              <button
                className="btn btn-danger"
                onClick={handleCancel}
                disabled={cancelling}
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.includes('cancelled') ? 'success' : 'error'}`}>{toast}</div>}
    </div>
  );
}