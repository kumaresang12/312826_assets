import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_purchase_order, send_purchase_order, receive_purchase_order } from '../api-client';
import type { PurchaseOrderResponse, DeliveryReceipt, ReceivedItem } from '../types';
function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatDateTime(d: string): string {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    draft: 'pill-gray', sent: 'pill-blue', acknowledged: 'pill-purple',
    partially_received: 'pill-yellow', received: 'pill-green', cancelled: 'pill-gray'
  };
  return map[status] || 'pill-gray';
}
export default function PurchaseOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PurchaseOrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [receiptForm, setReceiptForm] = useState<DeliveryReceipt>({ received_items: [], notes: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_purchase_order(id);
        setItem(data);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleSend = async () => {
    if (!id || !window.confirm('Send this purchase order to the vendor?')) return;
    setProcessing(true);
    try {
      const updated = await send_purchase_order(id);
      setItem(updated);
      setToast('Purchase order sent to vendor');
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(false); }
  };
  const openReceive = () => {
    if (!item) return;
    const receivedItems: ReceivedItem[] = item.line_items.map(li => ({
      line_item_id: li.id,
      quantity_received: 0
    }));
    setReceiptForm({ received_items: receivedItems, notes: '' });
    setShowReceiveModal(true);
  };
  const updateReceivedQty = (lineItemId: string, qty: number) => {
    setReceiptForm(f => ({
      ...f,
      received_items: f.received_items.map(ri => ri.line_item_id === lineItemId ? { ...ri, quantity_received: qty } : ri)
    }));
  };
  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setProcessing(true);
    try {
      const updated = await receive_purchase_order(id, receiptForm);
      setItem(updated);
      setShowReceiveModal(false);
      setToast('Delivery recorded');
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state">Purchase order not found</div>;
  const canSend = item.status === 'draft';
  const canReceive = ['sent', 'acknowledged', 'partially_received'].includes(item.status);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">PO: {item.po_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canSend && (
            <button className="btn btn-primary" onClick={handleSend} disabled={processing}>
              {processing ? 'Sending...' : 'Send to Vendor'}
            </button>
          )}
          {canReceive && (
            <button className="btn btn-success" onClick={openReceive}>Record Receipt</button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Purchase Order Details</span>
          <span className={`pill ${getStatusPill(item.status)}`}>{item.status}</span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">PO Number</div>
              <div className="detail-value">{item.po_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Request Number</div>
              <div className="detail-value">{item.request_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Vendor</div>
              <div className="detail-value">{item.vendor_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Amount</div>
              <div className="detail-value">{formatCurrency(item.total_amount)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Expected Delivery</div>
              <div className="detail-value">{item.expected_delivery_date ? formatDate(item.expected_delivery_date) : 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual Delivery</div>
              <div className="detail-value">{item.actual_delivery_date ? formatDate(item.actual_delivery_date) : 'N/A'}</div>
            </div>
            {item.sent_at && (
              <div className="detail-item">
                <div className="detail-label">Sent At</div>
                <div className="detail-value">{formatDateTime(item.sent_at)}</div>
              </div>
            )}
            <div className="detail-item detail-full">
              <div className="detail-label">Shipping Address</div>
              <div className="detail-value">{item.shipping_address || 'Not specified'}</div>
            </div>
            {item.notes && (
              <div className="detail-item detail-full">
                <div className="detail-label">Notes</div>
                <div className="detail-value">{item.notes}</div>
              </div>
            )}
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDateTime(item.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{formatDateTime(item.updated_at)}</div>
            </div>
          </div>
          <div style={{ marginTop: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem', fontWeight: 600 }}>Line Items</h3>
            <table className="line-items-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>Unit Price</th>
                  <th>Total</th>
                  <th>Received</th>
                </tr>
              </thead>
              <tbody>
                {item.line_items.map(li => (
                  <tr key={li.id}>
                    <td>{li.description}</td>
                    <td>{li.quantity}</td>
                    <td>{formatCurrency(li.unit_price)}</td>
                    <td>{formatCurrency(li.total_price)}</td>
                    <td>{li.quantity_received}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {showReceiveModal && (
        <div className="modal-overlay" onClick={() => setShowReceiveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Delivery Receipt</h2>
              <button className="modal-close" onClick={() => setShowReceiveModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleReceive}>
              <div className="modal-body">
                <table className="line-items-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Ordered</th>
                      <th>Already Received</th>
                      <th>Receiving Now</th>
                    </tr>
                  </thead>
                  <tbody>
                    {item.line_items.map(li => {
                      const ri = receiptForm.received_items.find(r => r.line_item_id === li.id);
                      return (
                        <tr key={li.id}>
                          <td>{li.description}</td>
                          <td>{li.quantity}</td>
                          <td>{li.quantity_received}</td>
                          <td>
                            <input
                              type="number"
                              min={0}
                              max={li.quantity - li.quantity_received}
                              className="form-input"
                              style={{ width: '80px' }}
                              value={ri?.quantity_received || 0}
                              onChange={e => updateReceivedQty(li.id, parseInt(e.target.value) || 0)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={receiptForm.notes || ''} onChange={e => setReceiptForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowReceiveModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success" disabled={processing}>
                  {processing ? 'Recording...' : 'Record Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}