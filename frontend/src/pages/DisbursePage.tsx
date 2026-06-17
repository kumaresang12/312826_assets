import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan, disburse_loan, list_repayments } from '../api-client';
import type { LoanResponse, DisbursementRequest, RepaymentResponse, DisbursementMode } from '../types';
import { DISBURSEMENT_MODE_OPTIONS } from '../types';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN')}`;
}
export default function LoanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [repayments, setRepayments] = useState<RepaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showDisburseModal, setShowDisburseModal] = useState(false);
  const [disburseForm, setDisburseForm] = useState<DisbursementRequest>({ disbursement_mode: 'neft', bank_account_number: '', ifsc_code: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [loanData, repData] = await Promise.all([get_loan(id), list_repayments({ loan_id: id, page_size: 100 })]);
        setLoan(loanData);
        setRepayments(repData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleDisburse = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await disburse_loan(id, disburseForm);
      setLoan(updated);
      setShowDisburseModal(false);
      setToast('Loan disbursed successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!loan) return <div className="error">Loan not found</div>;
  const canDisburse = loan.status === 'active' && !loan.disbursement_date;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Loan {loan.loan_number}</h1>
          <p className="detail-subtitle">{loan.customer_name}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canDisburse && <button className="btn btn-primary" onClick={() => setShowDisburseModal(true)}>Disburse</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Loan Details</h3>
          <div className="detail-row"><span className="detail-label">Loan Type</span><span className="detail-value"><span className={`pill pill-${loan.loan_type}`}>{loan.loan_type}</span></span></div>
          <div className="detail-row"><span className="detail-label">Principal Amount</span><span className="detail-value">{formatCurrency(loan.principal_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Interest Rate</span><span className="detail-value">{loan.interest_rate}%</span></div>
          <div className="detail-row"><span className="detail-label">Tenure</span><span className="detail-value">{loan.tenure_months} months</span></div>
          <div className="detail-row"><span className="detail-label">EMI Amount</span><span className="detail-value">{formatCurrency(loan.emi_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Outstanding</span><span className="detail-value">{formatCurrency(loan.outstanding_balance)}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Status Information</h3>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${loan.status}`}>{loan.status.replace('_', ' ')}</span></span></div>
          <div className="detail-row"><span className="detail-label">Disbursement Date</span><span className="detail-value">{formatDate(loan.disbursement_date)}</span></div>
          <div className="detail-row"><span className="detail-label">Disbursement Mode</span><span className="detail-value">{loan.disbursement_mode?.toUpperCase() || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Next EMI Date</span><span className="detail-value">{formatDate(loan.next_emi_date)}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(loan.created_at)}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 className="detail-section-title">Repayment Schedule ({repayments.length})</h3>
        {repayments.length === 0 ? <p style={{ color: 'var(--gray-500)' }}>No repayments scheduled yet.</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Due Date</th>
                  <th>EMI Amount</th>
                  <th>Principal</th>
                  <th>Interest</th>
                  <th>Amount Paid</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {repayments.map(r => (
                  <tr key={r.id}>
                    <td>{r.installment_number}</td>
                    <td>{formatDate(r.due_date)}</td>
                    <td>{formatCurrency(r.emi_amount)}</td>
                    <td>{formatCurrency(r.principal_component)}</td>
                    <td>{formatCurrency(r.interest_component)}</td>
                    <td>{formatCurrency(r.amount_paid)}</td>
                    <td><span className={`pill pill-${r.status}`}>{r.status.replace('_', ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showDisburseModal && (
        <div className="modal-overlay" onClick={() => setShowDisburseModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Disburse Loan</h2>
              <button className="modal-close" onClick={() => setShowDisburseModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Disbursement Mode</label>
                <select className="form-select" value={disburseForm.disbursement_mode} onChange={e => setDisburseForm(f => ({ ...f, disbursement_mode: e.target.value as DisbursementMode }))}>
                  {DISBURSEMENT_MODE_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Bank Account Number</label>
                <input type="text" className="form-input" value={disburseForm.bank_account_number} onChange={e => setDisburseForm(f => ({ ...f, bank_account_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">IFSC Code</label>
                <input type="text" className="form-input" value={disburseForm.ifsc_code} onChange={e => setDisburseForm(f => ({ ...f, ifsc_code: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDisburseModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDisburse} disabled={submitting}>{submitting ? 'Processing...' : 'Disburse'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}