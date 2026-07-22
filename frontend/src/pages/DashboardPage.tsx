import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_loans, get_payments, create_loan_application } from '../api-client';
import type { DashboardStatsResponse, LoanResponse, PaymentResponse, LoanApplicationCreateRequest } from '../types';
import { LOAN_TYPE_OPTIONS } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentLoans, setRecentLoans] = useState<LoanResponse[]>([]);
  const [recentPayments, setRecentPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [applicationForm, setApplicationForm] = useState<LoanApplicationCreateRequest>({
    customer_id: '',
    loan_type: 'PERSONAL',
    amount: 0,
    purpose: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [statsData, loansData, paymentsData] = await Promise.all([
          get_dashboard_stats(),
          get_loans({ page: 1, page_size: 5 }),
          get_payments({ page: 1, page_size: 5 })
        ]);
        setStats(statsData);
        setRecentLoans(loansData.items);
        setRecentPayments(paymentsData.items);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const handleApplyLoan = async () => {
    try {
      await create_loan_application(applicationForm);
      setToast('Loan application submitted successfully');
      setShowApplicationModal(false);
      navigate('/applications');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const refreshStats = async () => {
    try {
      const statsData = await get_dashboard_stats();
      setStats(statsData);
      setToast('Dashboard refreshed');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome to your loan management portal</p>
      </div>

      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/loans?status=ACTIVE')}>
          <div className="stat-value">{stats?.active_loans || 0}</div>
          <div className="stat-label">Active Loans</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats?.pending_applications || 0}</div>
          <div className="stat-label">Pending Applications</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">₹{stats?.total_outstanding?.toLocaleString() || 0}</div>
          <div className="stat-label">Total Outstanding</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/payments?status=OVERDUE')}>
          <div className="stat-value">{stats?.overdue_payments || 0}</div>
          <div className="stat-label">Overdue Payments</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <button className="btn btn-primary" onClick={() => setShowApplicationModal(true)}>
          Apply for Loan
        </button>
        <button className="btn btn-outline" onClick={refreshStats}>
          Refresh
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Loans</h3>
          </div>
          <div className="card-content">
            {recentLoans.length === 0 ? (
              <p className="empty-state">No loans found</p>
            ) : (
              recentLoans.map(loan => (
                <div key={loan.id} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className={`loan-type-${loan.loan_type.toLowerCase()} status-pill`}>{loan.loan_type}</span>
                    <span>₹{loan.outstanding_balance.toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Payments</h3>
          </div>
          <div className="card-content">
            {recentPayments.length === 0 ? (
              <p className="empty-state">No payments found</p>
            ) : (
              recentPayments.map(payment => (
                <div key={payment.id} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>₹{payment.amount.toLocaleString()}</span>
                    <span className={`status-${payment.status.toLowerCase()} status-pill`}>{payment.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showApplicationModal && (
        <div className="modal-overlay" onClick={() => setShowApplicationModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Apply for Loan</h3>
              <button onClick={() => setShowApplicationModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Customer ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={applicationForm.customer_id}
                  onChange={(e) => setApplicationForm({...applicationForm, customer_id: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Loan Type</label>
                <select
                  className="form-select"
                  value={applicationForm.loan_type}
                  onChange={(e) => setApplicationForm({...applicationForm, loan_type: e.target.value as any})}
                >
                  {LOAN_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <input
                  type="number"
                  className="form-input"
                  value={applicationForm.amount}
                  onChange={(e) => setApplicationForm({...applicationForm, amount: Number(e.target.value)})}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Purpose</label>
                <textarea
                  className="form-textarea"
                  value={applicationForm.purpose}
                  onChange={(e) => setApplicationForm({...applicationForm, purpose: e.target.value})}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn btn-primary" onClick={handleApplyLoan}>
                  Submit Application
                </button>
                <button className="btn btn-outline" onClick={() => setShowApplicationModal(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}