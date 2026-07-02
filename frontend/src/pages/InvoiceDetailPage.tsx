import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, update_invoice, record_payment } from '../api-client';
import type { Invoice, InvoiceUpdate, PaymentCreate } from '../types';
import { INVOICE_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusPill = (s: string) => {
  const map: Record<string, string> = { draft: 'pill-gray', pending: 'pill-yellow', paid: 'pill-green', partially_paid: 'pill-blue', overdue: 'pill-red', cancelled: 'pill-gray' };
  return map[s] || 'pill-gray';
};
export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [form, setForm] = useState<InvoiceUpdate>({});
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ payment_date: '', amount: 0, payment_method: 'cash' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const inv = await get_invoice(id);
        setInvoice(inv);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!invoice) return;
    setForm({ due_date: invoice.due_date, items: invoice.items.map(i => ({ description: i.description, quantity: i.quantity, unit_price: i.unit_price })), tax_amount: invoice.tax_amount, discount_amount: invoice.discount_amount, status: invoice.status, notes: invoice.notes });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const inv = await update_invoice(id, form);
      setInvoice(inv);
      setShowEditModal(false);
      setToast('Invoice updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleRecordPayment = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await record_payment(id, paymentForm);
      setShowPaymentModal(false);
      setPaymentForm({ payment_date: '', amount: 0, payment_method: 'cash' });
      setToast('Payment recorded');
      const inv = await get_invoice(id);
      setInvoice(inv);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const addItem = () => setForm({ ...form, items: [...(form.items || []), { description: '', quantity: 1, unit_price: 0 }] });
  const removeItem = (idx: number) => setForm({ ...form, items: (form.items || []).filter((_, i) => i !== idx) });
  const updateItem = (idx: number, field: string, value: string | number) => {
    const items = [...(form.items || [])];
    items[idx] = { ...items[idx], [field]: field === 'description' ? value : Number(value) };
    setForm({ ...form, items });
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!invoice) return <div className="empty-state"><p>Invoice not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">Invoice {invoice.invoice_number}</h1>
          <span className={`pill ${getStatusPill(invoice.status)}`}>{invoice.status.replace('_', ' ')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={() => setShowPaymentModal(true)}>+ Record Payment</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><label>Patient</label><p><span className="link" onClick={() => navigate(`/patients/${invoice.patient_id}`)}>{invoice.patient_name}</span></p></div>
          <div className="detail-item"><label>Invoice Date</label><p>{formatDate(invoice.invoice_date)}</p></div>
          <div className="detail-item"><label>Due Date</label><p>{formatDate(invoice.due_date)}</p></div>
          <div className="detail-item"><label>Created</label><p>{formatDate(invoice.created_at)}</p></div>
        </div>
        {invoice.notes && <div className="detail-item"><label>Notes</label><p>{invoice.notes}</p></div>}
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title" style={{ marginBottom: '1rem' }}>Line Items</h3>
        <table className="invoice-items-table">
          <thead><tr><th>Description</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Unit Price</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
          <tbody>
            {invoice.items.map((item, idx) => (
              <tr key={idx}>
                <td>{item.description}</td>
                <td style={{ textAlign: 'right' }}>{item.quantity}</td>
                <td style={{ textAlign: 'right' }}>{formatCurrency(item.unit_price)}</td>
                <td style={{ textAlign: 'right' }}>{formatCurrency(item.amount || item.quantity * item.unit_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="invoice-totals">
          <div className="row"><span className="label">Subtotal:</span><span className="value">{formatCurrency(invoice.subtotal)}</span></div>
          <div className="row"><span className="label">Tax:</span><span className="value">{formatCurrency(invoice.tax_amount)}</span></div>
          <div className="row"><span className="label">Discount:</span><span className="value">-{formatCurrency(invoice.discount_amount)}</span></div>
          <div className="row total"><span className="label">Total:</span><span className="value">{formatCurrency(invoice.total_amount)}</span></div>
          <div className="row"><span className="label">Amount Paid:</span><span className="value">{formatCurrency(invoice.amount_paid)}</span></div>
          <div className="row"><span className="label">Balance Due:</span><span className="value" style={{ color: invoice.balance_due > 0 ? 'var(--danger)' : 'var(--success)' }}>{formatCurrency(invoice.balance_due)}</span></div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Invoice</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as InvoiceUpdate['status'] })}>{INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group">
                <label className="form-label">Line Items</label>
                {(form.items || []).map((item, idx) => (
                  <div key={idx} className="item-row">
                    <div className="form-group"><input className="form-input" placeholder="Description" value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} /></div>
                    <div className="form-group"><input type="number" className="form-input" placeholder="Qty" min="1" value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)} /></div>
                    <div className="form-group"><input type="number" className="form-input" placeholder="Price" min="0" step="0.01" value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', e.target.value)} /></div>
                    {(form.items || []).length > 1 && <button type="button" className="remove-item-btn" onClick={() => removeItem(idx)}>✕</button>}
                  </div>
                ))}
                <button type="button" className="add-item-btn" onClick={addItem}>+ Add Item</button>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Tax Amount</label><input type="number" className="form-input" min="0" step="0.01" value={form.tax_amount || 0} onChange={e => setForm({ ...form, tax_amount: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Discount Amount</label><input type="number" className="form-input" min="0" step="0.01" value={form.discount_amount || 0} onChange={e => setForm({ ...form, discount_amount: Number(e.target.value) })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Payment</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Payment Date <span className="required">*</span></label><input type="date" className="form-input" value={paymentForm.payment_date} onChange={e => setPaymentForm({ ...paymentForm, payment_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Amount <span className="required">*</span></label><input type="number" className="form-input" min="0.01" step="0.01" value={paymentForm.amount} onChange={e => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} /></div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method <span className="required">*</span></label>
                <select className="form-select" value={paymentForm.payment_method} onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value as PaymentCreate['payment_method'] })}>
                  {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Reference Number</label><input className="form-input" value={paymentForm.reference_number || ''} onChange={e => setPaymentForm({ ...paymentForm, reference_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={paymentForm.notes || ''} onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRecordPayment} disabled={submitting}>{submitting ? 'Recording...' : 'Record Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}