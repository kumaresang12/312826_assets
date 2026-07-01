import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_orders, list_deliveries, list_riders } from '../api-client';
import type { OrderResponse, DeliveryResponse, RiderResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [recentOrders, setRecentOrders] = useState<OrderResponse[]>([]);
  const [activeDeliveries, setActiveDeliveries] = useState<DeliveryResponse[]>([]);
  const [availableRiders, setAvailableRiders] = useState<RiderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [ordersRes, deliveriesRes, ridersRes] = await Promise.all([
          list_orders({ page_size: 5, sort_by: 'created_at', order: 'desc' }),
          list_deliveries({ page_size: 10 }),
          list_riders({ status: 'available' })
        ]);
        setRecentOrders(ordersRes.items);
        setActiveDeliveries(deliveriesRes.items.filter(d => d.status !== 'delivered' && d.status !== 'failed'));
        setAvailableRiders(ridersRes.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'pill-gray', confirmed: 'pill-blue', preparing: 'pill-yellow',
      ready_for_pickup: 'pill-orange', out_for_delivery: 'pill-purple',
      delivered: 'pill-green', cancelled: 'pill-red'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace(/_/g, ' ')}</span>;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="loading"><div className="spinner" /></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stat-cards">
        <div className="stat-card" onClick={() => navigate('/orders')}>
          <div className="stat-label">Recent Orders</div>
          <div className="stat-value">{recentOrders.length}</div>
          <div className="stat-sublabel">Last 5 orders</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deliveries')}>
          <div className="stat-label">Active Deliveries</div>
          <div className="stat-value">{activeDeliveries.length}</div>
          <div className="stat-sublabel">In progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/riders?status=available')}>
          <div className="stat-label">Available Riders</div>
          <div className="stat-value">{availableRiders.length}</div>
          <div className="stat-sublabel">Ready to deliver</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Recent Orders</span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/orders')}>View All →</button>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {recentOrders.length === 0 ? (
              <div className="empty-state"><p>No recent orders</p></div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map(order => (
                    <tr key={order.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/orders/${order.id}`)}>
                      <td>{order.order_number}</td>
                      <td>{order.customer_name}</td>
                      <td>${order.total_amount?.toFixed(2)}</td>
                      <td>{getStatusPill(order.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Active Deliveries</span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/deliveries')}>View All →</button>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {activeDeliveries.length === 0 ? (
              <div className="empty-state"><p>No active deliveries</p></div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Delivery #</th>
                    <th>Rider</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activeDeliveries.slice(0, 5).map(d => (
                    <tr key={d.id}>
                      <td>{d.delivery_number}</td>
                      <td>{d.rider_name}</td>
                      <td>
                        <span className={`pill ${
                          d.status === 'assigned' ? 'pill-blue' :
                          d.status === 'picked_up' ? 'pill-yellow' :
                          d.status === 'in_transit' ? 'pill-purple' : 'pill-gray'
                        }`}>{d.status.replace(/_/g, ' ')}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}