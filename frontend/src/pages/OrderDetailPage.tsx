import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_order, update_order, create_shipment } from '../api-client';
import type { OrderWithItems, OrderItem, OrderUpdate, OrderStatus, ShipmentCreate, ShipmentCarrier } from '../types';
import { ORDER_STATUS_OPTIONS, SHIPMENT_CARRIER_OPTIONS } from '../types';
export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showShipmentModal, setShowShipmentModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [editFormData, setEditFormData] = useState<OrderUpdate>({});
  const [shipmentFormData, setShipmentFormData] = useState<ShipmentCreate>({
    order_id: '',
    carrier: 'fedex',
    estimated_delivery: '',
    notes: ''
  });
  const loadOrder = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await get_order(id);
      setOrder(res);
      setShipmentFormData(f => ({ ...f, order_id: res.id }));
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadOrder();
  }, [id]);
  const showToast = (message: string, error = false) => {
    setToast({ message, error });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!order) return;
    setEditFormData({
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      shipping_address: order.shipping_address,
      status: order.status,
      notes: order.notes || ''
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!order) return;
    try {
      await update_order(order.id, editFormData);
      showToast('Order updated successfully');
      setShowEditModal(false);
      loadOrder();
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleCreateShipment = async () => {
    try {
      await create_shipment(shipmentFormData);
      showToast('Shipment created successfully');
      setShowShipmentModal(false);
      navigate('/shipments');
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };
  const getStatusPill = (status: OrderStatus) => {
    const classes: Record<OrderStatus, string> = {
      pending: 'pill pill-yellow',
      confirmed: 'pill pill-blue',
      processing: 'pill pill-purple',
      shipped: 'pill pill-cyan',
      delivered: 'pill pill-green',
      cancelled: 'pill pill-red'
    };
    return <span className={classes[status]}>{status}</span>;
  };
  const itemColumns: Column<OrderItem>[] = [
    { key: 'product_name', header: 'Product Name' },
    { key: 'quantity', header: 'Quantity' },
    { key: 'unit_price', header: 'Unit Price', render: (v) => `$${Number(v).toFixed(2)}` },
    { key: 'line_total', header: 'Line Total', render: (v) => `$${Number(v).toFixed(2)}` }
  ];
  if (loading) {
    return <div className="loading">Loading...</div>;
  }
  if (!order) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">❌</div>
        <p>Order not found</p>
        <button className="btn btn-primary" onClick={() => navigate('/orders')}>Back to Orders</button>
      </div>
    );
  }
  const canCreateShipment = order.status === 'confirmed' || order.status === 'processing';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Order Details</h1>
        <div className="actions" style={{ gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          {canCreateShipment && (
            <button className="btn btn-primary" onClick={() => setShowShipmentModal(true)}>Create Shipment</button>
          )}
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-header">
          <div>
            <h2 className="detail-title">{order.order_number}</h2>
            {getStatusPill(order.status)}
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>${order.total_amount.toFixed(2)}</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Total Amount</p>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-field">
            <label>Customer Name</label>
            <p>{order.customer_name}</p>
          </div>
          <div className="detail-field">
            <label>Customer Email</label>
            <p>{order.customer_email}</p>
          </div>
          <div className="detail-field">
            <label>Created At</label>
            <p>{formatDate(order.created_at)}</p>
          </div>
          <div className="detail-field">
            <label>Updated At</label>
            <p>{formatDate(order.updated_at)}</p>
          </div>
        </div>
        <div className="detail-field" style={{ marginBottom: '1rem' }}>
          <label>Shipping Address</label>
          <p>{order.shipping_address}</p>
        </div>
        {order.notes && (
          <div className="detail-field">
            <label>Notes</label>
            <p>{order.notes}</p>
          </div>
        )}
        <div className="detail-section">
          <h3>Order Items ({order.items.length})</h3>
          <div className="card" style={{ boxShadow: 'none' }}>
            <DataTable<OrderItem>
              data={order.items}
              columns={itemColumns}
              emptyMessage="No items in this order."
            />
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Order</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Customer Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.customer_name || ''}
                  onChange={(e) => setEditFormData(f => ({ ...f, customer_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Customer Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={editFormData.customer_email || ''}
                  onChange={(e) => setEditFormData(f => ({ ...f, customer_email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Shipping Address</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.shipping_address || ''}
                  onChange={(e) => setEditFormData(f => ({ ...f, shipping_address: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editFormData.status || 'pending'}
                  onChange={(e) => setEditFormData(f => ({ ...f, status: e.target.value as OrderStatus }))}
                >
                  {ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.notes || ''}
                  onChange={(e) => setEditFormData(f => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showShipmentModal && (
        <div className="modal-overlay" onClick={() => setShowShipmentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Shipment</h2>
              <button className="modal-close" onClick={() => setShowShipmentModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Order</label>
                <input type="text" className="form-input" value={order.order_number} disabled />
              </div>
              <div className="form-group">
                <label className="form-label required">Carrier</label>
                <select
                  className="form-select"
                  value={shipmentFormData.carrier}
                  onChange={(e) => setShipmentFormData(f => ({ ...f, carrier: e.target.value as ShipmentCarrier }))}
                >
                  {SHIPMENT_CARRIER_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Delivery</label>
                <input
                  type="date"
                  className="form-input"
                  value={shipmentFormData.estimated_delivery || ''}
                  onChange={(e) => setShipmentFormData(f => ({ ...f, estimated_delivery: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={shipmentFormData.notes || ''}
                  onChange={(e) => setShipmentFormData(f => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowShipmentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateShipment}>Create Shipment</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.error ? 'error' : ''}`}>{toast.message}</div>}
    </div>
  );
}