import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { get_payment, confirm_payment } from '../api-client'
import type { Payment } from '../types'

function ConfirmPage() {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const navigate = useNavigate();
  const { id } = useParams();

  useEffect(() => {
    if (!id) {
      navigate('/dashboard');
      return;
    }

    const loadPayment = async () => {
      try {
        const data = await get_payment(id);
        setPayment(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadPayment();
  }, [id, navigate]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setSubmitting(true);
    try {
      await confirm_payment(id, { otp });
      navigate(`/payments/${id}/status`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span>Loading payment details...</span>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="page-header">
        <h1 className="page-title">Payment Not Found</h1>
        <div className="card">
          <div className="card-body">
            <p>The requested payment could not be found.</p>
            <button className="btn" onClick={() => navigate('/dashboard')}>
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Confirm Payment</h1>
        <p className="page-subtitle">Please verify and confirm your payment</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Payment Details</h2>
        </div>
        <div className="card-body">
          <div className="form-grid">
            <div>
              <strong>To Account:</strong> {payment.to_account}
            </div>
            <div>
              <strong>Amount:</strong> <span className="amount">${payment.amount.toFixed(2)}</span>
            </div>
            <div>
              <strong>Description:</strong> {payment.description || 'No description'}
            </div>
            <div>
              <strong>Status:</strong> <span className={`pill pill-${payment.status}`}>{payment.status}</span>
            </div>
            <div>
              <strong>Reference:</strong> {payment.reference_number}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h2 className="card-title">Enter OTP</h2>
        </div>
        <div className="card-body">
          {error && (
            <div style={{ background: 'var(--error)', color: 'white', padding: '12px', borderRadius: 'var(--radius)', marginBottom: '24px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleConfirm}>
            <div className="form-group">
              <label className="form-label">OTP Code <span className="required">*</span></label>
              <input 
                className="form-input" 
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                minLength={6}
                pattern="[0-9]{6}"
                required
                style={{ textAlign: 'center', fontSize: '18px', letterSpacing: '4px' }}
              />
              <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                Please enter the 6-digit OTP sent to your registered mobile number
              </small>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-success" 
                disabled={submitting || otp.length !== 6}
              >
                {submitting ? 'Confirming...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ConfirmPage;