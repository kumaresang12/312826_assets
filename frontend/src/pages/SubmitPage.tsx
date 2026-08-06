import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, get_claim_audit_trail, approve_claim, reject_claim, process_claim, reimburse_claim } from '../api-client';
import type { ClaimResponse, AuditEntryResponse } from '../types';
import { PAYMENT_METHOD_OPTIONS } from '../types';
const statusColors: Record<string, string> = {
  draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
  approved: 'pill-green', processing: 'pill-purple', reimbursed: 'pill-teal', rejected: 'pill-red'
};
const categoryColors: Record<string, string> = {
  meals: 'pill-orange', travel: 'pill-blue', mileage: 'pill-purple',
  lodging: 'pill-teal', supplies: 'pill-gray', other: 'pill-gray'
};
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [auditTrail, setAuditTrail] = useState<AuditEntryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showReimburseModal, setShowReimburseModal] = useState(false);
  const [approvalComments, setApprovalComments] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>('direct_deposit');
  const [paymentReference, setPaymentReference] = useState('');
  useEffect(() => {
    if (id) loadClaim();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function loadClaim() {
    setLoading(true);
    try {
      const [claimRes, auditRes] = await Promise.all([
        get_claim(id!),
        get_claim_audit_trail(id!)
      ]);
      setClaim(claimRes);
      setAuditTrail(auditRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  async function handleApprove() {
    setActionLoading('approve');
    try {
      const updated = await approve_claim(id!, approvalComments || undefined);
      setClaim(updated);
      setShowApproveModal(false);
      setApprovalComments('');
      setToast('Claim approved');
      loadClaim();
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(null); }
  }
  async function handleReject() {
    if (!rejectionReason.trim()) { setToast('Rejection reason required'); return; }
    setActionLoading('reject');
    try {
      const updated = await reject_claim(id!, rejectionReason);
      setClaim(updated);
      setShowRejectModal(false);
      setRejectionReason('');
      setToast('Claim rejected');
      loadClaim();
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(null); }
  }
  async function handleProcess() {
    if (!window.confirm('Mark this claim as processing?')) return;
    setActionLoading('process');
    try {
      const updated = await process_claim(id!);
      setClaim(updated);
      setToast('Claim marked as processing');
      loadClaim();
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(null); }
  }
  async function handleReimburse() {
    if (!paymentReference.trim()) { setToast('Payment reference required'); return; }
    setActionLoading('reimburse');
    try {
      const updated = await reimburse_claim(id!, paymentMethod, paymentReference);
      setClaim(updated);
      setShowReimburseModal(false);
      setPaymentReference('');
      setToast('Claim reimbursed');
      loadClaim();
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(null); }
  }
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!claim) return <div className="card">Claim not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">Claim {claim.claim_number}</h1>
        </div>
        <div className="actions">
          {claim.status === 'under_review' && (
            <>
              <button className="btn btn-success" onClick={() => setShowApproveModal(true)} disabled={!!actionLoading}>Approve</button>
              <button className="btn btn-danger" onClick={() => setShowRejectModal(true)} disabled={!!actionLoading}>Reject</button>
            </>
          )}
          {claim.status === 'approved' && (
            <button className="btn btn-primary" onClick={handleProcess} disabled={!!actionLoading}>
              {actionLoading === 'process' ? 'Processing...' : 'Mark Processing'}
            </button>
          )}
          {claim.status === 'processing' && (
            <button className="btn btn-success" onClick={() => setShowReimburseModal(true)} disabled={!!actionLoading}>Complete Reimbursement</button>
          )}
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Claim Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><label>Status</label><p><span className={`pill ${statusColors[claim.status]}`}>{claim.status.replace('_', ' ')}</span></p></div>
          <div className="detail-item"><label>Employee</label><p>{claim.employee_name}</p></div>
          <div className="detail-item"><label>Category</label><p><span className={`pill ${categoryColors[claim.category]}`}>{claim.category}</span></p></div>
          <div className="detail-item"><label>Amount</label><p>${claim.amount.toFixed(2)}</p></div>
          <div className="detail-item"><label>Expense Date</label><p>{claim.expense_date}</p></div>
          <div className="detail-item"><label>Project</label><p>{claim.project_code ? `${claim.project_code} - ${claim.project_name}` : '-'}</p></div>
          <div className="detail-item"><label>Description</label><p>{claim.description || '-'}</p></div>
          {claim.mileage_miles && <div className="detail-item"><label>Mileage</label><p>{claim.mileage_miles} miles</p></div>}
          {claim.receipt_url && <div className="detail-item"><label>Receipt</label><p><a href={claim.receipt_url} target="_blank" rel="noopener noreferrer">View Receipt</a></p></div>}
          {claim.justification && <div className="detail-item"><label>Justification</label><p>{claim.justification}</p></div>}
        </div>
        {claim.policy_violations.length > 0 && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#fef2f2', borderRadius: 'var(--radius)' }}>
            <strong style={{ color: 'var(--danger)' }}>Policy Violations:</strong>
            <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
              {claim.policy_violations.map((v, i) => <li key={i}>{v}</li>)}
            </ul>
          </div>
        )}
        {claim.approver_name && (
          <div className="detail-grid" style={{ marginTop: '1.5rem' }}>
            <div className="detail-item"><label>Approver</label><p>{claim.approver_name}</p></div>
            {claim.approval_comments && <div className="detail-item"><label>Approval Comments</label><p>{claim.approval_comments}</p></div>}
          </div>
        )}
        {claim.rejection_reason && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#fef2f2', borderRadius: 'var(--radius)' }}>
            <strong>Rejection Reason:</strong> {claim.rejection_reason}
          </div>
        )}
        {claim.payment_method && (
          <div className="detail-grid" style={{ marginTop: '1.5rem' }}>
            <div className="detail-item"><label>Payment Method</label><p>{claim.payment_method}</p></div>
            <div className="detail-item"><label>Payment Reference</label><p>{claim.payment_reference}</p></div>
            {claim.reimbursed_at && <div className="detail-item"><label>Reimbursed At</label><p>{new Date(claim.reimbursed_at).toLocaleString()}</p></div>}
          </div>
        )}
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Audit Trail</h3>
        {auditTrail.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No audit entries yet.</p>
        ) : (
          <div className="timeline">
            {auditTrail.map(entry => (
              <div key={entry.id} className="timeline-item">
                <div className="timeline-action">{entry.action}</div>
                <div className="timeline-meta">
                  {entry.performed_by_name} • {new Date(entry.created_at).toLocaleString()}
                  {entry.old_status && entry.new_status && <> • {entry.old_status} → {entry.new_status}</>}
                </div>
                {entry.details && <div className="timeline-details">{entry.details}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Claim</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Comments (optional)</label>
                <textarea value={approvalComments} onChange={e => setApprovalComments(e.target.value)} placeholder="Add any comments..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={actionLoading === 'approve'}>
                {actionLoading === 'approve' ? 'Approving...' : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Claim</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Rejection Reason *</label>
                <textarea required value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} placeholder="Explain why this claim is being rejected..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={actionLoading === 'reject'}>
                {actionLoading === 'reject' ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showReimburseModal && (
        <div className="modal-overlay" onClick={() => setShowReimburseModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Complete Reimbursement</h2>
              <button className="modal-close" onClick={() => setShowReimburseModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Payment Method *</label>
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                  {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Payment Reference *</label>
                <input type="text" required value={paymentReference} onChange={e => setPaymentReference(e.target.value)} placeholder="Transaction ID, check number, etc." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReimburseModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleReimburse} disabled={actionLoading === 'reimburse'}>
                {actionLoading === 'reimburse' ? 'Processing...' : 'Complete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}