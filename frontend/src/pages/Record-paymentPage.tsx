import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_repayment, record_payment } from '../api-client';
import type { RepaymentResponse, PaymentRecordRequest } from '../types';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
export default function RecordPaymentPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [repayment, setRepayment] = useState<RepaymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentRecordRequest>({ amount_paid: 0, payment_date: '', payment_reference: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_repayment(id);
        setRepayment(data);
        setPaymentForm({ amount_paid: data.emi_amount - data.amount_paid, payment_date: new Date().toISOString().split('T')[0], payment_reference: '' });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleRecordPayment = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await record_payment(id, paymentForm);
      setRepayment(updated);
      setToast('Payment recorded successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!repayment) return <div className="error">Repayment not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Repayment #{repayment.installment_number}</h1>
          <p className="detail-subtitle">{repayment.loan_number}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Repayment Details</h3>
          <div className="detail-row"><span className="detail-label">Due Date</span><span className="detail-value">{formatDate(repayment.due_date)}</span></div>
          <div className="detail-row"><span className="detail-label">EMI Amount</span><span className="detail-value">{formatCurrency(repayment.emi_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Principal</span><span className="detail-value">{formatCurrency(repayment.principal_component)}</span></div>
          <div className="detail-row"><span className="detail-label">Interest</span><span className="detail-value">{formatCurrency(repayment.interest_component)}</span></div>
          <div className="detail-row"><span className="detail-label">Amount Paid</span><span className="detail-value">{formatCurrency(repayment.amount_paid)}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${repayment.status}`}>{repayment.status.replace('_', ' ')}</span></span></div>
          <div className="detail-row"><span className="detail-label">Late Fee</span><span className="detail-value">{formatCurrency(repayment.late_fee)}</span></div>
          {repayment.payment_date && <div className="detail-row"><span className="detail-label">Payment Date</span><span className="detail-value">{formatDate(repayment.payment_date)}</span></div>}
        </div>
        {repayment.status !== 'paid' && (
          <div className="detail-section">
            <h3 className="detail-section-title">Record Payment</h3>
            <div className="form-group">
              <label className="form-label required">Amount Paid (₹)</label>
              <input type="number" className="form-input" value={paymentForm.amount_paid} onChange={e => setPaymentForm(f => ({ ...f, amount_paid: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Payment Date</label>
              <input type="date" className="form-input" value={paymentForm.payment_date} onChange={e => setPaymentForm(f => ({ ...f, payment_date: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Payment Reference</label>
              <input type="text" className="form-input" placeholder="Transaction ID" value={paymentForm.payment_reference} onChange={e => setPaymentForm(f => ({ ...f, payment_reference: e.target.value }))} />
            </div>
            <button className="btn btn-primary" onClick={handleRecordPayment} disabled={submitting}>{submitting ? 'Processing...' : 'Record Payment'}</button>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}