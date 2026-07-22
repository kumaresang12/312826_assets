import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_payment, get_payment_receipt } from '../api-client';
import type { PaymentResponse } from '../types';

export default function ReceiptPage() {
  const { payment_id } = useParams<{ payment_id: string }>();
  const navigate = useNavigate();
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!payment_id) return;
    
    const loadPayment = async () => {
      try {
        const paymentData = await get_payment(payment_id);
        setPayment(paymentData);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    
    loadPayment();
  }, [payment_id]);

  const handleDownload = async () => {
    if (!payment_id) return;
    
    setDownloading(true);
    try {
      const blob = await get_payment_receipt(payment_id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `payment-receipt-${payment_id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setToast('Receipt downloaded successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="empty-state">
        <p>Payment not found</p>
        <button className="btn btn-primary" onClick={() => navigate('/payments')}>
          Back to Payments
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payment Receipt</h1>
        <p className="page-subtitle">Payment ID: {payment.id.slice(0, 8)}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Payment Details</h3>
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <div className="stat-label">Amount</div>
              <div className="stat-value">₹{payment.amount.toLocaleString()}</div>
            </div>
            <div>
              <div className="stat-label">Payment Date</div>
              <div className="stat-value" style={{ fontSize: '1rem' }}>
                {new Date(payment.payment_date).toLocaleDateString()}
              </div>
            </div>
            <div>
              <div className="stat-label">Payment Method</div>
              <div className="stat-value" style={{ fontSize: '1rem' }}>
                {payment.payment_method.replace('_', ' ')}
              </div>
            </div>
            <div>
              <div className="stat-label">Status</div>
              <span className={`status-pill status-${payment.status.toLowerCase()}`}>
                {payment.status}
              </span>
            </div>
            {payment.reference_number && (
              <div>
                <div className="stat-label">Reference Number</div>
                <div className="stat-value" style={{ fontSize: '1rem' }}>
                  {payment.reference_number}
                </div>
              </div>
            )}
            <div>
              <div className="stat-label">Created At</div>
              <div className="stat-value" style={{ fontSize: '1rem' }}>
                {new Date(payment.created_at).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
        <button 
          className="btn btn-primary" 
          onClick={handleDownload}
          disabled={downloading || payment.status !== 'COMPLETED'}
        >
          {downloading ? 'Downloading...' : 'Download PDF Receipt'}
        </button>
        <button className="btn btn-outline" onClick={() => navigate('/payments')}>
          Back to Payments
        </button>
      </div>

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}