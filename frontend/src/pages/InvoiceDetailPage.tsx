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
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<InvoiceUpdate>({});
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ amount: 0, payment_method: 'cash', reference_number: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadInvoice = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_invoice(id);
      setInvoice(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInvoice(); }, [id]);

  const openEdit = () => {
    if (!invoice) return;
    setEditForm({ status: invoice.status, notes: invoice.notes, due_date: invoice.due_date });
    setEditModalOpen(true);
  };

  const openPayment = () => {
    if (!invoice) return;
    setPaymentForm({ amount: invoice.balance_due, payment_method: 'cash', reference_number: '', notes: '' });
    setPaymentModalOpen(true);
  };

  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_invoice(id, editForm);
      setToast('Invoice updated');
      setEditModalOpen(false);
      loadInvoice();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handlePaymentSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await record_payment(id, paymentForm);
      setToast('Payment recorded');
      setPaymentModalOpen(false);
      loadInvoice();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!invoice) return <div className="card"><p>Invoice not found</p></div>;

  return (
    <div className="detail-page">
      <div className="card">
        <div className="detail-header">
          <div>
            <h2 className="detail-title">Invoice #{invoice.invoice_number}</h2>
            <p className="detail-subtitle">Created: {formatDate(invoice.invoice_date)}</p>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
            <button className="btn btn-primary" onClick={openPayment}>Record Payment</button>
            <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          </div>
        </div>
        <div className="detail-section">
          <h4>Invoice Details</h4>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Status</div><div className="value"><span className={`status-pill status-${invoice.status}`}>{invoice.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="label">Due Date</div><div className="value">{formatDate(invoice.due_date)}</div></div>
            <div className="detail-item"><div className="label">Patient</div><div className="value">{invoice.patient_name}</div></div>
            <div className="detail-item"><div className="label">MRN</div><div className="value"><a href="#" onClick={(e) => { e.preventDefault(); navigate(`/patients/${invoice.patient_id}`); }}>{invoice.patient_mrn}</a></div></div>
            {invoice.appointment_id && (
              <div className="detail-item"><div className="label">Appointment</div><div className="value"><a href="#" onClick={(e) => { e.preventDefault(); navigate(`/appointments/${invoice.appointment_id}`); }}>View Appointment</a></div></div>
            )}
          </div>
        </div>
        <div className="detail-section">
          <h4>Line Items</h4>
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
                  <td>{formatCurrency(item.unit_price)}</td>
                  <td>{formatCurrency(item.total || item.quantity * item.unit_price)}</td>
                </tr>
              ))}
              <tr className="total-row">
                <td colSpan={4} style={{ textAlign: 'right' }}>Subtotal</td>
                <td>{formatCurrency(invoice.subtotal)}</td>
              </tr>
              <tr>
                <td colSpan={4} style={{ textAlign: 'right' }}>Tax</td>
                <td>{formatCurrency(invoice.tax_amount)}</td>
              </tr>
              <tr className="total-row">
                <td colSpan={4} style={{ textAlign: 'right' }}>Total</td>
                <td>{formatCurrency(invoice.total_amount)}</td>
              </tr>
              <tr>
                <td colSpan={4} style={{ textAlign: 'right' }}>Amount Paid</td>
                <td>{formatCurrency(invoice.amount_paid)}</td>
              </tr>
              <tr className="total-row">
                <td colSpan={4} style={{ textAlign: 'right' }}>Balance Due</td>
                <td style={{ color: invoice.balance_due > 0 ? 'var(--danger)' : 'var(--success)' }}>{formatCurrency(invoice.balance_due)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        {invoice.notes && (
          <div className="detail-section">
            <h4>Notes</h4>
            <p>{invoice.notes}</p>
          </div>
        )}
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Invoice</h3>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Status</label>
                <select value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}>
                  {INVOICE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input type="date" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {paymentModalOpen && (
        <div className="modal-overlay" onClick={() => setPaymentModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Record Payment</h3>
              <button className="modal-close" onClick={() => setPaymentModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Amount <span className="required">*</span></label>
                <input type="number" min="0.01" step="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} required />
              </div>
              <div className="form-group">
                <label>Payment Method <span className="required">*</span></label>
                <select value={paymentForm.payment_method} onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as typeof paymentForm.payment_method })}>
                  {PAYMENT_METHOD_OPTIONS.map((m) => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Reference Number</label>
                <input type="text" value={paymentForm.reference_number || ''} onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={paymentForm.notes || ''} onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setPaymentModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handlePaymentSubmit} disabled={saving}>{saving ? 'Processing...' : 'Record Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}