import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_order } from '../api-client';
import type { OrderResponse } from '../types';

export default function WebhookPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const orderId = searchParams.get('order_id');

  useEffect(() => {
    if (orderId) {
      get_order(orderId)
        .then(setOrder)
        .catch(() => setOrder(null))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [orderId]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="card" style={{ textAlign: 'center', maxWidth: '600px', margin: '2rem auto' }}>
      <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎉</div>
      <h1 style={{ marginBottom: '1rem', color: 'var(--success)' }}>Order Confirmed!</h1>
      <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>
        Thank you for your purchase. Your order has been received.
      </p>
      {order && (
        <div style={{ textAlign: 'left', background: 'var(--gray-50)', padding: '1.5rem', borderRadius: 'var(--radius)', marginBottom: '1.5rem' }}>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Order Number</div>
              <div className="detail-value">{order.order_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill order-status-${order.status}`}>{order.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total</div>
              <div className="detail-value">${order.total_amount.toFixed(2)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Items</div>
              <div className="detail-value">{order.items.length} item(s)</div>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        {order && (
          <button className="btn btn-primary" onClick={() => navigate(`/orders/${order.id}`)}>
            View Order Details
          </button>
        )}
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          Continue Shopping
        </button>
      </div>
    </div>
  );
}