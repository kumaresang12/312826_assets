import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_payment, update_payment, reconcile_payment, list_invoices } from '../api-client';
import type { PaymentResponse, PaymentUpdate, ReconciliationRequest, InvoiceResponse } from '../types';
import { PAYMENT_METHOD_OPTIONS } from '../types';
export default function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [reconcileModal, setReconcileModal] = useState(false);
  const [form, setForm] = useState<PaymentUpdate>({});
  const [reconcileForm, setReconcileForm] = useState<ReconciliationRequest>({ invoice_id: '', allocated_amount: 0 });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [p, i] = await Promise.all([get_payment(id), list_invoices({ page_size: 100 })]);
        setPayment(p);
        setInvoices(i.items);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => { const dt = new Date(d + 'T00:00:00'); return `${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getDate().toString().padStart(2, '0')}/${dt.getFullYear()}`; };
  const formatDateTime = (d: string) => { const dt = new Date(d); return `${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getDate().toString().padStart(2, '0')}/${dt.getFullYear()} ${dt.toLocaleTimeString()}`; };
  const statusPill = (s: string) => {
    const colors: Record<string, string> = { RECEIVED: 'gray', MATCHING: 'blue', MATCHED: 'cyan', RECONCILED: 'green', UNMATCHED: 'yellow', EXCEPTION: 'red' };
    return <span className={`pill pill-${colors[s] || 'gray'}`}>{s}</span>;
  };
  const openEdit = () => {
    if (!payment) return;
    setForm({ payment_reference: payment.payment_reference, payment_date: payment.payment_date, payment_amount: payment.payment_amount, payment_method: payment.payment_method, bank_reference: payment.bank_reference, notes: payment.notes });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const p = await update_payment(id, form);
      setPayment(p);
      setEditModal(false);
      showToast('Payment updated', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const openReconcile = () => {
    if (!payment) return;
    setReconcileForm({ invoice_id: '', allocated_amount: payment.unmatched_amount });
    setReconcileModal(true);
  };
  const handleReconcile = async () => {
    if (!id || !reconcileForm.invoice_id || !reconcileForm.allocated_amount) return;
    setSubmitting(true);
    try {
      const p = await reconcile_payment(id, reconcileForm);
      setPayment(p);
      setReconcileModal(false);
      showToast('Payment reconciled', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!payment) return <div className="empty-state">Payment not found</div>;
  const canEdit = payment.reconciliation_status === 'RECEIVED';
  const canReconcile = payment.reconciliation_status !== 'RECONCILED';
  const filteredInvoices = invoices.filter(i => i.tenant_id === payment.tenant_id && i.outstanding_amount > 0);
  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate('/payments')}>← Back to Payments</button>
      <div className="page-header">
        <h1 className="page-title">{payment.payment_reference}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {canEdit && <button className="btn btn-primary" onClick={openEdit}>Edit</button>}
          {canReconcile && <button className="btn btn-success" onClick={openReconcile}>Reconcile</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Payment Reference</div><div className="detail-value">{payment.payment_reference}</div></div>
          <div className="detail-item"><div className="detail-label">Tenant</div><div className="detail-value">{payment.tenant_name}</div></div>
          <div className="detail-item"><div className="detail-label">Payment Date</div><div className="detail-value">{formatDate(payment.payment_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Payment Amount</div><div className="detail-value" style={{ fontWeight: 700 }}>{formatCurrency(payment.payment_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Payment Method</div><div className="detail-value">{payment.payment_method.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{statusPill(payment.reconciliation_status)}</div></div>
          <div className="detail-item"><div className="detail-label">Bank Reference</div><div className="detail-value">{payment.bank_reference ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Matched Amount</div><div className="detail-value">{formatCurrency(payment.matched_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Unmatched Amount</div><div className="detail-value">{formatCurrency(payment.unmatched_amount)}</div></div>
          {payment.matched_invoice_number && <div className="detail-item"><div className="detail-label">Matched Invoice</div><div className="detail-value">{payment.matched_invoice_number}</div></div>}
          {payment.notes && <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{payment.notes}</div></div>}
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDateTime(payment.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDateTime(payment.updated_at)}</div></div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Payment</span><button className="btn btn-icon" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Payment Reference</label><input className="form-input" value={form.payment_reference ?? ''} onChange={e => setForm({ ...form, payment_reference: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Payment Date</label><input type="date" className="form-input" value={form.payment_date ?? ''} onChange={e => setForm({ ...form, payment_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Payment Amount</label><input type="number" step="0.01" className="form-input" value={form.payment_amount ?? ''} onChange={e => setForm({ ...form, payment_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Payment Method</label><select className="form-input" value={form.payment_method ?? ''} onChange={e => setForm({ ...form, payment_method: e.target.value as PaymentUpdate['payment_method'] })}>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Bank Reference</label><input className="form-input" value={form.bank_reference ?? ''} onChange={e => setForm({ ...form, bank_reference: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes ?? ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {reconcileModal && (
        <div className="modal-overlay" onClick={() => setReconcileModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Reconcile Payment</span><button className="btn btn-icon" onClick={() => setReconcileModal(false)}>✕</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--color-gray-600)' }}>Unmatched: {formatCurrency(payment.unmatched_amount)}</p>
              <div className="form-group"><label className="form-label">Invoice <span className="required">*</span></label><select className="form-input" value={reconcileForm.invoice_id} onChange={e => setReconcileForm({ ...reconcileForm, invoice_id: e.target.value })}><option value="">Select invoice</option>{filteredInvoices.map(i => <option key={i.id} value={i.id}>{i.invoice_number} (Outstanding: {formatCurrency(i.outstanding_amount)})</option>)}</select></div>
              <div className="form-group"><label className="form-label">Allocated Amount <span className="required">*</span></label><input type="number" step="0.01" className="form-input" value={reconcileForm.allocated_amount} onChange={e => setReconcileForm({ ...reconcileForm, allocated_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={reconcileForm.notes ?? ''} onChange={e => setReconcileForm({ ...reconcileForm, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setReconcileModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleReconcile} disabled={submitting || !reconcileForm.invoice_id || !reconcileForm.allocated_amount}>{submitting ? 'Reconciling...' : 'Reconcile'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}