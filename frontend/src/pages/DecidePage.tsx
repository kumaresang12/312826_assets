import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_approval, decide_approval } from '../api-client';
import type { ApprovalResponse, ApprovalDecision, ApprovalDecisionType } from '../types';
function getApprovalStatusClass(status: string): string {
  switch (status) {
    case 'PENDING': return 'pill-yellow';
    case 'APPROVED': return 'pill-green';
    case 'REJECTED': return 'pill-red';
    case 'ESCALATED': return 'pill-orange';
    default: return 'pill-gray';
  }
}
function getRiskClass(tier: string): string {
  switch (tier) {
    case 'LOW': return 'pill-green';
    case 'MEDIUM': return 'pill-yellow';
    case 'HIGH': return 'pill-orange';
    case 'CRITICAL': return 'pill-red';
    default: return 'pill-gray';
  }
}
export default function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [approval, setApproval] = useState<ApprovalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showDecision, setShowDecision] = useState(false);
  const [decisionType, setDecisionType] = useState<ApprovalDecisionType>('APPROVED');
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loadApproval = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_approval(id);
      setApproval(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadApproval();
  }, [id]);
  const handleDecision = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const data: ApprovalDecision = { decision: decisionType, comments };
      await decide_approval(id, data);
      setShowDecision(false);
      setToast(`Decision recorded: ${decisionType}`);
      loadApproval();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openDecisionModal = (type: ApprovalDecisionType) => {
    setDecisionType(type);
    setComments('');
    setShowDecision(true);
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading approval details...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!approval) return <div className="card">Approval not found</div>;
  return (
    <div>
      <button className="back-link" onClick={() => navigate('/approvals')}>← Back to Approvals</button>
      <div className="page-header">
        <h1 className="page-title">Approval: {approval.vendor_name}</h1>
        {approval.status === 'PENDING' && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-success" onClick={() => openDecisionModal('APPROVED')}>Approve</button>
            <button className="btn btn-danger" onClick={() => openDecisionModal('REJECTED')}>Reject</button>
            <button className="btn btn-warning" onClick={() => openDecisionModal('ESCALATED')}>Escalate</button>
          </div>
        )}
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Vendor Name</div>
            <div className="detail-value">{approval.vendor_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${getApprovalStatusClass(approval.status)}`}>{approval.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Risk Tier</div>
            <div className="detail-value"><span className={`pill ${getRiskClass(approval.risk_tier)}`}>{approval.risk_tier}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Risk Score</div>
            <div className="detail-value">{approval.risk_score}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{approval.assigned_to || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{new Date(approval.due_date).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(approval.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Decided At</div>
            <div className="detail-value">{approval.decided_at ? new Date(approval.decided_at).toLocaleString() : '-'}</div>
          </div>
        </div>
        {approval.decision_comments && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Decision Comments</div>
            <div className="detail-value" style={{ marginTop: '0.5rem', padding: '1rem', background: 'var(--bg)', borderRadius: '0.5rem' }}>
              {approval.decision_comments}
            </div>
          </div>
        )}
      </div>
      {showDecision && (
        <div className="modal-overlay" onClick={() => setShowDecision(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {decisionType === 'APPROVED' && 'Approve Vendor'}
                {decisionType === 'REJECTED' && 'Reject Vendor'}
                {decisionType === 'ESCALATED' && 'Escalate Approval'}
              </h2>
              <button className="btn-icon" onClick={() => setShowDecision(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Comments <span className="required">*</span></label>
              <textarea
                className="form-textarea"
                placeholder="Enter your comments..."
                value={comments}
                onChange={e => setComments(e.target.value)}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowDecision(false)}>Cancel</button>
              <button
                className={`btn ${decisionType === 'APPROVED' ? 'btn-success' : decisionType === 'REJECTED' ? 'btn-danger' : 'btn-warning'}`}
                onClick={handleDecision}
                disabled={submitting || !comments.trim()}
              >
                {submitting ? 'Submitting...' : `Confirm ${decisionType}`}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}