import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_order, update_order_status, assign_rider_to_order, list_available_riders } from '../api-client';
import type { OrderDetailResponse, OrderStatusUpdate, RiderResponse } from '../types';
import { ORDER_STATUS_UPDATE_OPTIONS } from '../types';
export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [statusModal, setStatusModal] = useState(false);
  const [riderModal, setRiderModal] = useState(false);
  const [riders, setRiders] = useState<RiderResponse[]>([]);
  const [selectedRider, setSelectedRider] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatusUpdate | ''>('');
  const [updating, setUpdating] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_order(id);
        setOrder(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleUpdateStatus = async () => {
    if (!id || !selectedStatus) return;
    setUpdating(true);
    try {
      await update_order_status(id, { status: selectedStatus });
      const updated = await get_order(id);
      setOrder(updated);
      setToast('Status updated');
      setStatusModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(false);
    }
  };
  const openRiderModal = async () => {
    setRiderModal(true);
    try {
      const data = await list_available_riders({ status: 'available' });
      setRiders(data.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAssignRider = async () => {
    if (!id || !selectedRider) return;
    setUpdating(true);
    try {
      await assign_rider_to_order(id, { rider_id: selectedRider });
      const updated = await get_order(id);
      setOrder(updated);
      setToast('Rider assigned');
      setRiderModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!order) return null;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/orders')}>← Back</button>
          <h1 className="page-title">Order #{order.order_number}</h1>
          <span className={`status-pill status-${order.status}`}>{order.status.replace('_', ' ')}</span>
          {order.is_late && <span className="late-badge">LATE {order.delay_minutes}m</span>}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => setStatusModal(true)}>Update Status</button>
          {order.status === 'ready' && !order.rider_id && (
            <button className="btn btn-primary" onClick={openRiderModal}>Assign Rider</button>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Order Details</h3>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Customer</div>
            <div className="detail-value">{order.customer_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{order.customer_phone}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Address</div>
            <div className="detail-value">{order.delivery_address}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Payment</div>
            <div className="detail-value">{order.payment_method.toUpperCase()} - {order.payment_status}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Est. Delivery</div>
            <div className="detail-value">{new Date(order.estimated_delivery_time).toLocaleString()}</div>
          </div>
          {order.actual_delivery_time && (
            <div className="detail-item">
              <div className="detail-label">Actual Delivery</div>
              <div className="detail-value">{new Date(order.actual_delivery_time).toLocaleString()}</div>
            </div>
          )}
          <div className="detail-item">
            <div className="detail-label">Special Instructions</div>
            <div className="detail-value">{order.special_instructions || '—'}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Rider</h3>
        {order.rider_id ? (
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{order.rider_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{order.rider_phone}</div>
            </div>
          </div>
        ) : (
          <div className="empty-state">No rider assigned</div>
        )}
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Order Items</h3>
        <div className="order-items">
          {order.items.map(item => (
            <div key={item.id} className="order-item">
              <div>
                <strong>{item.menu_item_name}</strong> × {item.quantity}
                {item.notes && <div style={{ fontSize: '0.875rem', color: 'var(--color-text-light)' }}>{item.notes}</div>}
              </div>
              <div>CHF {item.total_price.toFixed(2)}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <span>Subtotal</span><span>CHF {order.subtotal.toFixed(2)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <span>Delivery Fee</span><span>CHF {order.delivery_fee.toFixed(2)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <span>Tax</span><span>CHF {order.tax_amount.toFixed(2)}</span>
          </div>
          {order.discount_amount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', color: 'var(--color-success)' }}>
              <span>Discount</span><span>-CHF {order.discount_amount.toFixed(2)}</span>
            </div>
          )}
          {order.compensation_amount && order.compensation_amount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', color: 'var(--color-warning)' }}>
              <span>Compensation</span><span>-CHF {order.compensation_amount.toFixed(2)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600', fontSize: '1.125rem', marginTop: '0.5rem' }}>
            <span>Total</span><span>CHF {order.total_amount.toFixed(2)}</span>
          </div>
        </div>
      </div>
      {statusModal && (
        <div className="modal-overlay" onClick={() => setStatusModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Status</h2>
              <button className="modal-close" onClick={() => setStatusModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">New Status</label>
              <select className="form-select" value={selectedStatus} onChange={e => setSelectedStatus(e.target.value as OrderStatusUpdate)}>
                <option value="">Select status...</option>
                {ORDER_STATUS_UPDATE_OPTIONS.filter(s => s !== order.status).map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setStatusModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={!selectedStatus || updating} onClick={handleUpdateStatus}>
                {updating ? 'Updating...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {riderModal && (
        <div className="modal-overlay" onClick={() => setRiderModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Rider</h2>
              <button className="modal-close" onClick={() => setRiderModal(false)}>×</button>
            </div>
            {riders.length === 0 ? <div className="empty-state">No available riders</div> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {riders.map(r => (
                  <div key={r.id} className={`rider-card ${selectedRider === r.id ? 'selected' : ''}`} onClick={() => setSelectedRider(r.id)}>
                    <div className="rider-info">
                      <div className="rider-name">{r.name}</div>
                      <div className="rider-stats">⭐ {r.rating.toFixed(1)} · {r.total_deliveries} deliveries</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setRiderModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={!selectedRider || updating} onClick={handleAssignRider}>
                {updating ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}