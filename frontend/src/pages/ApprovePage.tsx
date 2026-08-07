import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_approval, approve_claim, reject_claim } from '../api-client';
import type { ApprovalDetailResponse, ApprovalDecision, ApprovalStatus, ComplianceStatus, ValidationStatus } from '../types';
export default function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [approval, setApproval] = useState<ApprovalDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showDecisionModal, setShowDecisionModal] = useState<'approve' | 'reject' | null>(null);
  const [decisionForm, setDecisionForm] = useState<ApprovalDecision>({ comments: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => { if (id) loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try { const data = await get_approval(id!); setApproval(data); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionForm.comments.trim()) { setToast('Please provide comments'); return; }
    setSubmitting(true);
    try {
      if (showDecisionModal === 'approve') { await approve_claim(id!, decisionForm); setToast('Claim approved'); }
      else { await reject_claim(id!, decisionForm); setToast('Claim rejected'); }
      setShowDecisionModal(null);
      navigate('/approvals');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const formatCurrency = (amount: number, currency = 'USD') => `${currency} ${amount.toFixed(2)}`;
  const getApprovalPillClass = (status: ApprovalStatus) => {
    const map: Record<ApprovalStatus, string> = { PENDING: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red' };
    return map[status];
  };
  const getCompliancePillClass = (status: ComplianceStatus) => {
    const map: Record<ComplianceStatus, string> = { PENDING: 'pill-gray', COMPLIANT: 'pill-green', EXCEPTION: 'pill-yellow', NON_COMPLIANT: 'pill-red' };
    return map[status];
  };
  const getValidationPillClass = (status: ValidationStatus) => {
    const map: Record<ValidationStatus, string> = { PENDING: 'pill-gray', VALID: 'pill-green', INVALID: 'pill-red', REQUIRES_REVIEW: 'pill-yellow' };
    return map[status];
  };
  if (loading) return <div className="loading">Loading approval...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  if (!approval) return null;
  const canDecide = approval.status === 'PENDING';
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/approvals')} style={{ cursor: 'pointer' }}>← Back to Approvals</a>
      <div className="page-header">
        <h1 className="page-title">Approval: {approval.claim_number}</h1>
        {canDecide && (
          <div className="btn-group">
            <button className="btn btn-success" onClick={() => { setDecisionForm({ comments: '' }); setShowDecisionModal('approve'); }}>Approve</button>
            <button className="btn btn-danger" onClick={() => { setDecisionForm({ comments: '' }); setShowDecisionModal('reject'); }}>Reject</button>
          </div>
        )}
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Claim Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getApprovalPillClass(approval.status)}`}>{approval.status}</span>{approval.is_overdue && <span className="badge-overdue" style={{ marginLeft: '0.5rem' }}>OVERDUE</span>}</div></div>
            <div className="detail-item"><div className="detail-label">Total Amount</div><div className="detail-value amount">{formatCurrency(approval.total_amount, approval.currency)}</div></div>
            <div className="detail-item"><div className="detail-label">Claimant</div><div className="detail-value">{approval.claimant_name}</div></div>
            <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{approval.claimant_department}</div></div>
            <div className="detail-item"><div className="detail-label">Expense Date</div><div className="detail-value">{new Date(approval.expense_date).toLocaleDateString()}</div></div>
            <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{new Date(approval.due_date).toLocaleDateString()}</div></div>
            <div className="detail-item"><div className="detail-label">Approval Level</div><div className="detail-value">{approval.approval_level}</div></div>
            <div className="detail-item"><div className="detail-label">Compliance</div><div className="detail-value"><span className={`pill ${getCompliancePillClass(approval.compliance_status)}`}>{approval.compliance_status}</span></div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{approval.claim_description}</div></div>
            {approval.business_purpose && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Business Purpose</div><div className="detail-value">{approval.business_purpose}</div></div>}
            {approval.compliance_notes && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Compliance Notes</div><div className="detail-value">{approval.compliance_notes}</div></div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Line Items ({approval.line_items.length})</div>
        <div className="card-body" style={{ padding: 0 }}>
          {approval.line_items.length === 0 ? <div className="empty-state"><p>No line items</p></div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Category</th><th>Description</th><th>Amount</th><th>Date</th><th>Merchant</th><th>Validation</th></tr></thead>
                <tbody>
                  {approval.line_items.map(line => (
                    <tr key={line.id}>
                      <td>{line.category_name}</td>
                      <td>{line.description}</td>
                      <td className="amount">{formatCurrency(line.amount)}</td>
                      <td>{new Date(line.expense_date).toLocaleDateString()}</td>
                      <td>{line.merchant_name || '-'}</td>
                      <td><span className={`pill ${getValidationPillClass(line.validation_status)}`}>{line.validation_status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {approval.previous_approvals.length > 0 && (
        <div className="card">
          <div className="card-header">Previous Approvals</div>
          <div className="card-body">
            {approval.previous_approvals.map((h, i) => (
              <div key={i} className="history-item">
                <div className="history-header">
                  <span className="history-approver">Level {h.approval_level}: {h.approver_name}</span>
                  <span className="history-date">{h.decision_date ? new Date(h.decision_date).toLocaleString() : 'Pending'}</span>
                </div>
                <span className={`pill ${getApprovalPillClass(h.status)}`}>{h.status}</span>
                {h.comments && <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{h.comments}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
      {showDecisionModal && (
        <div className="modal-overlay" onClick={() => setShowDecisionModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{showDecisionModal === 'approve' ? 'Approve Claim' : 'Reject Claim'}</h3><button className="modal-close" onClick={() => setShowDecisionModal(null)}>&times;</button></div>
            <form onSubmit={handleDecision}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Comments</label><textarea className="form-textarea" value={decisionForm.comments} onChange={e => setDecisionForm({ comments: e.target.value })} required placeholder={showDecisionModal === 'approve' ? 'Approval comments...' : 'Reason for rejection...'} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowDecisionModal(null)}>Cancel</button><button type="submit" className={`btn ${showDecisionModal === 'approve' ? 'btn-success' : 'btn-danger'}`} disabled={submitting}>{submitting ? 'Processing...' : showDecisionModal === 'approve' ? 'Approve' : 'Reject'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}