import { useState, useEffect } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { get_account, get_payment } from '../api-client'
import type { Account, Payment } from '../types'

function SummaryPage() {
  const [account, setAccount] = useState<Account | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const isPaymentStatus = location.pathname.includes('/payments/') && location.pathname.includes('/status');
  const isAccountDetail = location.pathname.includes('/accounts/') && !location.pathname.includes('/status');

  useEffect(() => {
    if (!id) {
      navigate('/dashboard');
      return;
    }

    const loadData = async () => {
      try {
        if (isPaymentStatus) {
          const data = await get_payment(id);
          setPayment(data);
        } else if (isAccountDetail) {
          const data = await get_account(id);
          setAccount(data);
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, isPaymentStatus, isAccountDetail, navigate]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span>Loading...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Error</h1>
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
            <button className="btn" onClick={() => navigate('/dashboard')}>
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isPaymentStatus && payment) {
    const isCompleted = payment.status === 'completed';
    const isFailed = payment.status === 'failed' || payment.status === 'cancelled';

    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Payment Status</h1>
          <p className="page-subtitle">Payment Reference: {payment.reference_number}</p>
        </div>

        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>
              {isCompleted ? '✅' : isFailed ? '❌' : '⏳'}
            </div>
            
            <h2 style={{ margin: '0 0 8px 0', color: isCompleted ? 'var(--success)' : isFailed ? 'var(--error)' : 'var(--warning)' }}>
              Payment {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
            </h2>
            
            <div className="form-grid" style={{ marginTop: '32px', textAlign: 'left' }}>
              <div>
                <strong>Amount:</strong> <span className="amount">${payment.amount.toFixed(2)}</span>
              </div>
              <div>
                <strong>To Account:</strong> {payment.to_account}
              </div>
              <div>
                <strong>Description:</strong> {payment.description || 'No description'}
              </div>
              <div>
                <strong>Status:</strong> <span className={`pill pill-${payment.status}`}>{payment.status}</span>
              </div>
              <div>
                <strong>Date:</strong> {new Date(payment.created_at).toLocaleString()}
              </div>
              <div>
                <strong>Reference:</strong> {payment.reference_number}
              </div>
            </div>

            <div style={{ marginTop: '32px' }}>
              <button className="btn" onClick={() => navigate('/dashboard')}>
                Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isAccountDetail && account) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Account Details</h1>
          <p className="page-subtitle">{account.account_number}</p>
        </div>
        
        <div className="card">
          <div className="card-body">
            <div className="form-grid">
              <div>
                <strong>Account Number:</strong> {account.account_number}
              </div>
              <div>
                <strong>Account Type:</strong> <span className={`pill pill-${account.account_type}`}>{account.account_type}</span>
              </div>
              <div>
                <strong>Nickname:</strong> {account.nickname || '-'}
              </div>
              <div>
                <strong>Balance:</strong> <span className="amount">${account.balance.toFixed(2)}</span>
              </div>
              <div>
                <strong>Available Balance:</strong> <span className="amount">${(account.available_balance || account.balance).toFixed(2)}</span>
              </div>
              <div>
                <strong>Currency:</strong> {account.currency || 'USD'}
              </div>
              <div>
                <strong>Status:</strong> <span className={`pill pill-${account.status}`}>{account.status}</span>
              </div>
              <div>
                <strong>Created:</strong> {new Date(account.created_at).toLocaleDateString()}
              </div>
              <div>
                <strong>Last Updated:</strong> {new Date(account.updated_at).toLocaleDateString()}
              </div>
            </div>
            <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
              <button className="btn btn-secondary" onClick={() => navigate('/accounts')}>
                Back to Accounts
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-header">
      <h1 className="page-title">Not Found</h1>
      <div className="card">
        <div className="card-body">
          <p>The requested item could not be found.</p>
          <button className="btn" onClick={() => navigate('/dashboard')}>
            Return to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

export default SummaryPage;