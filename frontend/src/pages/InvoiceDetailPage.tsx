import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, update_invoice, record_payment } from '../api-client';
import type { InvoiceResponse, InvoiceUpdate, PaymentCreate } from '../types';
import { INVOICE_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editForm, setEditForm] = useState<InvoiceUpdate>({});
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ amount: 0, payment_method: 'credit_card' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_invoice(id);
        setInvoice(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!invoice) return;
    setEditForm({ due_date: invoice.due_date, notes: invoice.notes, status: invoice.status });
    setShowEditModal(true);
  };
  const openPayment = () => {
    if (!invoice) return;
    setPaymentForm({ amount: invoice.balance_due, payment_method: 'credit_card' });
    setShowPaymentModal(true);
  };
  const handleEditSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_invoice(id, editForm);
      setInvoice(updated);
      setToast('Invoice updated');
      setShowEditModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handlePaymentSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await record_payment(id, paymentForm);
      setInvoice(updated);
      setToast('Payment recorded');
      setShowPaymentModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!invoice) return <div className="error">Invoice not found</div>;
  const statusCls = invoice.status === 'draft' ? 'pill-gray' : invoice.status === 'pending' ? 'pill-yellow' : invoice.status === 'paid' ? 'pill-green' : invoice.status === 'partially_paid' ? 'pill-orange' : invoice.status === 'overdue' ? 'pill-red' : 'pill-gray';
  const canEdit = invoice.status !== 'paid' && invoice.status !== 'cancelled';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">Invoice {invoice.invoice_number}</div>
          <div style={{ marginTop: '0.5rem' }}><span className={`pill ${statusCls}`}>{invoice.status.replace('_', ' ')}</span></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canEdit && <button className="btn btn-secondary" onClick={openEdit}>Edit</button>}
          {invoice.balance_due > 0 && <button className="btn btn-primary" onClick={openPayment}>Record Payment</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{invoice.patient_name}</div></div>
          <div className="detail-item"><div className="detail-label">Invoice Date</div><div className="detail-value">{new Date(invoice.invoice_date).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{new Date(invoice.due_date).toLocaleDateString()}</div></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Line Items</div>
          <table className="line-items-table">
            <thead>
              <tr><th>Description</th><th>CPT Code</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
            </thead>
            <tbody>
              {invoice.line_items.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.description}</td>
                  <td>{item.cpt_code || '-'}</td>
                  <td>{item.quantity}</td>
                  <td>${item.unit_price.toFixed(2)}</td>
                  <td>${(item.total ?? item.quantity * item.unit_price).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="detail-section">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Subtotal</div><div className="detail-value">${invoice.subtotal.toFixed(2)}</div></div>
            <div className="detail-item"><div className="detail-label">Tax</div><div className="detail-value">${invoice.tax_amount.toFixed(2)}</div></div>
            <div className="detail-item"><div className="detail-label">Total</div><div className="detail-value" style={{ fontWeight: 700 }}>${invoice.total_amount.toFixed(2)}</div></div>
            <div className="detail-item"><div className="detail-label">Amount Paid</div><div className="detail-value">${invoice.amount_paid.toFixed(2)}</div></div>
            <div className="detail-item"><div className="detail-label">Balance Due</div><div className="detail-value" style={{ fontWeight: 700, color: invoice.balance_due > 0 ? 'var(--red)' : 'var(--green)' }}>${invoice.balance_due.toFixed(2)}</div></div>
          </div>
        </div>
        {invoice.notes && (
          <div className="detail-section">
            <div className="detail-section-title">Notes</div>
            <div>{invoice.notes}</div>
          </div>
        )}
        <div className="detail-section">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(invoice.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(invoice.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Invoice</div>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as InvoiceUpdate['status'] }))}>{INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleEditSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Record Payment</div>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Amount</label><input type="number" className="form-input" value={paymentForm.amount} onChange={e => setPaymentForm(f => ({ ...f, amount: Number(e.target.value) }))} min={0.01} step={0.01} /></div>
              <div className="form-group"><label className="form-label required">Payment Method</label><select className="form-select" value={paymentForm.payment_method} onChange={e => setPaymentForm(f => ({ ...f, payment_method: e.target.value as PaymentCreate['payment_method'] }))}>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reference Number</label><input className="form-input" value={paymentForm.reference_number || ''} onChange={e => setPaymentForm(f => ({ ...f, reference_number: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={paymentForm.notes || ''} onChange={e => setPaymentForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handlePaymentSubmit}>{submitting ? 'Processing...' : 'Record Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}