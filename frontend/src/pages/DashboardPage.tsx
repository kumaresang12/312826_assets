import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_orders } from '../api-client';
import type { DashboardStats, OrderResponse, Period } from '../types';
import { PERIOD_OPTIONS, ORDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('today');
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, ordersData] = await Promise.all([
        get_dashboard_stats({ period }),
        list_orders({ page_size: 5, order: 'desc' }),
      ]);
      setStats(statsData);
      setRecentOrders(ordersData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [period]);

  const formatCurrency = (value: number) => `$${value.toFixed(2)}`;
  const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;

  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = {
      pending: 'pill-yellow',
      confirmed: 'pill-blue',
      preparing: 'pill-orange',
      ready: 'pill-purple',
      picked_up: 'pill-indigo',
      delivered: 'pill-green',
      cancelled: 'pill-red',
    };
    return classes[status] || 'pill-gray';
  };

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'restaurant_name', header: 'Restaurant' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${getStatusPillClass(String(value))}`}>{String(value)}</span>,
    },
    {
      key: 'total_amount',
      header: 'Total',
      render: (value) => formatCurrency(Number(value)),
    },
    {
      key: 'created_at',
      header: 'Time',
      render: (value) => new Date(String(value)).toLocaleTimeString(),
    },
  ];

  if (loading && !stats) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <select
            className="filter-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            {PERIOD_OPTIONS.map((p) => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
          <button className="refresh-btn" onClick={loadData} title="Refresh">🔄</button>
        </div>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.total_orders}</div>
          </div>
          <div
            className="stat-card clickable"
            onClick={() => navigate('/orders?status=pending')}
          >
            <div className="stat-label">Pending Orders</div>
            <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.pending_orders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Revenue</div>
            <div className="stat-value">{formatCurrency(stats.total_revenue)}</div>
          </div>
          <div
            className="stat-card clickable"
            onClick={() => navigate('/restaurants?status=active')}
          >
            <div className="stat-label">Active Restaurants</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.active_restaurants}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Completed Orders</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.completed_orders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Cancelled Orders</div>
            <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.cancelled_orders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Avg Order Value</div>
            <div className="stat-value">{formatCurrency(stats.average_order_value)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">On-Time Delivery</div>
            <div className="stat-value">{formatPercent(stats.on_time_delivery_rate)}</div>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="section-title">Recent Orders</h2>
        {recentOrders.length === 0 ? (
          <div className="empty-state">No recent orders</div>
        ) : (
          <DataTable
            data={recentOrders}
            columns={columns}
            keyField="id"
            onRowClick={(order) => setSelectedOrder(order)}
          />
        )}
      </div>

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Order {selectedOrder.order_number}</h3>
              <button className="icon-btn" onClick={() => setSelectedOrder(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Customer</div>
                  <div className="detail-value">{selectedOrder.customer_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Phone</div>
                  <div className="detail-value">{selectedOrder.customer_phone}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Restaurant</div>
                  <div className="detail-value">{selectedOrder.restaurant_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value">
                    <span className={`pill ${getStatusPillClass(selectedOrder.status)}`}>{selectedOrder.status}</span>
                  </div>
                </div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                  <div className="detail-label">Delivery Address</div>
                  <div className="detail-value">{selectedOrder.delivery_address}</div>
                </div>
              </div>
              <div style={{ marginTop: '1rem' }}>
                <div className="detail-label">Items</div>
                <div className="order-items-list">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="order-item-row">
                      <span className="order-item-qty">{item.quantity}x</span>
                      <span style={{ flex: 1 }}>{item.menu_item_name}</span>
                      <span>{formatCurrency(item.subtotal)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: '1rem', borderTop: '1px solid var(--gray-200)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>{formatCurrency(selectedOrder.subtotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Delivery Fee:</span>
                  <span>{formatCurrency(selectedOrder.delivery_fee)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginTop: '0.5rem' }}>
                  <span>Total:</span>
                  <span>{formatCurrency(selectedOrder.total_amount)}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedOrder(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}