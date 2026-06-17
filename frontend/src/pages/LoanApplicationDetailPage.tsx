import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, submit_loan_application, approve_loan_application, reject_loan_application, list_repayments } from '../api-client';
import type { LoanApplicationResponse, RepaymentResponse, ApproveApplicationRequest, RejectApplicationRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN') : '-';
const formatCurrency = (n: number | null) => n !== null ? '₹' + n.toLocaleString('en-IN') : '-';
const typePillClass = (t: string) => ({ personal: 'pill-blue', home: 'pill-green', auto: 'pill-purple', sme: 'pill-orange' }[t] || 'pill-gray');
const statusPillClass = (s: string) => ({ draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-teal', closed: 'pill-gray' }[s] || 'pill-gray');
const repaymentStatusPillClass = (s: string) => ({ scheduled: 'pill-blue', paid: 'pill-green', overdue: 'pill-red', partially_paid: 'pill-orange' }[s] || 'pill-gray');
export default function LoanApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplicationResponse | null>(null);
  const [repayments, setRepayments] = useState<RepaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [approveModal, setApproveModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [approveForm, setApproveForm] = useState<ApproveApplicationRequest>({ approved_amount: 0, interest_rate: 0, tenure_months: 12 });
  const [rejectForm, setRejectForm] = useState<RejectApplicationRequest>({ rejection_reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [a, r] = await Promise.all([get_loan_application(id), list_repayments({ application_id: id })]);
        setApp(a);
        setRepayments(r.items);
        setApproveForm({ approved_amount: a.requested_amount, interest_rate: 12, tenure_months: a.requested_tenure_months });
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleSubmit = async () => {
    if (!id || !window.confirm('Submit this application for review?')) return;
    setSubmitting(true);
    try { const updated = await submit_loan_application(id); setApp(updated); showToast('Application submitted'); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try { const updated = await approve_loan_application(id, approveForm); setApp(updated); setApproveModal(false); showToast('Application approved'); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleReject = async () => {
    if (!id) return;
    setSubmitting(true);
    try { const updated = await reject_loan_application(id, rejectForm); setApp(updated); setRejectModal(false); showToast('Application rejected'); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const repaymentColumns: Column<RepaymentResponse>[] = [
    { key: 'emi_number', header: 'EMI #' },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(v as string) },
    { key: 'principal_amount', header: 'Principal', render: (v) => formatCurrency(v as number) },
    { key: 'interest_amount', header: 'Interest', render: (v) => formatCurrency(v as number) },
    { key: 'total_amount', header: 'Total', render: (v) => formatCurrency(v as number) },
    { key: 'amount_paid', header: 'Paid', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${repaymentStatusPillClass(v as string)}`}>{v as string}</span> },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!app) return <div className="card"><p>Application not found</p></div>;
  const canSubmit = app.status === 'draft';
  const canApproveReject = app.status === 'submitted' || app.status === 'under_review';
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/loan-applications')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Back to Applications
      </button>
      <div className="page-header">
        <h1 className="page-title">Application {app.application_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {canSubmit && <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>}
          {canApproveReject && <button className="btn btn-success" onClick={() => setApproveModal(true)}>Approve</button>}
          {canApproveReject && <button className="btn btn-danger" onClick={() => setRejectModal(true)}>Reject</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Application #</div><div className="detail-value">{app.application_number}</div></div>
          <div className="detail-item"><div className="detail-label">Customer</div><div className="detail-value">{app.customer_name}</div></div>
          <div className="detail-item"><div className="detail-label">Loan Type</div><div className="detail-value"><span className={`pill ${typePillClass(app.loan_type)}`}>{app.loan_type}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(app.status)}`}>{app.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Requested Amount</div><div className="detail-value">{formatCurrency(app.requested_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Requested Tenure</div><div className="detail-value">{app.requested_tenure_months} months</div></div>
          <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value">{formatCurrency(app.approved_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{app.interest_rate !== null ? `${app.interest_rate}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Approved Tenure</div><div className="detail-value">{app.approved_tenure_months !== null ? `${app.approved_tenure_months} months` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">EMI Amount</div><div className="detail-value">{formatCurrency(app.emi_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{app.purpose}</div></div>
          <div className="detail-item"><div className="detail-label">Collateral</div><div className="detail-value">{app.collateral_details || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Employer</div><div className="detail-value">{app.employer_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Years at Job</div><div className="detail-value">{app.years_at_current_job !== null ? app.years_at_current_job : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Disbursement Date</div><div className="detail-value">{formatDate(app.disbursement_date)}</div></div>
          {app.rejection_reason && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Rejection Reason</div><div className="detail-value" style={{ color: 'var(--danger)' }}>{app.rejection_reason}</div></div>}
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(app.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(app.updated_at)}</div></div>
        </div>
      </div>
      <h3 className="section-title">Repayment Schedule</h3>
      <div className="card">
        <DataTable data={repayments} columns={repaymentColumns} keyField="id" />
      </div>
      {approveModal && (
        <div className="modal-overlay" onClick={() => setApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Application</h2>
              <button className="modal-close" onClick={() => setApproveModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Approved Amount <span className="required">*</span></label>
                <input className="form-input" type="number" value={approveForm.approved_amount} onChange={(e) => setApproveForm({ ...approveForm, approved_amount: Number(e.target.value) })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Interest Rate (%) <span className="required">*</span></label>
                  <input className="form-input" type="number" step="0.01" value={approveForm.interest_rate} onChange={(e) => setApproveForm({ ...approveForm, interest_rate: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (Months) <span className="required">*</span></label>
                  <input className="form-input" type="number" value={approveForm.tenure_months} onChange={(e) => setApproveForm({ ...approveForm, tenure_months: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <textarea className="form-input" value={approveForm.remarks || ''} onChange={(e) => setApproveForm({ ...approveForm, remarks: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={submitting}>{submitting ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {rejectModal && (
        <div className="modal-overlay" onClick={() => setRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Application</h2>
              <button className="modal-close" onClick={() => setRejectModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rejection Reason <span className="required">*</span></label>
                <textarea className="form-input" value={rejectForm.rejection_reason} onChange={(e) => setRejectForm({ rejection_reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={submitting || !rejectForm.rejection_reason}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}