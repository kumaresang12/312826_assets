import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_purchase_order, update_purchase_order, issue_purchase_order, acknowledge_purchase_order, receive_purchase_order, list_vendors } from '../api-client';
import type { PurchaseOrderResponse, PurchaseOrderUpdate, AcknowledgeInput, GoodsReceiptCreate, VendorResponse } from '../types';
import { CONDITION_OPTIONS } from '../types';
const statusColor: Record<string, string> = { DRAFT: 'pill-gray', APPROVED: 'pill-blue', ISSUED: 'pill-cyan', ACKNOWLEDGED: 'pill-yellow', DELIVERED: 'pill-green', CLOSED: 'pill-green', CANCELLED: 'pill-red' };
const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
export default function PurchaseOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PurchaseOrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAckModal, setShowAckModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [editForm, setEditForm] = useState<PurchaseOrderUpdate>({});
  const [ackForm, setAckForm] = useState<AcknowledgeInput>({ acknowledged_at: '', notes: '' });
  const [receiveForm, setReceiveForm] = useState<GoodsReceiptCreate>({ received_by: '', quantity_received: 1, condition: 'GOOD', notes: '' });
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [poRes, vRes] = await Promise.all([get_purchase_order(id), list_vendors({ status: 'ACTIVE', page_size: 100 })]);
        setItem(poRes);
        setVendors(vRes.items);
      } catch (e) { showToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openEdit = () => {
    if (!item) return;
    setEditForm({
      vendor_id: item.vendor_id, delivery_address: item.delivery_address || undefined,
      delivery_instructions: item.delivery_instructions || undefined,
      expected_delivery_date: item.expected_delivery_date || undefined
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_purchase_order(id, editForm);
      setItem(updated);
      setShowEditModal(false);
      showToast('PO updated');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleIssue = async () => {
    if (!id) return;
    setActionLoading('issue');
    try {
      const updated = await issue_purchase_order(id);
      setItem(updated);
      showToast('PO issued to vendor');
    } catch (e) { showToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const handleAcknowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setActionLoading('ack');
    try {
      const updated = await acknowledge_purchase_order(id, { acknowledged_at: ackForm.acknowledged_at || undefined, notes: ackForm.notes || undefined });
      setItem(updated);
      setShowAckModal(false);
      showToast('Acknowledgment recorded');
    } catch (e) { showToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setActionLoading('receive');
    try {
      const updated = await receive_purchase_order(id, { ...receiveForm, notes: receiveForm.notes || undefined });
      setItem(updated);
      setShowReceiveModal(false);
      showToast('Goods receipt recorded');
    } catch (e) { showToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state"><p>Purchase Order not found</p><button className="btn btn-primary" onClick={() => navigate('/purchase-orders')}>Back to List</button></div>;
  const canEdit = item.status === 'DRAFT' || item.status === 'APPROVED';
  const canIssue = item.status === 'DRAFT' || item.status === 'APPROVED';
  const canAck = item.status === 'ISSUED';
  const canReceive = item.status === 'ACKNOWLEDGED';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title">
          <button className="btn btn-secondary" onClick={() => navigate('/purchase-orders')}>← Back</button>
          <h1>{item.po_number}</h1>
          <span className={`pill ${statusColor[item.status]}`}>{item.status}</span>
        </div>
        <div className="detail-actions">
          {canIssue && <button className="btn btn-primary" onClick={handleIssue} disabled={actionLoading === 'issue'}>{actionLoading === 'issue' ? 'Issuing...' : 'Issue to Vendor'}</button>}
          {canAck && <button className="btn btn-warning" onClick={() => { setAckForm({ acknowledged_at: new Date().toISOString().slice(0, 16), notes: '' }); setShowAckModal(true); }}>Record Acknowledgment</button>}
          {canReceive && <button className="btn btn-success" onClick={() => { setReceiveForm({ received_by: '', quantity_received: 1, condition: 'GOOD', notes: '' }); setShowReceiveModal(true); }}>Record Receipt</button>}
          {canEdit && <button className="btn btn-secondary" onClick={openEdit}>Edit</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-field"><label>PR Number</label><p>{item.pr_number}</p></div>
          <div className="detail-field"><label>Vendor</label><p>{item.vendor_name}</p></div>
          <div className="detail-field"><label>Total Amount</label><p className="currency">{formatCurrency(item.total_amount)}</p></div>
          <div className="detail-field"><label>Expected Delivery</label><p>{item.expected_delivery_date || '-'}</p></div>
          <div className="detail-field"><label>Issued At</label><p>{item.issued_at ? new Date(item.issued_at).toLocaleString() : '-'}</p></div>
          <div className="detail-field"><label>Acknowledged At</label><p>{item.acknowledged_at ? new Date(item.acknowledged_at).toLocaleString() : '-'}</p></div>
          <div className="detail-field"><label>Delivered At</label><p>{item.delivered_at ? new Date(item.delivered_at).toLocaleString() : '-'}</p></div>
          <div className="detail-field"><label>Created</label><p>{new Date(item.created_at).toLocaleDateString()}</p></div>
        </div>
        {item.delivery_address && <div className="detail-field" style={{ marginTop: '1rem' }}><label>Delivery Address</label><p>{item.delivery_address}</p></div>}
        {item.delivery_instructions && <div className="detail-field" style={{ marginTop: '1rem' }}><label>Delivery Instructions</label><p>{item.delivery_instructions}</p></div>}
        <div className="detail-section">
          <h2>Line Items</h2>
          <table>
            <thead><tr><th>Description</th><th>Category</th><th>Qty</th><th>Unit Cost</th><th>Total</th></tr></thead>
            <tbody>
              {item.line_items.map(li => (
                <tr key={li.id}><td>{li.description}</td><td>{li.category}</td><td>{li.quantity}</td><td className="currency">{formatCurrency(li.unit_cost)}</td><td className="currency">{formatCurrency(li.total_cost)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit PO</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Vendor</label>
                  <select className="form-select" value={editForm.vendor_id || ''} onChange={e => setEditForm(f => ({ ...f, vendor_id: e.target.value }))}>
                    {vendors.map(v => <option key={v.id} value={v.id}>{v.vendor_code} - {v.name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Delivery Address</label><textarea className="form-textarea" value={editForm.delivery_address || ''} onChange={e => setEditForm(f => ({ ...f, delivery_address: e.target.value || undefined }))} /></div>
                <div className="form-group"><label className="form-label">Delivery Instructions</label><textarea className="form-textarea" value={editForm.delivery_instructions || ''} onChange={e => setEditForm(f => ({ ...f, delivery_instructions: e.target.value || undefined }))} /></div>
                <div className="form-group"><label className="form-label">Expected Delivery Date</label><input className="form-input" type="date" value={editForm.expected_delivery_date || ''} onChange={e => setEditForm(f => ({ ...f, expected_delivery_date: e.target.value || undefined }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Update</button></div>
            </form>
          </div>
        </div>
      )}
      {showAckModal && (
        <div className="modal-overlay" onClick={() => setShowAckModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header"><h2 className="modal-title">Record Acknowledgment</h2><button className="modal-close" onClick={() => setShowAckModal(false)}>×</button></div>
            <form onSubmit={handleAcknowledge}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Acknowledged At</label><input className="form-input" type="datetime-local" value={ackForm.acknowledged_at || ''} onChange={e => setAckForm(f => ({ ...f, acknowledged_at: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={ackForm.notes || ''} onChange={e => setAckForm(f => ({ ...f, notes: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowAckModal(false)}>Cancel</button><button type="submit" className="btn btn-warning" disabled={actionLoading === 'ack'}>{actionLoading === 'ack' ? 'Recording...' : 'Record'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showReceiveModal && (
        <div className="modal-overlay" onClick={() => setShowReceiveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header"><h2 className="modal-title">Record Goods Receipt</h2><button className="modal-close" onClick={() => setShowReceiveModal(false)}>×</button></div>
            <form onSubmit={handleReceive}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Received By <span className="required">*</span></label><input className="form-input" required value={receiveForm.received_by} onChange={e => setReceiveForm(f => ({ ...f, received_by: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Quantity Received <span className="required">*</span></label><input className="form-input" type="number" min={1} required value={receiveForm.quantity_received} onChange={e => setReceiveForm(f => ({ ...f, quantity_received: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">Condition <span className="required">*</span></label><select className="form-select" required value={receiveForm.condition} onChange={e => setReceiveForm(f => ({ ...f, condition: e.target.value as typeof f.condition }))}>{CONDITION_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={receiveForm.notes || ''} onChange={e => setReceiveForm(f => ({ ...f, notes: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowReceiveModal(false)}>Cancel</button><button type="submit" className="btn btn-success" disabled={actionLoading === 'receive'}>{actionLoading === 'receive' ? 'Recording...' : 'Record Receipt'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}