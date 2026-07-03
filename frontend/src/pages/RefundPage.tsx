import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { refund_payment, get_payment } from '../api-client';
import type { PaymentResponse, RefundRequest } from '../types';

interface RefundPageProps {
  paymentId?: string;
}

export default function RefundPage({ paymentId }: RefundPageProps) {
  const navigate = useNavigate();
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [refundForm, setRefundForm] = useState<RefundRequest>({
    amount: 0,
    reason: '',
  });
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (paymentId) {
      loadPayment();
    }
  }, [paymentId]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPayment = async () => {
    if (!paymentId) return;
    
    setLoading(true);
    setError(null);
    try {
      const paymentData = await get_payment(paymentId);
      setPayment(paymentData);
      setRefundForm(prev => ({ ...prev, amount: paymentData.amount }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;

    setProcessing(true);
    try {
      await refund_payment(payment.id, refundForm);
      setToast('Refund processed successfully');
      setTimeout(() => navigate('/payments'), 2000);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const handleBack = () => {
    navigate('/payments');
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Process Refund</h1>
          <button onClick={handleBack} className="btn btn-secondary">
            Back to Payments
          </button>
        </div>
        <div className="loading">Loading payment details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Process Refund</h1>
          <button onClick={handleBack} className="btn btn-secondary">
            Back to Payments
          </button>
        </div>
        <div className="error">{error}</div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Process Refund</h1>
          <button onClick={handleBack} className="btn btn-secondary">
            Back to Payments
          </button>
        </div>
        <div className="empty-state">
          <div className="empty-state-title">Payment not found</div>
        </div>
      </div>
    );
  }

  if (payment.status !== 'COMPLETED') {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Process Refund</h1>
          <button onClick={handleBack} className="btn btn-secondary">
            Back to Payments
          </button>
        </div>
        <div className="error">
          Only completed payments can be refunded. Current status: {payment.status}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Process Refund</h1>
        <button onClick={handleBack} className="btn btn-secondary">
          Back to Payments
        </button>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <div style={{ padding: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem', color: 'var(--text-primary)' }}>
            Payment Details
          </h3>
          
          <div className="form-grid" style={{ marginBottom: '2rem' }}>
            <div className="form-group">
              <label className="form-label">Transaction ID</label>
              <div>{payment.transaction_id}</div>
            </div>

            <div className="form-group">
              <label className="form-label">Order</label>
              <div>{payment.order_number}</div>
            </div>

            <div className="form-group">
              <label className="form-label">Original Amount</label>
              <div className="currency">{payment.amount.toFixed(2)}</div>
            </div>

            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <div>{payment.payment_method.replace('_', ' ')}</div>
            </div>
          </div>

          <form onSubmit={handleRefund}>
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--text-primary)' }}>
              Refund Information
            </h3>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Refund Amount *</label>
                <input
                  type="number"
                  value={refundForm.amount}
                  onChange={(e) => setRefundForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                  className="form-input"
                  step="0.01"
                  min="0.01"
                  max={payment.amount}
                  required
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Reason for Refund</label>
                <textarea
                  value={refundForm.reason || ''}
                  onChange={(e) => setRefundForm(prev => ({ ...prev, reason: e.target.value }))}
                  className="form-textarea"
                  rows={4}
                  maxLength={500}
                  placeholder="Optional: Explain the reason for this refund"
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '2rem' }}>
              <button
                type="button"
                onClick={handleBack}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-danger"
                disabled={processing}
              >
                {processing ? 'Processing Refund...' : 'Process Refund'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}