import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan, get_emi_schedule } from '../api-client';
import type { LoanResponse, EMIScheduleResponse, EMIStatus, LoanStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(amount: number): string { return '₹' + amount.toLocaleString('en-IN'); }
function formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('en-IN'); }
function getStatusPill(status: LoanStatus): string { const map: Record<LoanStatus, string> = { active: 'pill-green', closed: 'pill-gray', overdue: 'pill-red' }; return map[status]; }
function getEmiStatusPill(status: EMIStatus): string { const map: Record<EMIStatus, string> = { paid: 'pill-green', pending: 'pill-yellow', overdue: 'pill-red' }; return map[status]; }
export default function EmiSchedulePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [schedule, setSchedule] = useState<EMIScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [loanRes, scheduleRes] = await Promise.all([get_loan(id), get_emi_schedule(id)]);
        setLoan(loanRes);
        setSchedule(scheduleRes);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const columns: Column<EMIScheduleResponse['schedule'][0]>[] = [
    { key: 'emi_number', header: 'EMI #' },
    { key: 'due_date', header: 'Due Date', render: v => formatDate(v as string) },
    { key: 'principal_component', header: 'Principal', render: v => formatCurrency(v as number) },
    { key: 'interest_component', header: 'Interest', render: v => formatCurrency(v as number) },
    { key: 'total_emi', header: 'Total EMI', render: v => formatCurrency(v as number) },
    { key: 'outstanding_balance', header: 'Outstanding', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getEmiStatusPill(v as EMIStatus)}`}>{String(v)}</span> }
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card"><div className="error-text">{error}</div></div>;
  if (!loan) return <div className="card"><div className="empty-state">Loan not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/loans')}>← Back</button>
          <h1 className="page-title">Loan {loan.loan_account_number}</h1>
          <span className={`pill ${getStatusPill(loan.status)}`}>{loan.status}</span>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-label">Principal</div><div className="stat-value">{formatCurrency(loan.principal_amount)}</div></div>
        <div className="stat-card"><div className="stat-label">Outstanding</div><div className="stat-value">{formatCurrency(loan.outstanding_principal)}</div></div>
        <div className="stat-card"><div className="stat-label">Total Paid</div><div className="stat-value success">{formatCurrency(loan.total_paid)}</div></div>
        <div className="stat-card"><div className="stat-label">EMI Amount</div><div className="stat-value">{formatCurrency(loan.emi_amount)}</div></div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="section-title">Loan Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Interest Rate</span><span className="detail-value">{loan.interest_rate}%</span></div>
          <div className="detail-item"><span className="detail-label">Tenure</span><span className="detail-value">{loan.tenure_months} months</span></div>
          <div className="detail-item"><span className="detail-label">Disbursement Date</span><span className="detail-value">{formatDate(loan.disbursement_date)}</span></div>
          <div className="detail-item"><span className="detail-label">First EMI Date</span><span className="detail-value">{formatDate(loan.first_emi_date)}</span></div>
          <div className="detail-item"><span className="detail-label">Next EMI Date</span><span className="detail-value">{formatDate(loan.next_emi_date)}</span></div>
          <div className="detail-item"><span className="detail-label">EMIs Paid</span><span className="detail-value">{loan.emis_paid} / {loan.emis_paid + loan.emis_remaining}</span></div>
        </div>
        {loan.is_overdue && loan.overdue_amount && (
          <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--danger-light)', borderRadius: 'var(--radius)', color: 'var(--danger)' }}>
            <strong>Overdue:</strong> {formatCurrency(loan.overdue_amount)} ({loan.overdue_days} days)
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate(`/loans/${id}/payments`)}>View Payments</button>
        <button className="btn btn-secondary" onClick={() => navigate(`/loans/${id}/foreclosure`)}>Foreclosure Quote</button>
        <button className="btn btn-secondary" onClick={() => navigate(`/loans/${id}/statement`)}>Download Statement</button>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">EMI Schedule</h3></div>
        {schedule ? <DataTable data={schedule.schedule} columns={columns} /> : <div className="empty-state">No schedule available</div>}
      </div>
    </div>
  );
}