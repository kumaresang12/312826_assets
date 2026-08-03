import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, OrderResponse } from '../types';
const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getOrderStatusClass = (status: string): string => {
  const map: Record<string, string> = {
    CART_ACTIVE: 'status-gray', CHECKOUT_INITIATED: 'status-blue', ORDER_CONFIRMED: 'status-indigo',
    READY_FOR_FULFILLMENT: 'status-yellow', SYNCED_TO_ERP: 'status-purple', FULFILLMENT_IN_PROGRESS: 'status-cyan',
    SHIPPED: 'status-green', CANCELLED: 'status-red',
  };
  return map[status] || 'status-gray';
};
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/orders')}>
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{stats.total_orders}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/orders')}>
          <div className="stat-label">Orders Today</div>
          <div className="stat-value">{stats.orders_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/orders?status=READY_FOR_FULFILLMENT')}>
          <div className="stat-label">Pending Fulfillment</div>
          <div className="stat-value warning">{stats.pending_fulfillment}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/inventory?low_stock=true')}>
          <div className="stat-label">Low Stock Items</div>
          <div className="stat-value danger">{stats.low_stock_items}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">{formatCurrency(stats.total_revenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Revenue Today</div>
          <div className="stat-value">{formatCurrency(stats.revenue_today)}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/reservations')}>
          <div className="stat-label">Active Reservations</div>
          <div className="stat-value">{stats.active_reservations}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem', fontWeight: 600 }}>Recent Orders</h2>
        {stats.recent_orders.length === 0 ? (
          <div className="empty-state">No recent orders</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Items</th>
                <th>Total</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_orders.map((order: OrderResponse) => (
                <tr key={order.id} className="clickable" onClick={() => navigate(`/orders/${order.id}`)}>
                  <td>{order.order_number}</td>
                  <td>{order.customer_email}</td>
                  <td><span className={`status-pill ${getOrderStatusClass(order.status)}`}>{order.status.replace(/_/g, ' ')}</span></td>
                  <td>{order.items_count}</td>
                  <td>{formatCurrency(order.grand_total)}</td>
                  <td>{new Date(order.order_date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}