import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_orders } from '../api-client';
import type { OrderResponse, OrderStatus } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
import { BASE } from '../api-client';

const DEMO_USER_ID = 'demo-user-' + Math.random().toString(36).substring(7);

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_orders({
          user_id: DEMO_USER_ID,
          status: statusFilter || undefined,
          page,
          page_size: 10
        });
        setOrders(res.items);
        setTotalPages(res.total_pages);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [statusFilter, page]);

  const getStatusClass = (status: OrderStatus): string => {
    return `badge status-${status}`;
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading && orders.length === 0) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1>My Orders</h1>
        <p>Track and manage your orders</p>
      </div>
      <div className="filters">
        <div className="form-group">
          <label>Status</label>
          <select
            className="select"
            value={statusFilter}
            onChange={e => {
              setStatusFilter(e.target.value as OrderStatus | '');
              setPage(1);
            }}
          >
            <option value="">All Orders</option>
            {ORDER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {orders.length === 0 ? (
        <div className="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
          </svg>
          <h3>No orders yet</h3>
          <p>Start shopping to see your orders here</p>
          <button className="btn btn-primary" onClick={() => navigate('/products')}>
            Browse Products
          </button>
        </div>
      ) : (
        <>
          {orders.map(order => (
            <div
              key={order.id}
              className="order-card"
              onClick={() => navigate(`/orders/${order.id}`)}
              style={{ cursor: 'pointer' }}
            >
              <div className="order-card-header">
                <div>
                  <div style={{ fontWeight: 600, marginBottom: '4px' }}>Order #{order.order_number}</div>
                  <div style={{ fontSize: '14px', color: '#64748b' }}>{formatDate(order.created_at)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <span className={getStatusClass(order.status)}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                  <span style={{ fontWeight: 600, fontSize: '18px' }}>${order.total.toFixed(2)}</span>
                </div>
              </div>
              <div className="order-items-preview">
                {order.items.slice(0, 4).map(item => (
                  <img
                    key={item.id}
                    className="order-item-thumb"
                    src={item.product_image || `${BASE}/placeholder-product.jpg`}
                    alt={item.product_name}
                  />
                ))}
                {order.items.length > 4 && (
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '8px',
                    background: '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '14px',
                    color: '#64748b'
                  }}>
                    +{order.items.length - 4}
                  </div>
                )}
              </div>
              <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: '#64748b' }}>
                  {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                </span>
                <button className="btn btn-secondary btn-sm" onClick={e => { e.stopPropagation(); navigate(`/orders/${order.id}`); }}>
                  View Details
                </button>
              </div>
            </div>
          ))}
          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}