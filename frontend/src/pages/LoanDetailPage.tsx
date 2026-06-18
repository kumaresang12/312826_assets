import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan, update_loan, approve_loan, reject_loan, list_payments, create_payment } from '../api-client';
import type { LoanResponse, LoanUpdate, LoanApproval, LoanRejection, PaymentResponse, PaymentCreate } from '../types';
import { PAYMENT_MODE_OPTIONS } from '../types';
function formatCurrency(n: number | null): string {
  if (n === null) return '-';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}
export default function LoanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editForm, setEditForm] = useState<LoanUpdate>({});
  const [approveForm, setApproveForm] = useState<LoanApproval>({ approved_amount: 0, approved_interest_rate: 0 });
  const [rejectForm, setRejectForm] = useState<LoanRejection>({ rejection_reason: '' });
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ loan_id: '', amount: 0, payment_mode: 'neft', payment_date: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [loanData, paymentsData] = await Promise.all([get_loan(id), list_payments({ loan_id: id, page_size: 100 })]);
      setLoan(loanData);
      setPayments(paymentsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleEdit = () => {
    if (!loan) return;
    setEditForm({ loan_amount: loan.loan_amount, tenure_months: loan.tenure_months, interest_rate: loan.interest_rate, purpose: loan.purpose, collateral_value: loan.collateral_value || undefined, collateral_description: loan.collateral_description || undefined });
    setShowEditModal(true);
  };
  const handleApprove = () => {
    if (!loan) return;
    setApproveForm({ approved_amount: loan.loan_amount, approved_interest_rate: loan.interest_rate });
    setShowApproveModal(true);
  };
  const handleReject = () => {
    setRejectForm({ rejection_reason: '' });
    setShowRejectModal(true);
  };
  const handleRecordPayment = () => {
    if (!id) return;
    setPaymentForm({ loan_id: id, amount: loan?.emi_amount || 0, payment_mode: 'neft', payment_date: new Date().toISOString().split('T')[0] });
    setShowPaymentModal(true);
  };
  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await update_loan(id, editForm);
      setToast('Loan updated successfully');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const submitApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await approve_loan(id, approveForm);
      setToast('Loan approved successfully');
      setShowApproveModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const submitReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await reject_loan(id, rejectForm);
      setToast('Loan rejected');
      setShowRejectModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_payment(paymentForm);
      setToast('Payment recorded successfully');
      setShowPaymentModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!loan) return null;
  const canEdit = ['draft', 'submitted'].includes(loan.status);
  const canApproveReject = loan.status === 'under_review';
  const canRecordPayment = ['disbursed', 'active'].includes(loan.status);
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{loan.loan_number}</h1>
          <p className="detail-subtitle"><span className="link" onClick={() => navigate(`/customers/${loan.customer_id}`)}>{loan.customer_name}</span></p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canApproveReject && <button className="btn btn-success" onClick={handleApprove}>Approve</button>}
          {canApproveReject && <button className="btn btn-danger" onClick={handleReject}>Reject</button>}
          {canEdit && <button className="btn btn-primary" onClick={handleEdit}>Edit</button>}
          {canRecordPayment && <button className="btn btn-primary" onClick={handleRecordPayment}>Record Payment</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill pill-${loan.loan_type}`}>{loan.loan_type}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${loan.status}`}>{loan.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Risk Rating</div><div className="detail-value">{loan.risk_rating ? <span className={`pill pill-${loan.risk_rating.toLowerCase()}`}>{loan.risk_rating}</span> : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">ECL Stage</div><div className="detail-value">{loan.ecl_stage?.replace('_', ' ') || '-'}</div></div>
        </div>
        <h3 className="section-title">Loan Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Requested Amount</div><div className="detail-value">{formatCurrency(loan.loan_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value">{formatCurrency(loan.approved_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{loan.interest_rate}%</div></div>
          <div className="detail-item"><div className="detail-label">Approved Rate</div><div className="detail-value">{loan.approved_interest_rate ? `${loan.approved_interest_rate}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Tenure</div><div className="detail-value">{loan.tenure_months} months</div></div>
          <div className="detail-item"><div className="detail-label">EMI Amount</div><div className="detail-value">{formatCurrency(loan.emi_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Outstanding Balance</div><div className="detail-value">{formatCurrency(loan.outstanding_balance)}</div></div>
          <div className="detail-item"><div className="detail-label">Total Paid</div><div className="detail-value">{formatCurrency(loan.total_paid)}</div></div>
          <div className="detail-item"><div className="detail-label">Next Due Date</div><div className="detail-value">{loan.next_due_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Days Past Due</div><div className="detail-value">{loan.days_past_due ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Disbursement Date</div><div className="detail-value">{loan.disbursement_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">LTV Ratio</div><div className="detail-value">{loan.ltv_ratio ? `${loan.ltv_ratio}%` : '-'}</div></div>
        </div>
        <div className="detail-grid" style={{ marginTop: '1rem' }}>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Purpose</div><div className="detail-value">{loan.purpose}</div></div>
        </div>
        {loan.collateral_value && (
          <div className="detail-grid" style={{ marginTop: '1rem' }}>
            <div className="detail-item"><div className="detail-label">Collateral Value</div><div className="detail-value">{formatCurrency(loan.collateral_value)}</div></div>
            <div className="detail-item"><div className="detail-label">Collateral</div><div className="detail-value">{loan.collateral_description || '-'}</div></div>
          </div>
        )}
        {loan.approval_notes && <div className="detail-grid" style={{ marginTop: '1rem' }}><div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Approval Notes</div><div className="detail-value">{loan.approval_notes}</div></div></div>}
        {loan.rejection_reason && <div className="detail-grid" style={{ marginTop: '1rem' }}><div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Rejection Reason</div><div className="detail-value" style={{ color: 'var(--danger)' }}>{loan.rejection_reason}</div></div></div>}
        <h3 className="section-title">Payment History ({payments.length})</h3>
        {payments.length === 0 ? <p style={{ color: 'var(--gray-500)' }}>No payments recorded.</p> : (
          <table className="data-table">
            <thead>
              <tr><th>Payment #</th><th>Date</th><th>Amount</th><th>Principal</th><th>Interest</th><th>Mode</th><th>Status</th></tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td>{p.payment_number}</td>
                  <td>{p.payment_date}</td>
                  <td>{formatCurrency(p.amount)}</td>
                  <td>{formatCurrency(p.principal_component)}</td>
                  <td>{formatCurrency(p.interest_component)}</td>
                  <td><span className={`pill pill-${p.payment_mode}`}>{p.payment_mode.toUpperCase()}</span></td>
                  <td><span className={`pill pill-${p.status}`}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Loan</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <form onSubmit={submitEdit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Loan Amount</label><input type="number" className="form-input" min={1000} value={editForm.loan_amount || ''} onChange={(e) => setEditForm({ ...editForm, loan_amount: Number(e.target.value) })} /></div>
                  <div className="form-group"><label className="form-label">Tenure (months)</label><input type="number" className="form-input" min={12} max={360} value={editForm.tenure_months || ''} onChange={(e) => setEditForm({ ...editForm, tenure_months: Number(e.target.value) })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Interest Rate (%)</label><input type="number" className="form-input" min={0} max={30} step={0.01} value={editForm.interest_rate || ''} onChange={(e) => setEditForm({ ...editForm, interest_rate: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Purpose</label><textarea className="form-textarea" value={editForm.purpose || ''} onChange={(e) => setEditForm({ ...editForm, purpose: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Collateral Value</label><input type="number" className="form-input" min={0} value={editForm.collateral_value || ''} onChange={(e) => setEditForm({ ...editForm, collateral_value: e.target.value ? Number(e.target.value) : undefined })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Collateral Description</label><textarea className="form-textarea" value={editForm.collateral_description || ''} onChange={(e) => setEditForm({ ...editForm, collateral_description: e.target.value })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Update</button></div>
            </form>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Approve Loan</h2><button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button></div>
            <form onSubmit={submitApprove}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Approved Amount <span className="required">*</span></label><input type="number" className="form-input" required min={1000} value={approveForm.approved_amount} onChange={(e) => setApproveForm({ ...approveForm, approved_amount: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Approved Interest Rate (%) <span className="required">*</span></label><input type="number" className="form-input" required min={0} max={30} step={0.01} value={approveForm.approved_interest_rate} onChange={(e) => setApproveForm({ ...approveForm, approved_interest_rate: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Approval Notes</label><textarea className="form-textarea" value={approveForm.approval_notes || ''} onChange={(e) => setApproveForm({ ...approveForm, approval_notes: e.target.value })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button><button type="submit" className="btn btn-success">Approve</button></div>
            </form>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Reject Loan</h2><button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button></div>
            <form onSubmit={submitReject}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Rejection Reason <span className="required">*</span></label><textarea className="form-textarea" required value={rejectForm.rejection_reason} onChange={(e) => setRejectForm({ rejection_reason: e.target.value })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button><button type="submit" className="btn btn-danger">Reject</button></div>
            </form>
          </div>
        </div>
      )}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Payment</h2><button className="modal-close" onClick={() => setShowPaymentModal(false)}>&times;</button></div>
            <form onSubmit={submitPayment}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Amount <span className="required">*</span></label><input type="number" className="form-input" required min={0.01} step={0.01} value={paymentForm.amount || ''} onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} /></div>
                  <div className="form-group"><label className="form-label">Payment Date <span className="required">*</span></label><input type="date" className="form-input" required value={paymentForm.payment_date} onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Payment Mode <span className="required">*</span></label><select className="form-select" required value={paymentForm.payment_mode} onChange={(e) => setPaymentForm({ ...paymentForm, payment_mode: e.target.value as PaymentCreate['payment_mode'] })}>{PAYMENT_MODE_OPTIONS.map((m) => <option key={m} value={m}>{m.toUpperCase()}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Reference Number</label><input type="text" className="form-input" value={paymentForm.reference_number || ''} onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Remarks</label><textarea className="form-textarea" value={paymentForm.remarks || ''} onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Record Payment</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}