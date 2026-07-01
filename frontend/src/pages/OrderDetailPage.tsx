import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_order, update_order, update_order_status, create_delivery, list_riders, list_deliveries } from '../api-client';
import type { OrderResponse, OrderUpdate, OrderStatus, RiderResponse, DeliveryCreate, DeliveryResponse } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [delivery, setDelivery] = useState<DeliveryResponse | null>(null);
  const [riders, setRiders] = useState<RiderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [editForm, setEditForm] = useState<OrderUpdate>({});
  const [deliveryForm, setDeliveryForm] = useState<DeliveryCreate>({ order_id: '', rider_id: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const o = await get_order(id);
        setOrder(o);
        const deliveries = await list_deliveries({ search: o.order_number, page_size: 1 });
        if (deliveries.items.length > 0) setDelivery(deliveries.items[0]);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!order) return;
    setEditForm({
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      customer_email: order.customer_email,
      delivery_address: order.delivery_address,
      special_instructions: order.special_instructions,
      is_premium_delivery: order.is_premium_delivery
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_order(id, editForm);
      setOrder(updated);
      setShowEditModal(false);
      setToast('Order updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: OrderStatus) => {
    if (!id) return;
    try {
      const updated = await update_order_status(id, newStatus);
      setOrder(updated);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openDeliveryModal = async () => {
    if (!id) return;
    try {
      const res = await list_riders({ status: 'available', page_size: 100 });
      setRiders(res.items);
      setDeliveryForm({ order_id: id, rider_id: '' });
      setShowDeliveryModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateDelivery = async () => {
    setSaving(true);
    try {
      const created = await create_delivery(deliveryForm);
      setDelivery(created);
      setShowDeliveryModal(false);
      setToast('Delivery assigned');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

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
        <div className="page-header"><h1 className="page-title">Order Details</h1></div>
        <div className="loading"><div className="spinner" /></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Order not found</h1></div>
        <button className="btn btn-secondary" onClick={() => navigate('/orders')}>← Back</button>
      </div>
    );
  }

  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/orders')}>← Back</button>
          <h1 className="detail-title" style={{ marginTop: '0.5rem' }}>Order #{order.order_number}</h1>
          <p className="detail-subtitle">{order.restaurant_name} • {new Date(order.created_at).toLocaleString()}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {!delivery && <button className="btn btn-primary" onClick={openDeliveryModal}>Assign Delivery</button>}
          <button className="btn btn-secondary" onClick={openEditModal}>Edit Order</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Customer Info</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{order.customer_name}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{order.customer_phone}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{order.customer_email || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{order.delivery_address}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Order Status</h3>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(order.status)}</span></div>
          <div className="detail-row"><span className="detail-label">Change Status</span>
            <select className="select input-sm" value={order.status} onChange={e => handleStatusChange(e.target.value as OrderStatus)}>
              {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="detail-row"><span className="detail-label">Premium</span><span className="detail-value">{order.is_premium_delivery ? 'Yes' : 'No'}</span></div>
          <div className="detail-row"><span className="detail-label">Requested Time</span><span className="detail-value">{order.requested_delivery_time ? new Date(order.requested_delivery_time).toLocaleString() : '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Order Total</h3>
          <div className="detail-row"><span className="detail-label">Subtotal</span><span className="detail-value">${order.subtotal?.toFixed(2)}</span></div>
          <div className="detail-row"><span className="detail-label">Delivery Fee</span><span className="detail-value">${order.delivery_fee?.toFixed(2)}</span></div>
          <div className="detail-row"><span className="detail-label">Service Fee</span><span className="detail-value">${order.service_fee?.toFixed(2)}</span></div>
          <div className="detail-row" style={{ fontWeight: 600 }}><span className="detail-label">Total</span><span className="detail-value">${order.total_amount?.toFixed(2)}</span></div>
        </div>
        {delivery && (
          <div className="detail-section">
            <h3 className="detail-section-title">Delivery Info</h3>
            <div className="detail-row"><span className="detail-label">Delivery #</span><span className="detail-value">{delivery.delivery_number}</span></div>
            <div className="detail-row"><span className="detail-label">Rider</span><span className="detail-value">{delivery.rider_name}</span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill ${delivery.status === 'delivered' ? 'pill-green' : delivery.status === 'failed' ? 'pill-red' : 'pill-blue'}`}>{delivery.status}</span></span></div>
          </div>
        )}
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Order Items</div>
        <div className="card-body" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr>
            </thead>
            <tbody>
              {order.items?.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.menu_item_name}</td>
                  <td>{item.quantity}</td>
                  <td>${item.unit_price?.toFixed(2)}</td>
                  <td>${item.subtotal?.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {order.special_instructions && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-header">Special Instructions</div>
          <div className="card-body"><p>{order.special_instructions}</p></div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Order</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Customer Name</label>
                <input className="form-input" value={editForm.customer_name || ''} onChange={e => setEditForm(f => ({ ...f, customer_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Phone</label>
                <input className="form-input" value={editForm.customer_phone || ''} onChange={e => setEditForm(f => ({ ...f, customer_phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Email</label>
                <input className="form-input" type="email" value={editForm.customer_email || ''} onChange={e => setEditForm(f => ({ ...f, customer_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Delivery Address</label>
                <input className="form-input" value={editForm.delivery_address || ''} onChange={e => setEditForm(f => ({ ...f, delivery_address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Special Instructions</label>
                <textarea className="form-textarea" value={editForm.special_instructions || ''} onChange={e => setEditForm(f => ({ ...f, special_instructions: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.is_premium_delivery || false} onChange={e => setEditForm(f => ({ ...f, is_premium_delivery: e.target.checked }))} />
                  <span>Premium Delivery</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showDeliveryModal && (
        <div className="modal-overlay" onClick={() => setShowDeliveryModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Delivery</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowDeliveryModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rider <span className="required">*</span></label>
                <select className="form-select" value={deliveryForm.rider_id} onChange={e => setDeliveryForm(f => ({ ...f, rider_id: e.target.value }))}>
                  <option value="">Select rider</option>
                  {riders.map(r => <option key={r.id} value={r.id}>{r.name} - {r.zone}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Delivery Time</label>
                <input className="form-input" type="datetime-local" value={deliveryForm.estimated_delivery_time || ''} onChange={e => setDeliveryForm(f => ({ ...f, estimated_delivery_time: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={deliveryForm.notes || ''} onChange={e => setDeliveryForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDeliveryModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateDelivery} disabled={saving || !deliveryForm.rider_id}>{saving ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}