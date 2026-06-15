import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_approval, make_approval_decision, escalate_approval, submit_appeal, get_application } from '../api-client';
import type { ApprovalResponse, ApprovalDecision, EscalationRequest, AppealRequest, LoanApplicationResponse, ApprovalDecisionType, ApprovalLevel } from '../types';
import { APPROVAL_DECISION_OPTIONS, APPROVAL_LEVEL_OPTIONS } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export default function DecidePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [approval, setApproval] = useState<ApprovalResponse | null>(null);
  const [app, setApp] = useState<LoanApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalType, setModalType] = useState<'decide' | 'escalate' | 'appeal' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [decisionForm, setDecisionForm] = useState<ApprovalDecision>({ decision: 'approve', approved_amount: 0, approved_tenure_months: 12, interest_rate: 12 });
  const [escalationForm, setEscalationForm] = useState<EscalationRequest>({ escalation_reason: '' });
  const [appealForm, setAppealForm] = useState<AppealRequest>({ appeal_reason: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const approvalData = await get_approval(id);
      setApproval(approvalData);
      const appData = await get_application(approvalData.application_id);
      setApp(appData);
      setDecisionForm({ decision: 'approve', approved_amount: appData.requested_amount, approved_tenure_months: appData.tenure_months, interest_rate: 12 });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleDecision = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await make_approval_decision(id, decisionForm);
      setApproval(updated);
      setModalType(null);
      setToast({ type: 'success', message: 'Decision recorded' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleEscalate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await escalate_approval(id, escalationForm);
      setApproval(updated);
      setModalType(null);
      setToast({ type: 'success', message: 'Approval escalated' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleAppeal = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await submit_appeal(id, appealForm);
      setApproval(updated);
      setModalType(null);
      setToast({ type: 'success', message: 'Appeal submitted' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!approval) return <div className="alert alert-danger">Approval not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/approvals')}>← Back to Approvals</button>
      <div className="page-header">
        <div><h1 className="page-title">Approval Decision</h1><p className="page-subtitle">{approval.id.slice(0, 8)}...</p></div>
        <div className="flex gap-2">
          {approval.status === 'pending' && (
            <>
              <button className="btn btn-success" onClick={() => { setDecisionForm({ ...decisionForm, decision: 'approve' }); setModalType('decide'); }}>Approve</button>
              <button className="btn btn-warning" onClick={() => { setDecisionForm({ ...decisionForm, decision: 'conditional_approve' }); setModalType('decide'); }}>Conditional</button>
              <button className="btn btn-danger" onClick={() => { setDecisionForm({ ...decisionForm, decision: 'reject' }); setModalType('decide'); }}>Reject</button>
              <button className="btn btn-secondary" onClick={() => setModalType('escalate')}>Escalate</button>
            </>
          )}
          {approval.status === 'rejected' && <button className="btn btn-primary" onClick={() => setModalType('appeal')}>Submit Appeal</button>}
          <button className="btn btn-secondary" onClick={() => navigate(`/applications/${approval.application_id}`)}>View Application</button>
        </div>
      </div>
      {approval.sla_breached && <div className="alert alert-danger"><span>⏰</span><div><strong>SLA Breached</strong> - This approval has exceeded its deadline</div></div>}
      <div className="card mb-6">
        <div className="card-header"><h3 className="card-title">Approval Details</h3></div>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${approval.status === 'approved' ? 'pill-green' : approval.status === 'rejected' ? 'pill-red' : approval.status === 'pending' ? 'pill-yellow' : 'pill-orange'}`}>{approval.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Level</div><div className="detail-value">{approval.approval_level.toUpperCase()}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{approval.assigned_to_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">SLA Deadline</div><div className="detail-value">{formatDate(approval.sla_deadline)}</div></div>
          <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value amount">{approval.approved_amount ? formatCurrency(approval.approved_amount) : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Approved Tenure</div><div className="detail-value">{approval.approved_tenure_months ? `${approval.approved_tenure_months} months` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{approval.interest_rate ? `${approval.interest_rate}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">EMI Amount</div><div className="detail-value amount">{approval.emi_amount ? formatCurrency(approval.emi_amount) : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Decided By</div><div className="detail-value">{approval.decided_by_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Decided At</div><div className="detail-value">{approval.decided_at ? formatDate(approval.decided_at) : '-'}</div></div>
          {approval.rejection_reason && <div className="detail-item" style={{ gridColumn: '1/-1' }}><div className="detail-label">Rejection Reason</div><div className="detail-value" style={{ color: 'var(--accent-red)' }}>{approval.rejection_reason}</div></div>}
          {approval.decision_notes && <div className="detail-item" style={{ gridColumn: '1/-1' }}><div className="detail-label">Decision Notes</div><div className="detail-value">{approval.decision_notes}</div></div>}
          {approval.escalation_reason && <div className="detail-item" style={{ gridColumn: '1/-1' }}><div className="detail-label">Escalation Reason</div><div className="detail-value">{approval.escalation_reason}</div></div>}
          {approval.appeal_reason && <div className="detail-item" style={{ gridColumn: '1/-1' }}><div className="detail-label">Appeal Reason</div><div className="detail-value">{approval.appeal_reason}</div></div>}
        </div>
      </div>
      {app && (
        <div className="card">
          <div className="card-header"><h3 className="card-title">Application Context</h3></div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Applicant</div><div className="detail-value">{app.applicant_name}</div></div>
            <div className="detail-item"><div className="detail-label">Requested Amount</div><div className="detail-value amount">{formatCurrency(app.requested_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Tenure</div><div className="detail-value">{app.tenure_months} months</div></div>
            <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{app.loan_purpose.replace('_', ' ')}</div></div>
            <div className="detail-item"><div className="detail-label">Monthly Income</div><div className="detail-value amount">{formatCurrency(app.monthly_income)}</div></div>
            <div className="detail-item"><div className="detail-label">Employment</div><div className="detail-value">{app.employment_type.replace('_', ' ')}</div></div>
          </div>
        </div>
      )}
      {modalType === 'decide' && (
        <div className="modal-overlay" onClick={() => setModalType(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Make Decision</h3><button className="modal-close" onClick={() => setModalType(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full-width"><label className="form-label">Decision <span className="required">*</span></label><select className="select" value={decisionForm.decision} onChange={e => setDecisionForm({ ...decisionForm, decision: e.target.value as ApprovalDecisionType })}>{APPROVAL_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}</select></div>
                {decisionForm.decision !== 'reject' && (
                  <>
                    <div className="form-group"><label className="form-label">Approved Amount</label><input type="number" className="input" value={decisionForm.approved_amount || ''} onChange={e => setDecisionForm({ ...decisionForm, approved_amount: Number(e.target.value) })} /></div>
                    <div className="form-group"><label className="form-label">Tenure (months)</label><input type="number" className="input" value={decisionForm.approved_tenure_months || ''} onChange={e => setDecisionForm({ ...decisionForm, approved_tenure_months: Number(e.target.value) })} /></div>
                    <div className="form-group"><label className="form-label">Interest Rate (%)</label><input type="number" step="0.1" className="input" value={decisionForm.interest_rate || ''} onChange={e => setDecisionForm({ ...decisionForm, interest_rate: Number(e.target.value) })} /></div>
                  </>
                )}
                {decisionForm.decision === 'reject' && <div className="form-group full-width"><label className="form-label">Rejection Reason <span className="required">*</span></label><textarea className="textarea" value={decisionForm.rejection_reason || ''} onChange={e => setDecisionForm({ ...decisionForm, rejection_reason: e.target.value })} /></div>}
                <div className="form-group full-width"><label className="form-label">Decision Notes</label><textarea className="textarea" value={decisionForm.decision_notes || ''} onChange={e => setDecisionForm({ ...decisionForm, decision_notes: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button><button className="btn btn-primary" onClick={handleDecision} disabled={submitting}>{submitting ? 'Processing...' : 'Submit Decision'}</button></div>
          </div>
        </div>
      )}
      {modalType === 'escalate' && (
        <div className="modal-overlay" onClick={() => setModalType(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Escalate Approval</h3><button className="modal-close" onClick={() => setModalType(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full-width"><label className="form-label">Escalation Reason <span className="required">*</span></label><textarea className="textarea" value={escalationForm.escalation_reason} onChange={e => setEscalationForm({ ...escalationForm, escalation_reason: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Target Level</label><select className="select" value={escalationForm.target_level || ''} onChange={e => setEscalationForm({ ...escalationForm, target_level: e.target.value as ApprovalLevel || undefined })}><option value="">Auto</option>{APPROVAL_LEVEL_OPTIONS.filter(l => l !== 'auto').map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button><button className="btn btn-primary" onClick={handleEscalate} disabled={submitting || !escalationForm.escalation_reason}>{submitting ? 'Processing...' : 'Escalate'}</button></div>
          </div>
        </div>
      )}
      {modalType === 'appeal' && (
        <div className="modal-overlay" onClick={() => setModalType(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Submit Appeal</h3><button className="modal-close" onClick={() => setModalType(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Appeal Reason <span className="required">*</span></label><textarea className="textarea" value={appealForm.appeal_reason} onChange={e => setAppealForm({ ...appealForm, appeal_reason: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button><button className="btn btn-primary" onClick={handleAppeal} disabled={submitting || !appealForm.appeal_reason}>{submitting ? 'Processing...' : 'Submit Appeal'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}