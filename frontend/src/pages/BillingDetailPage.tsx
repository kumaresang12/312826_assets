import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_billing_record, update_billing_record } from '../api-client';
import type { BillingRecordResponse, BillingRecordUpdateRequest } from '../types';
import { BILLING_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
export default function BillingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<BillingRecordResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<BillingRecordUpdateRequest>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_billing_record(id);
        setRecord(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!record) return;
    setForm({
      amount: record.amount,
      tax_amount: record.tax_amount,
      due_date: record.due_date,
      payment_method: record.payment_method,
      status: record.status,
      paid_date: record.paid_date,
      notes: record.notes
    });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_billing_record(id, form);
      setRecord(updated);
      showToast('Invoice updated successfully', 'success');
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!record) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Invoice: {record.invoice_number}</h1>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/billing')}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Invoice Details</h3>
          <div className="detail-row"><span className="detail-label">Invoice #</span><span className="detail-value">{record.invoice_number}</span></div>
          <div className="detail-row"><span className="detail-label">Customer</span><span className="detail-value">{record.customer_name}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${record.status}`}>{record.status}</span></span></div>
          <div className="detail-row"><span className="detail-label">Overdue</span><span className="detail-value">{record.is_overdue ? 'Yes' : 'No'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Billing Period</h3>
          <div className="detail-row"><span className="detail-label">Period Start</span><span className="detail-value">{new Date(record.billing_period_start).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Period End</span><span className="detail-value">{new Date(record.billing_period_end).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Due Date</span><span className="detail-value">{new Date(record.due_date).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Paid Date</span><span className="detail-value">{record.paid_date ? new Date(record.paid_date).toLocaleDateString() : '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Amounts</h3>
          <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(record.amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Tax</span><span className="detail-value">{formatCurrency(record.tax_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Total</span><span className="detail-value" style={{ fontWeight: 700 }}>{formatCurrency(record.total_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Payment Method</span><span className="detail-value">{record.payment_method?.replace('_', ' ') || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Notes & Dates</h3>
          <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{record.notes || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(record.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(record.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Invoice</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Amount</label>
                  <input className="form-input" type="number" step="0.01" value={form.amount ?? ''} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tax Amount</label>
                  <input className="form-input" type="number" step="0.01" value={form.tax_amount ?? ''} onChange={e => setForm(f => ({ ...f, tax_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as BillingRecordUpdateRequest['status'] }))}>
                    {BILLING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Paid Date</label>
                  <input className="form-input" type="date" value={form.paid_date || ''} onChange={e => setForm(f => ({ ...f, paid_date: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select className="form-select" value={form.payment_method || ''} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value as BillingRecordUpdateRequest['payment_method'] || null }))}>
                    <option value="">Select...</option>
                    {PAYMENT_METHOD_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}