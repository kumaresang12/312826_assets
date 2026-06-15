import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_approval_workflow, approve_workflow_step, reject_workflow_step, escalate_workflow } from '../api-client';
import type { ApprovalWorkflowDetailResponse, ApprovalDecisionRequest, RejectionRequest, EscalationRequest } from '../types';
import { REJECTION_REASON_OPTIONS } from '../types';
export default function RejectPage() {
  const { workflowId } = useParams<{ workflowId: string }>();
  const navigate = useNavigate();
  const [workflow, setWorkflow] = useState<ApprovalWorkflowDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [action, setAction] = useState<'approve' | 'reject' | 'escalate' | null>(null);
  const [approveForm, setApproveForm] = useState<ApprovalDecisionRequest>({ approver_id: '', approved_amount: 0, comments: '' });
  const [rejectForm, setRejectForm] = useState<RejectionRequest>({ approver_id: '', rejection_reason: 'OTHER', comments: '' });
  const [escalateForm, setEscalateForm] = useState<EscalationRequest>({ escalated_by: '', escalation_reason: '' });
  const load = async () => {
    if (!workflowId) return;
    setLoading(true);
    try { const w = await get_approval_workflow(workflowId); setWorkflow(w); }
    catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [workflowId]);
  const handleApprove = async () => {
    if (!workflowId) return;
    setProcessing(true);
    try {
      await approve_workflow_step(workflowId, approveForm);
      setToast('Approved successfully');
      setAction(null);
      load();
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(false); }
  };
  const handleReject = async () => {
    if (!workflowId) return;
    setProcessing(true);
    try {
      await reject_workflow_step(workflowId, rejectForm);
      setToast('Rejected');
      setAction(null);
      load();
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(false); }
  };
  const handleEscalate = async () => {
    if (!workflowId) return;
    setProcessing(true);
    try {
      await escalate_workflow(workflowId, escalateForm);
      setToast('Escalated');
      setAction(null);
      load();
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(false); }
  };
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!workflow) return <div className="card"><p>Workflow not found</p></div>;
  const canAct = workflow.status === 'PENDING' || workflow.status === 'IN_PROGRESS';
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '8px' }}>← Back</button>
          <h1 className="page-title">Approval Workflow</h1>
          <p className="page-subtitle">{workflow.application_number} • {workflow.customer_name}</p>
        </div>
        {canAct && (
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-success" onClick={() => setAction('approve')}>✅ Approve</button>
            <button className="btn btn-danger" onClick={() => setAction('reject')}>❌ Reject</button>
            <button className="btn btn-secondary" onClick={() => setAction('escalate')}>⬆️ Escalate</button>
          </div>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Workflow Details</h3></div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Requested Amount</div><div className="detail-value amount-large">{formatCurrency(workflow.requested_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value amount">{workflow.approved_amount ? formatCurrency(workflow.approved_amount) : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`badge ${workflow.status === 'APPROVED' ? 'badge-success' : workflow.status === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>{workflow.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{workflow.approved_interest_rate ? `${workflow.approved_interest_rate}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Current Level</div><div className="detail-value">{workflow.current_level}</div></div>
            <div className="detail-item"><div className="detail-label">Required Level</div><div className="detail-value">{workflow.required_level}</div></div>
          </div>
          <h4 className="section-title">Approval Steps</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {workflow.steps.map(step => (
              <div key={step.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-sm)', borderLeft: `4px solid ${step.status === 'APPROVED' ? 'var(--color-success)' : step.status === 'REJECTED' ? 'var(--color-danger)' : 'var(--color-border)'}` }}>
                <div>
                  <div style={{ fontWeight: '500' }}>Step {step.step_number}: {step.approval_level}</div>
                  {step.approver_name && <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>By: {step.approver_name}</div>}
                  {step.comments && <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '4px' }}>{step.comments}</div>}
                </div>
                <span className={`badge ${step.status === 'APPROVED' ? 'badge-success' : step.status === 'REJECTED' ? 'badge-danger' : 'badge-default'}`}>{step.status}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          {workflow.risk_assessment && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Risk Assessment</h3></div>
              <div className="detail-item"><div className="detail-label">Score</div><div className="detail-value">{workflow.risk_assessment.risk_score}</div></div>
              <div className="detail-item"><div className="detail-label">Grade</div><div className="detail-value"><span className="badge badge-info">{workflow.risk_assessment.risk_grade}</span></div></div>
              <div className="detail-item"><div className="detail-label">Recommendation</div><div className="detail-value"><span className={`badge ${workflow.risk_assessment.recommendation === 'APPROVE' ? 'badge-success' : workflow.risk_assessment.recommendation === 'REJECT' ? 'badge-danger' : 'badge-warning'}`}>{workflow.risk_assessment.recommendation}</span></div></div>
            </div>
          )}
        </div>
      </div>
      {action === 'approve' && (
        <div className="modal-overlay" onClick={() => setAction(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Approve Application</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Approver ID *</label>
                <input className="form-input" value={approveForm.approver_id} onChange={e => setApproveForm({ ...approveForm, approver_id: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Approved Amount *</label>
                <input className="form-input" type="number" value={approveForm.approved_amount} onChange={e => setApproveForm({ ...approveForm, approved_amount: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Comments</label>
                <textarea className="form-input" value={approveForm.comments || ''} onChange={e => setApproveForm({ ...approveForm, comments: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAction(null)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={processing}>{processing ? 'Processing...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {action === 'reject' && (
        <div className="modal-overlay" onClick={() => setAction(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Reject Application</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Approver ID *</label>
                <input className="form-input" value={rejectForm.approver_id} onChange={e => setRejectForm({ ...rejectForm, approver_id: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <select className="form-input" value={rejectForm.rejection_reason} onChange={e => setRejectForm({ ...rejectForm, rejection_reason: e.target.value as typeof rejectForm.rejection_reason })}>
                  {REJECTION_REASON_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Comments</label>
                <textarea className="form-input" value={rejectForm.comments || ''} onChange={e => setRejectForm({ ...rejectForm, comments: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAction(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={processing}>{processing ? 'Processing...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {action === 'escalate' && (
        <div className="modal-overlay" onClick={() => setAction(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Escalate Workflow</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Escalated By *</label>
                <input className="form-input" value={escalateForm.escalated_by} onChange={e => setEscalateForm({ ...escalateForm, escalated_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Escalation Reason *</label>
                <textarea className="form-input" value={escalateForm.escalation_reason} onChange={e => setEscalateForm({ ...escalateForm, escalation_reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAction(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEscalate} disabled={processing}>{processing ? 'Processing...' : 'Escalate'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}<button onClick={() => setToast(null)}>×</button></div>}
    </div>
  );
}