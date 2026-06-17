import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_payment, process_payment } from '../api-client';
import { Payment } from '../types';
export default function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const loadData = async () => {
    if (!id) return;
    try {
      const p = await get_payment(id);
      setPayment(p);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleProcess = async () => {
    if (!id) return;
    setProcessing(true);
    try {
      await process_payment(id);
      loadData();
      showToast('Payment processed');
    } catch (e) { showToast((e as Error).message); }
    finally { setProcessing(false); }
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { scheduled: 'pill-blue', processing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', retry_pending: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading payment...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!payment) return <div className="error-message">Payment not found</div>;
  return (
    <div>
      <div className="detail-header">
        <h2>Payment {payment.payment_number}</h2>
        <div className="detail-header-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          {(payment.status === 'scheduled' || payment.status === 'retry_pending') && (
            <button className="btn btn-success" disabled={processing} onClick={handleProcess}>
              {processing ? 'Processing...' : 'Process Payment'}
            </button>
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Payment Information</h3>
          <div className="detail-item"><label>Payment Number</label><span>{payment.payment_number}</span></div>
          <div className="detail-item"><label>Type</label><span>{payment.payment_type}</span></div>
          <div className="detail-item"><label>Status</label><span>{getStatusPill(payment.status)}</span></div>
          <div className="detail-item"><label>Retry Count</label><span>{payment.retry_count}</span></div>
        </div>
        <div className="detail-section">
          <h3>Amounts</h3>
          <div className="detail-item"><label>Total Amount</label><span>{formatCurrency(payment.amount)}</span></div>
          <div className="detail-item"><label>Principal</label><span>{formatCurrency(payment.principal_amount)}</span></div>
          <div className="detail-item"><label>Interest</label><span>{formatCurrency(payment.interest_amount)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Dates</h3>
          <div className="detail-item"><label>Due Date</label><span>{formatDate(payment.due_date)}</span></div>
          <div className="detail-item"><label>Paid Date</label><span>{payment.paid_date ? formatDate(payment.paid_date) : '-'}</span></div>
          <div className="detail-item"><label>Created</label><span>{formatDate(payment.created_at)}</span></div>
        </div>
      </div>
      {payment.failure_reason && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header"><span className="card-title">Failure Information</span></div>
          <div className="card-body"><p style={{ color: 'var(--danger)' }}>{payment.failure_reason}</p></div>
        </div>
      )}
      {payment.transaction_reference && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header"><span className="card-title">Transaction Reference</span></div>
          <div className="card-body"><p>{payment.transaction_reference}</p></div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}