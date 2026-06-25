import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_orders, list_delivery_partners, assign_delivery_partner } from '../api-client';
import type { OrderResponse, DeliveryPartnerResponse } from '../types';

export default function AssignPartnerPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [partners, setPartners] = useState<DeliveryPartnerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [ordersRes, partnersRes] = await Promise.all([
          list_orders({ status: 'confirmed', page_size: 50 }),
          list_delivery_partners({ status: 'available', page_size: 50 })
        ]);
        setOrders(ordersRes.items.filter(o => !o.delivery_partner_id));
        setPartners(partnersRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const handleAssign = async (orderId: string, partnerId: string) => {
    setAssigning(orderId);
    try {
      await assign_delivery_partner(orderId, partnerId);
      setOrders(orders.filter(o => o.id !== orderId));
      showToast('Partner assigned successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setAssigning(null);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assign Delivery Partners</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
      </div>
      {orders.length === 0 ? (
        <div className="empty-state">
          <p>No orders pending partner assignment.</p>
          <button className="btn btn-primary" onClick={() => navigate('/orders')}>View All Orders</button>
        </div>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Restaurant</th>
                <th>Address</th>
                <th>Assign Partner</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.id}>
                  <td>{order.order_number}</td>
                  <td>{order.customer_name}</td>
                  <td>{order.restaurant_name}</td>
                  <td>{order.delivery_address.substring(0, 50)}...</td>
                  <td>
                    <select
                      className="inline-select"
                      disabled={assigning === order.id}
                      onChange={e => e.target.value && handleAssign(order.id, e.target.value)}
                      defaultValue=""
                    >
                      <option value="">{assigning === order.id ? 'Assigning...' : 'Select partner'}</option>
                      {partners.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.vehicle_type})</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}