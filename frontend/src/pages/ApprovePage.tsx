import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_approval, approve_request, reject_request } from '../api-client';
import type { ApprovalResponse, ApprovalDecision } from '../types';
function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatDateTime(d: string): string {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
  return map[status] || 'pill-gray';
}
export default function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ApprovalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDecisionModal, setShowDecisionModal] = useState<'approve' | 'reject' | null>(null);
  const [decisionForm, setDecisionForm] = useState<ApprovalDecision>({ comments: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_approval(id);
        setItem(data);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !showDecisionModal) return;
    setProcessing(true);
    try {
      let updated: ApprovalResponse;
      if (showDecisionModal === 'approve') {
        updated = await approve_request(id, decisionForm);
        setToast('Request approved');
      } else {
        updated = await reject_request(id, decisionForm);
        setToast('Request rejected');
      }
      setItem(updated);
      setShowDecisionModal(null);
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state">Approval not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approval: {item.request_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {item.status === 'pending' && (
            <>
              <button className="btn btn-success" onClick={() => { setShowDecisionModal('approve'); setDecisionForm({ comments: '' }); }}>Approve</button>
              <button className="btn btn-danger" onClick={() => { setShowDecisionModal('reject'); setDecisionForm({ comments: '' }); }}>Reject</button>
            </>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{item.request_title}</span>
          <span className={`pill ${getStatusPill(item.status)}`}>{item.status}</span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Request Number</div>
              <div className="detail-value">{item.request_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Estimated Amount</div>
              <div className="detail-value">{formatCurrency(item.estimated_amount)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Approver</div>
              <div className="detail-value">{item.approver_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Approver Email</div>
              <div className="detail-value">{item.approver_email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Approval Level</div>
              <div className="detail-value">{item.approval_level}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Due Date</div>
              <div className="detail-value">
                {formatDate(item.due_date)}
                {item.is_overdue && <span className="overdue-badge">OVERDUE</span>}
              </div>
            </div>
            {item.comments && (
              <div className="detail-item detail-full">
                <div className="detail-label">Comments</div>
                <div className="detail-value">{item.comments}</div>
              </div>
            )}
            {item.decided_at && (
              <div className="detail-item">
                <div className="detail-label">Decided At</div>
                <div className="detail-value">{formatDateTime(item.decided_at)}</div>
              </div>
            )}
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDateTime(item.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{formatDateTime(item.updated_at)}</div>
            </div>
          </div>
        </div>
      </div>
      {showDecisionModal && (
        <div className="modal-overlay" onClick={() => setShowDecisionModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{showDecisionModal === 'approve' ? 'Approve' : 'Reject'} Request</h2>
              <button className="modal-close" onClick={() => setShowDecisionModal(null)}>&times;</button>
            </div>
            <form onSubmit={handleDecision}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Comments <span className="required">*</span></label>
                  <textarea className="form-textarea" required value={decisionForm.comments} onChange={e => setDecisionForm({ comments: e.target.value })} placeholder="Enter your comments..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDecisionModal(null)}>Cancel</button>
                <button type="submit" className={`btn ${showDecisionModal === 'approve' ? 'btn-success' : 'btn-danger'}`} disabled={processing}>
                  {processing ? 'Processing...' : showDecisionModal === 'approve' ? 'Approve' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}