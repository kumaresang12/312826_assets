import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_request, cancel_request } from '../api-client';
import type { RequestDetailResponse, CancelRequestRequest, Status, Category, Urgency } from '../types';

const statusPill = (s: Status) => {
  const m: Record<Status, string> = { SUBMITTED: 'pill-gray', PENDING_L1: 'pill-blue', PENDING_L2: 'pill-indigo', APPROVED: 'pill-green', REJECTED: 'pill-red', CANCELLED: 'pill-slate' };
  return <span className={`pill ${m[s]}`}>{s}</span>;
};
const urgencyPill = (u: Urgency) => {
  const m: Record<Urgency, string> = { LOW: 'pill-gray', MEDIUM: 'pill-yellow', HIGH: 'pill-orange', CRITICAL: 'pill-red' };
  return <span className={`pill ${m[u]}`}>{u}</span>;
};
const categoryPill = (c: Category) => {
  const m: Record<Category, string> = { PRODUCTIVITY: 'pill-blue', DEVELOPMENT: 'pill-purple', SECURITY: 'pill-red', DESIGN: 'pill-pink', COMMUNICATION: 'pill-teal', OTHER: 'pill-gray' };
  return <span className={`pill ${m[c]}`}>{c}</span>;
};

export default function CancelPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<RequestDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CancelRequestRequest>({ cancellation_reason: '' });
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const res = await get_request(id);
        setRequest(res);
      } catch (err) {
        setToast((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setCancelling(true);
    try {
      await cancel_request(id, form);
      setToast('Request cancelled');
      setModalOpen(false);
      const res = await get_request(id);
      setRequest(res);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  const canCancel = request && ['SUBMITTED', 'PENDING_L1', 'PENDING_L2'].includes(request.status);

  if (loading) return <div className="loading">Loading...</div>;
  if (!request) return <div className="empty-state">Request not found</div>;

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Request {request.request_number}</h2>
          <div className="actions">
            {canCancel && <button className="btn btn-danger" onClick={() => setModalOpen(true)}>Cancel Request</button>}
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Software</div>
              <div className="detail-value">{request.software_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value">{categoryPill(request.category)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Estimated Cost</div>
              <div className="detail-value">${request.estimated_cost.toFixed(2)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Urgency</div>
              <div className="detail-value">{urgencyPill(request.urgency)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{statusPill(request.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Requester</div>
              <div className="detail-value">{request.requester_name} ({request.requester_email})</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(request.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Required Approvals</div>
              <div className="detail-value">{request.required_approval_levels.join(', ') || 'None'}</div>
            </div>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Business Justification</div>
            <div className="detail-value" style={{ marginTop: '0.25rem' }}>{request.business_justification}</div>
          </div>
          {request.cancellation_reason && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Cancellation Reason</div>
              <div className="detail-value" style={{ marginTop: '0.25rem', color: 'var(--color-danger)' }}>{request.cancellation_reason}</div>
            </div>
          )}
          {request.jsm_ticket_key && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">JSM Ticket</div>
              <div className="detail-value" style={{ marginTop: '0.25rem' }}>{request.jsm_ticket_key}</div>
            </div>
          )}

          {request.approval_history.length > 0 && (
            <div className="approval-timeline">
              <h3 style={{ marginBottom: '1rem' }}>Approval History</h3>
              {request.approval_history.map(item => (
                <div key={item.id} className="timeline-item">
                  <div className={`timeline-icon ${item.decision === 'APPROVED' ? 'approved' : 'rejected'}`}>
                    {item.decision === 'APPROVED' ? '✓' : '✗'}
                  </div>
                  <div className="timeline-content">
                    <div className="timeline-header">
                      <span className="timeline-title">{item.approver_level} - {item.approver_name}</span>
                      <span className="timeline-date">{new Date(item.decision_date).toLocaleString()}</span>
                    </div>
                    <div className="timeline-comment">{item.comments || 'No comments'}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Cancel Request</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleCancel}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Cancellation Reason *</label>
                  <textarea className="form-textarea" value={form.cancellation_reason} onChange={e => setForm({ cancellation_reason: e.target.value })} required minLength={10} placeholder="Please provide a reason for cancellation (min 10 characters)..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Back</button>
                <button type="submit" className="btn btn-danger" disabled={cancelling}>{cancelling ? 'Cancelling...' : 'Cancel Request'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}