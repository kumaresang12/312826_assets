import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_emi_schedule, get_loan } from '../api-client';
import type { EMIScheduleResponse, LoanResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function EmiSchedulePage() {
  const { loan_id } = useParams<{ loan_id: string }>();
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState<EMIScheduleResponse | null>(null);
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!loan_id) return;
    
    const loadData = async () => {
      try {
        const [scheduleData, loanData] = await Promise.all([
          get_emi_schedule(loan_id),
          get_loan(loan_id)
        ]);
        setSchedule(scheduleData);
        setLoan(loanData);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [loan_id]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!schedule || !loan) {
    return (
      <div className="empty-state">
        <p>EMI schedule not found</p>
        <button className="btn btn-primary" onClick={() => navigate('/loans')}>
          Back to Loans
        </button>
      </div>
    );
  }

  const columns: Column<typeof schedule.installments[0]>[] = [
    { key: 'installment_number', header: 'EMI #' },
    { key: 'due_date', header: 'Due Date', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'principal_amount', header: 'Principal', render: (value) => `₹${Number(value).toLocaleString()}` },
    { key: 'interest_amount', header: 'Interest', render: (value) => `₹${Number(value).toLocaleString()}` },
    { key: 'total_amount', header: 'Total EMI', render: (value) => `₹${Number(value).toLocaleString()}` },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">EMI Schedule</h1>
        <p className="page-subtitle">{loan.loan_type} Loan - ₹{loan.principal_amount.toLocaleString()}</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Loan Details</h3>
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <div className="stat-label">Principal Amount</div>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>₹{loan.principal_amount.toLocaleString()}</div>
            </div>
            <div>
              <div className="stat-label">Interest Rate</div>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>{loan.interest_rate}%</div>
            </div>
            <div>
              <div className="stat-label">Tenure</div>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>{loan.tenure_months} months</div>
            </div>
            <div>
              <div className="stat-label">Monthly EMI</div>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>₹{loan.emi_amount.toLocaleString()}</div>
            </div>
            <div>
              <div className="stat-label">Outstanding Balance</div>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>₹{loan.outstanding_balance.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <button className="btn btn-outline" onClick={() => navigate('/loans')}>
          ← Back to Loans
        </button>
      </div>

      <DataTable data={schedule.installments} columns={columns} />

      {toast && (
        <div className="toast error" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}