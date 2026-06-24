import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, update_invoice, delete_invoice, record_payment } from '../api-client';
import type { Invoice, InvoiceUpdate, InvoiceStatus, PaymentCreate, LineItem } from '../types';
import { INVOICE_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';

function formatDate(d: string): string { return new Date(d).toLocaleDateString('en-US'); }
function formatDateTime(d: string): string { const dt = new Date(d); return dt.toLocaleDateString('en-US') + ' ' + dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
function formatCurrency(v: number): string { return '$' + v.toFixed(2); }
function capitalize(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' '); }
function getStatusClass(s: InvoiceStatus): string {
  if (s === 'paid') return 'pill-green';
  if (s === 'draft' || s === 'cancelled') return 'pill-gray';
  if (s === 'pending') return 'pill-blue';
  if (s === 'partially_paid') return 'pill-yellow';
  if (s === 'overdue') return 'pill-red';
  return 'pill-gray';
}

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [form, setForm] = useState<InvoiceUpdate>({});
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ amount: 0, payment_method: 'cash' });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState(false);

  const loadInvoice = async () => {
    if (!id) return;
    try {
      const inv = await get_invoice(id);
      setInvoice(inv);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInvoice(); }, [id]);

  const openEdit = () => {
    if (!invoice) return;
    setForm({
      due_date: invoice.due_date,
      notes: invoice.notes,
      status: invoice.status,
      line_items: invoice.line_items.map(li => ({ description: li.description, cpt_code: li.cpt_code, quantity: li.quantity, unit_price: li.unit_price })),
    });
    setShowEditModal(true);
  };

  const handleSubmit = async () => {
    if (!invoice) return;
    setSaving(true);
    try {
      const updated = await update_invoice(invoice.id, form);
      setInvoice(updated);
      setShowEditModal(false);
      setToast('Invoice updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!invoice || !window.confirm('Delete this invoice?')) return;
    try {
      await delete_invoice(invoice.id);
      navigate('/billing');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (status: InvoiceStatus) => {
    if (!invoice) return;
    try {
      const updated = await update_invoice(invoice.id, { status });
      setInvoice(updated);
      setStatusDropdown(false);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openPaymentModal = () => {
    if (!invoice) return;
    setPaymentForm({ amount: invoice.balance_due, payment_method: 'cash' });
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async () => {
    if (!invoice) return;
    setSaving(true);
    try {
      await record_payment(invoice.id, paymentForm);
      await loadInvoice();
      setShowPaymentModal(false);
      setToast('Payment recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const addLineItem = () => {
    setForm(f => ({ ...f, line_items: [...(f.line_items || []), { description: '', quantity: 1, unit_price: 0 }] }));
  };

  const updateLineItem = (idx: number, field: keyof LineItem, value: string | number) => {
    setForm(f => ({
      ...f,
      line_items: (f.line_items || []).map((li, i) => i === idx ? { ...li, [field]: value } : li)
    }));
  };

  const removeLineItem = (idx: number) => {
    setForm(f => ({ ...f, line_items: (f.line_items || []).filter((_, i) => i !== idx) }));
  };

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!invoice) return <div className="card">Invoice not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/billing')}>← Back to Billing</button>
      <div className="page-header">
        <h1 className="page-title">Invoice {invoice.invoice_number}</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={openPaymentModal} disabled={invoice.balance_due <= 0}>Record Payment</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Patient</div>
            <div className="detail-value">
              <span className="clickable-link" onClick={() => navigate(`/patients/${invoice.patient_id}`)}>{invoice.patient_name}</span>
              <span style={{ color: 'var(--gray-500)', marginLeft: '0.5rem' }}>({invoice.patient_mrn})</span>
            </div>
          </div>
          {invoice.appointment_id && (
            <div className="detail-item">
              <div className="detail-label">Appointment</div>
              <div className="detail-value">
                <span className="clickable-link" onClick={() => navigate(`/appointments/${invoice.appointment_id}`)}>View Appointment</span>
              </div>
            </div>
          )}
          <div className="detail-item"><div className="detail-label">Invoice Date</div><div className="detail-value">{formatDate(invoice.invoice_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{invoice.due_date ? formatDate(invoice.due_date) : '-'}</div></div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value inline-dropdown">
              <span className={`pill ${getStatusClass(invoice.status)}`} onClick={() => setStatusDropdown(!statusDropdown)} style={{ cursor: 'pointer' }}>
                {capitalize(invoice.status)}
              </span>
              {statusDropdown && (
                <div className="dropdown-menu">
                  {INVOICE_STATUS_OPTIONS.map(s => (
                    <div key={s} className="dropdown-item" onClick={() => handleStatusChange(s)}>{capitalize(s)}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>Line Items</h3>
        <div className="table-container">
          <table className="table">
            <thead><tr><th>Description</th><th>CPT Code</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
            <tbody>
              {invoice.line_items.map((li, idx) => (
                <tr key={idx}>
                  <td>{li.description}</td>
                  <td>{li.cpt_code || '-'}</td>
                  <td>{li.quantity}</td>
                  <td>{formatCurrency(li.unit_price)}</td>
                  <td>{formatCurrency(li.total || li.quantity * li.unit_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', gap: '2rem' }}>
          <div><span style={{ color: 'var(--gray-500)' }}>Subtotal:</span> <strong>{formatCurrency(invoice.subtotal)}</strong></div>
          <div><span style={{ color: 'var(--gray-500)' }}>Tax:</span> <strong>{formatCurrency(invoice.tax_amount)}</strong></div>
          <div><span style={{ color: 'var(--gray-500)' }}>Total:</span> <strong>{formatCurrency(invoice.total_amount)}</strong></div>
          <div><span style={{ color: 'var(--gray-500)' }}>Paid:</span> <strong style={{ color: 'var(--success)' }}>{formatCurrency(invoice.amount_paid)}</strong></div>
          <div><span style={{ color: 'var(--gray-500)' }}>Balance:</span> <strong style={{ color: invoice.balance_due > 0 ? 'var(--danger)' : 'inherit' }}>{formatCurrency(invoice.balance_due)}</strong></div>
        </div>
      </div>
      {invoice.payments && invoice.payments.length > 0 && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>Payments</h3>
          <div className="payment-list">
            {invoice.payments.map(p => (
              <div key={p.id} className="payment-item">
                <div>
                  <strong>{formatCurrency(p.amount)}</strong> via {capitalize(p.payment_method)}
                  {p.reference_number && <span style={{ color: 'var(--gray-500)', marginLeft: '0.5rem' }}>Ref: {p.reference_number}</span>}
                </div>
                <div style={{ color: 'var(--gray-500)' }}>{formatDateTime(p.payment_date)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {invoice.notes && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>Notes</h3>
          <p>{invoice.notes}</p>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header"><h2 className="modal-title">Edit Invoice</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}>{INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{capitalize(s)}</option>)}</select></div>
              <div className="form-group">
                <label className="form-label">Line Items</label>
                <div className="line-items-list">
                  {(form.line_items || []).map((li, idx) => (
                    <div key={idx} className="line-item-row">
                      <input className="form-input" placeholder="Description" value={li.description} onChange={e => updateLineItem(idx, 'description', e.target.value)} />
                      <input className="form-input" placeholder="CPT" value={li.cpt_code || ''} onChange={e => updateLineItem(idx, 'cpt_code', e.target.value)} style={{ width: 80 }} />
                      <input type="number" className="form-input" placeholder="Qty" value={li.quantity} onChange={e => updateLineItem(idx, 'quantity', Number(e.target.value))} style={{ width: 60 }} />
                      <input type="number" step="0.01" className="form-input" placeholder="Price" value={li.unit_price} onChange={e => updateLineItem(idx, 'unit_price', Number(e.target.value))} style={{ width: 80 }} />
                      <button type="button" className="action-btn danger" onClick={() => removeLineItem(idx)} disabled={(form.line_items || []).length === 1}>✕</button>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn btn-sm btn-secondary add-line-btn" onClick={addLineItem}>+ Add Line</button>
              </div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Payment</h2><button className="modal-close" onClick={() => setShowPaymentModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Amount <span className="required">*</span></label>
                <input type="number" step="0.01" className="form-input" value={paymentForm.amount} onChange={e => setPaymentForm(f => ({ ...f, amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method <span className="required">*</span></label>
                <select className="form-select" value={paymentForm.payment_method} onChange={e => setPaymentForm(f => ({ ...f, payment_method: e.target.value as any }))}>
                  {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{capitalize(m)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reference Number</label>
                <input className="form-input" value={paymentForm.reference_number || ''} onChange={e => setPaymentForm(f => ({ ...f, reference_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={paymentForm.notes || ''} onChange={e => setPaymentForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handlePaymentSubmit} disabled={saving}>{saving ? 'Processing...' : 'Record Payment'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}