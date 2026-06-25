import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_order, update_order, update_order_status, assign_delivery_partner, list_delivery_partners } from '../api-client';
import type { OrderResponse, OrderUpdate, OrderStatus, DeliveryPartnerResponse } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [partners, setPartners] = useState<DeliveryPartnerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [form, setForm] = useState<OrderUpdate>({});
  const [selectedPartner, setSelectedPartner] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [ord, pts] = await Promise.all([
          get_order(id),
          list_delivery_partners({ status: 'available', page_size: 50 })
        ]);
        setOrder(ord);
        setPartners(pts.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const openEdit = () => {
    if (!order) return;
    setForm({
      delivery_address: order.delivery_address,
      delivery_instructions: order.delivery_instructions || ''
    });
    setEditModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_order(id, form);
      setOrder(updated);
      setEditModalOpen(false);
      showToast('Order updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: OrderStatus) => {
    if (!id) return;
    try {
      const updated = await update_order_status(id, newStatus);
      setOrder(updated);
      showToast('Status updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const openAssign = () => {
    setSelectedPartner('');
    setAssignModalOpen(true);
  };

  const handleAssign = async () => {
    if (!id || !selectedPartner) return;
    setSaving(true);
    try {
      const updated = await assign_delivery_partner(id, selectedPartner);
      setOrder(updated);
      setAssignModalOpen(false);
      showToast('Partner assigned');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (val: number) => `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const statusPillClass = (s: OrderStatus) => {
    const map: Record<OrderStatus, string> = {
      pending: 'pill pill-yellow',
      confirmed: 'pill pill-blue',
      preparing: 'pill pill-orange',
      out_for_delivery: 'pill pill-purple',
      delivered: 'pill pill-green',
      cancelled: 'pill pill-red'
    };
    return map[s];
  };

  const paymentPillClass = (s: string) => {
    const map: Record<string, string> = {
      pending: 'pill pill-yellow',
      paid: 'pill pill-green',
      failed: 'pill pill-red',
      refunded: 'pill pill-gray'
    };
    return map[s] || 'pill pill-gray';
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!order) return <div className="error">Order not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Order #{order.order_number}</h1>
          <p className="detail-subtitle">{order.restaurant_name} • {formatDate(order.created_at)}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          {!order.delivery_partner_id && order.status !== 'cancelled' && order.status !== 'delivered' && (
            <button className="btn btn-primary" onClick={openAssign}>Assign Partner</button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <label>Status</label>
            <p>
              <select className="inline-select" value={order.status} onChange={e => handleStatusChange(e.target.value as OrderStatus)}>
                {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </p>
          </div>
          <div className="detail-item"><label>Payment Status</label><p><span className={paymentPillClass(order.payment_status)}>{order.payment_status}</span></p></div>
          <div className="detail-item"><label>Payment Method</label><p>{order.payment_method.toUpperCase()}</p></div>
          <div className="detail-item"><label>Customer Name</label><p>{order.customer_name}</p></div>
          <div className="detail-item"><label>Customer Phone</label><p>{order.customer_phone}</p></div>
          <div className="detail-item"><label>Customer Email</label><p>{order.customer_email || '-'}</p></div>
          <div className="detail-item"><label>Delivery Partner</label><p>{order.delivery_partner_name || 'Not assigned'}</p></div>
          <div className="detail-item"><label>Est. Delivery</label><p>{order.estimated_delivery_time ? formatDate(order.estimated_delivery_time) : '-'}</p></div>
          <div className="detail-item"><label>Actual Delivery</label><p>{order.actual_delivery_time ? formatDate(order.actual_delivery_time) : '-'}</p></div>
        </div>
        <div className="detail-item" style={{ marginTop: '1rem' }}>
          <label>Delivery Address</label>
          <p>{order.delivery_address}</p>
        </div>
        {order.delivery_instructions && (
          <div className="detail-item" style={{ marginTop: '0.5rem' }}>
            <label>Delivery Instructions</label>
            <p>{order.delivery_instructions}</p>
          </div>
        )}
      </div>
      <h2 className="section-title">Order Items</h2>
      <div className="card">
        <div className="order-items-list">
          {order.items.map((item, idx) => (
            <div key={idx} className="order-item">
              <div>
                <strong>{item.menu_item_name}</strong>
                <span style={{ color: 'var(--text-light)', marginLeft: '0.5rem' }}>x{item.quantity}</span>
              </div>
              <div>{formatCurrency(item.subtotal)}</div>
            </div>
          ))}
        </div>
        <div className="order-totals">
          <div className="order-total-row"><span>Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
          <div className="order-total-row"><span>Delivery Fee</span><span>{formatCurrency(order.delivery_fee)}</span></div>
          <div className="order-total-row"><span>Taxes</span><span>{formatCurrency(order.taxes)}</span></div>
          <div className="order-total-row final"><span>Total</span><span>{formatCurrency(order.total_amount)}</span></div>
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Order</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label>Delivery Address</label>
              <textarea value={form.delivery_address || ''} onChange={e => setForm({ ...form, delivery_address: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Delivery Instructions</label>
              <textarea value={form.delivery_instructions || ''} onChange={e => setForm({ ...form, delivery_instructions: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {assignModalOpen && (
        <div className="modal-overlay" onClick={() => setAssignModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Delivery Partner</h2>
              <button className="modal-close" onClick={() => setAssignModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="required">Select Partner</label>
              <select value={selectedPartner} onChange={e => setSelectedPartner(e.target.value)}>
                <option value="">Choose a partner</option>
                {partners.map(p => (
                  <option key={p.id} value={p.id}>{p.name} - {p.vehicle_type} ({p.vehicle_number})</option>
                ))}
              </select>
            </div>
            {partners.length === 0 && (
              <p style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>No available partners at the moment.</p>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setAssignModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={saving || !selectedPartner}>{saving ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}