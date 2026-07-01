import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_order, update_order, update_order_status, list_drivers } from '../api-client';
import type { OrderResponse, OrderUpdate, DriverResponse, OrderStatus } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [driverModal, setDriverModal] = useState(false);
  const [form, setForm] = useState<OrderUpdate>({});
  const [selectedDriver, setSelectedDriver] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const o = await get_order(id);
        setOrder(o);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    const load = async () => {
      try {
        const d = await list_drivers({ status: 'available', page_size: 100 });
        setDrivers(d.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!order) return;
    setForm({ special_instructions: order.special_instructions });
    setEditModal(true);
  };
  const saveOrder = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_order(id, form);
      setOrder(updated);
      setEditModal(false);
      setToast('Order updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleStatusChange = async (status: OrderStatus) => {
    if (!id) return;
    try {
      const updated = await update_order_status(id, status);
      setOrder(updated);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openDriverModal = () => {
    setSelectedDriver(order?.driver_id || '');
    setDriverModal(true);
  };
  const assignDriver = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_order(id, { driver_id: selectedDriver });
      setOrder(updated);
      setDriverModal(false);
      setToast('Driver assigned');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const statusPillClass = (s: OrderStatus) => {
    const map: Record<OrderStatus, string> = { pending: 'pill-yellow', confirmed: 'pill-blue', preparing: 'pill-orange', out_for_delivery: 'pill-purple', delivered: 'pill-green', cancelled: 'pill-red' };
    return map[s];
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!order) return <div className="empty-state"><p>Order not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Order #{order.order_number}</h1>
          <span className={`pill ${statusPillClass(order.status)}`}>{order.status.replace(/_/g, ' ')}</span>
          {order.is_late && <span className="badge badge-late" style={{ marginLeft: '0.5rem' }}>LATE</span>}
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/orders')}>← Back</button>
          <button className="btn btn-secondary" onClick={openDriverModal}>Assign Driver</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Restaurant</div><div className="detail-value">{order.restaurant_name}</div></div>
          <div className="detail-item"><div className="detail-label">Customer</div><div className="detail-value">{order.customer_name}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{order.customer_email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{order.customer_phone}</div></div>
          <div className="detail-item"><div className="detail-label">Delivery Address</div><div className="detail-value">{order.delivery_address}</div></div>
          <div className="detail-item"><div className="detail-label">Driver</div><div className="detail-value">{order.driver_name || '—'}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">
            <select className="inline-select" value={order.status} onChange={e => handleStatusChange(e.target.value as OrderStatus)}>
              {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
          </div></div>
          <div className="detail-item"><div className="detail-label">ETA</div><div className="detail-value">{new Date(order.estimated_delivery_time).toLocaleString()}</div></div>
          {order.actual_delivery_time && <div className="detail-item"><div className="detail-label">Actual Delivery</div><div className="detail-value">{new Date(order.actual_delivery_time).toLocaleString()}</div></div>}
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(order.created_at).toLocaleString()}</div></div>
        </div>
        {order.special_instructions && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Special Instructions</div><div className="detail-value">{order.special_instructions}</div></div>}
      </div>
      <h2 className="section-title">Order Items</h2>
      <div className="table-container">
        <table className="table">
          <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Notes</th></tr></thead>
          <tbody>
            {order.items.map((item, idx) => (
              <tr key={idx}>
                <td>{item.menu_item_name}</td>
                <td>{item.quantity}</td>
                <td>${item.unit_price?.toFixed(2)}</td>
                <td>{item.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card" style={{ marginTop: '1rem', maxWidth: '300px' }}>
        <div className="detail-item"><div className="detail-label">Subtotal</div><div className="detail-value">${order.subtotal.toFixed(2)}</div></div>
        <div className="detail-item"><div className="detail-label">Delivery Fee</div><div className="detail-value">${order.delivery_fee.toFixed(2)}</div></div>
        <div className="detail-item"><div className="detail-label" style={{ fontWeight: 600 }}>Total</div><div className="detail-value" style={{ fontSize: '1.25rem', fontWeight: 700 }}>${order.total_amount.toFixed(2)}</div></div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Order</h2><button className="modal-close" onClick={() => setEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Special Instructions</label><textarea className="form-textarea" value={form.special_instructions || ''} onChange={e => setForm(f => ({ ...f, special_instructions: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={saveOrder} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {driverModal && (
        <div className="modal-overlay" onClick={() => setDriverModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Assign Driver</h2><button className="modal-close" onClick={() => setDriverModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Select Driver</label><select className="form-select" value={selectedDriver} onChange={e => setSelectedDriver(e.target.value)}><option value="">None</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.zone})</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setDriverModal(false)}>Cancel</button><button className="btn btn-primary" onClick={assignDriver} disabled={submitting}>{submitting ? 'Assigning...' : 'Assign'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}