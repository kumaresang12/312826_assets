import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_order, update_order, get_restaurants, get_delivery_partners } from '../api-client';
import type { OrderResponse, OrderUpdateRequest, RestaurantResponse, DeliveryPartnerResponse } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantResponse | null>(null);
  const [partner, setPartner] = useState<DeliveryPartnerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<OrderUpdateRequest>({
    status: undefined,
    delivery_partner_id: undefined,
  });

  const loadOrder = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await get_order(id);
      setOrder(data);
      setForm({
        status: data.status,
        delivery_partner_id: data.delivery_partner_id,
      });

      // Load restaurant details
      try {
        const restaurantData = await get_restaurants({ page_size: 100 });
        const foundRestaurant = restaurantData.data.find(r => r.id === data.restaurant_id);
        setRestaurant(foundRestaurant || null);
      } catch (err) {
        console.error('Failed to load restaurant:', err);
      }

      // Load partner details if assigned
      if (data.delivery_partner_id) {
        try {
          const partnerData = await get_delivery_partners({ page_size: 100 });
          const foundPartner = partnerData.data.find(p => p.id === data.delivery_partner_id);
          setPartner(foundPartner || null);
        } catch (err) {
          console.error('Failed to load partner:', err);
        }
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handleEdit = async () => {
    if (!order) return;
    try {
      const updated = await update_order(order.id, form);
      setOrder(updated);
      setShowEditModal(false);
      setToast('Order updated successfully');
      // Reload data to get updated relationships
      loadOrder();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getStatusBadge = (status: string) => {
    let className = 'badge-secondary';
    switch (status) {
      case 'pending': className = 'badge-warning'; break;
      case 'confirmed': className = 'badge-info'; break;
      case 'preparing': className = 'badge-purple'; break;
      case 'ready': className = 'badge-teal'; break;
      case 'picked_up': className = 'badge-info'; break;
      case 'delivered': className = 'badge-success'; break;
      case 'cancelled': className = 'badge-error'; break;
    }
    return <span className={`badge ${className}`}>{status}</span>;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Order Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
              <div className="loading-spinner"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Order Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--color-error)', textAlign: 'center', padding: '2rem' }}>
              {error || 'Order not found'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Order #{order.order_number}</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Order Information</h3>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Order Number</div>
                <div className="detail-value">{order.order_number}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">{getStatusBadge(order.status)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Restaurant</div>
                <div className="detail-value">{restaurant ? restaurant.name : order.restaurant_id}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Delivery Partner</div>
                <div className="detail-value">{partner ? partner.name : order.delivery_partner_id || 'Not assigned'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Created At</div>
                <div className="detail-value">{new Date(order.created_at).toLocaleString()}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Updated At</div>
                <div className="detail-value">{new Date(order.updated_at).toLocaleString()}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Customer Information</h3>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Name</div>
                <div className="detail-value">{order.customer_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Phone</div>
                <div className="detail-value">{order.customer_phone}</div>
              </div>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-item">
                <div className="detail-label">Delivery Address</div>
                <div className="detail-value">{order.delivery_address}</div>
              </div>
            </div>
            {order.special_instructions && (
              <div style={{ marginTop: '1rem' }}>
                <div className="detail-item">
                  <div className="detail-label">Special Instructions</div>
                  <div className="detail-value">{order.special_instructions}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Order Summary</h3>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Subtotal</div>
                <div className="detail-value">₹{order.subtotal.toFixed(2)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Delivery Fee</div>
                <div className="detail-value">₹{order.delivery_fee.toFixed(2)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Total Amount</div>
                <div className="detail-value" style={{ fontWeight: 'bold', fontSize: '1.125rem' }}>
                  ₹{order.total_amount.toFixed(2)}
                </div>
              </div>
            </div>
            {order.estimated_delivery_time && (
              <div style={{ marginTop: '1rem' }}>
                <div className="detail-item">
                  <div className="detail-label">Estimated Delivery</div>
                  <div className="detail-value">{new Date(order.estimated_delivery_time).toLocaleString()}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-header">
            <h3 className="card-title">Order Items</h3>
          </div>
          <div className="card-content">
            <table className="table">
              <thead>
                <tr>
                  <th>Item Name</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={index}>
                    <td>{item.name}</td>
                    <td>{item.quantity}</td>
                    <td>₹{item.price.toFixed(2)}</td>
                    <td>₹{(item.quantity * item.price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Order</h3>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status || ''}
                  onChange={(e) => setForm({ ...form, status: e.target.value as OrderStatus })}
                >
                  {ORDER_STATUS_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button className="btn-icon" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}