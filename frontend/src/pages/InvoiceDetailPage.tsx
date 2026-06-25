import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, update_invoice, create_payment } from '../api-client';
import { INVOICE_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import type { InvoiceResponse, InvoiceUpdate, InvoiceStatus, PaymentCreate, PaymentMethod } from '../types';
function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
function getStatusPill(status: InvoiceStatus) {
  const map: Record<InvoiceStatus, string> = { draft: 'pill-gray', pending: 'pill-blue', paid: 'pill-green', partially_paid: 'pill-yellow', overdue: 'pill-red', cancelled: 'pill-gray' };
  return map[status];
}
export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [form, setForm] = useState<InvoiceUpdate>({});
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ amount: 0, payment_method: 'credit_card' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_invoice(id);
        setInvoice(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleEdit = () => {
    if (!invoice) return;
    setForm({ due_date: invoice.due_date, notes: invoice.notes, status: invoice.status });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const data = await update_invoice(id, form);
      setInvoice(data);
      setShowEdit(false);
      setToast('Invoice updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleRecordPayment = () => {
    if (!invoice) return;
    setPaymentForm({ amount: invoice.balance_due, payment_method: 'credit_card' });
    setShowPayment(true);
  };
  const handlePaymentSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await create_payment(id, paymentForm);
      const data = await get_invoice(id);
      setInvoice(data);
      setShowPayment(false);
      setToast('Payment recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!invoice) return null;
  const canPay = invoice.balance_due > 0 && !['cancelled', 'paid'].includes(invoice.status);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Invoice Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canPay && <button className="btn btn-primary" onClick={handleRecordPayment}>Record Payment</button>}
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Invoice Number</div><div className="detail-value">{invoice.invoice_number}</div></div>
          <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{invoice.patient_name}</div></div>
          <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{formatDate(invoice.due_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(invoice.status)}`}>{invoice.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Subtotal</div><div className="detail-value">{formatCurrency(invoice.subtotal)}</div></div>
          <div className="detail-item"><div className="detail-label">Tax</div><div className="detail-value">{formatCurrency(invoice.tax_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Total</div><div className="detail-value" style={{ fontWeight: 600 }}>{formatCurrency(invoice.total_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Paid</div><div className="detail-value">{formatCurrency(invoice.paid_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Balance Due</div><div className="detail-value" style={{ fontWeight: 600, color: invoice.balance_due > 0 ? '#ef4444' : '#10b981' }}>{formatCurrency(invoice.balance_due)}</div></div>
          <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{invoice.notes || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(invoice.created_at)}</div></div>
        </div>
        <div className="invoice-items" style={{ marginTop: '24px' }}>
          <h3 style={{ marginBottom: '12px' }}>Items</h3>
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map(item => (
                <tr key={item.id}>
                  <td>{item.description}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unit_price)}</td>
                  <td>{formatCurrency(item.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Invoice</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as InvoiceStatus }))}>
                  {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showPayment && (
        <div className="modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
              <button className="modal-close" onClick={() => setShowPayment(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Amount <span className="required">*</span></label>
                <input className="form-input" type="number" step="0.01" value={paymentForm.amount} onChange={e => setPaymentForm(f => ({ ...f, amount: parseFloat(e.target.value) || 0 }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method <span className="required">*</span></label>
                <select className="form-select" value={paymentForm.payment_method} onChange={e => setPaymentForm(f => ({ ...f, payment_method: e.target.value as PaymentMethod }))}>
                  {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Transaction Reference</label>
                <input className="form-input" value={paymentForm.transaction_reference || ''} onChange={e => setPaymentForm(f => ({ ...f, transaction_reference: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={paymentForm.notes || ''} onChange={e => setPaymentForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPayment(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handlePaymentSubmit} disabled={submitting}>{submitting ? 'Recording...' : 'Record Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}