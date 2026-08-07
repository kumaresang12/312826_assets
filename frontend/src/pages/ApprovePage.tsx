import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_approval, approve_request, reject_request, get_travel_request, list_destinations, get_expense_estimate } from '../api-client';
import type { ApprovalResponse, TravelRequestResponse, DestinationResponse, ExpenseEstimateResponse, ApprovalStatus, ComplianceStatus } from '../types';
export default function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [approval, setApproval] = useState<ApprovalResponse | null>(null);
  const [request, setRequest] = useState<TravelRequestResponse | null>(null);
  const [destinations, setDestinations] = useState<DestinationResponse[]>([]);
  const [expense, setExpense] = useState<ExpenseEstimateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<'approve' | 'reject' | null>(null);
  const [comments, setComments] = useState('');
  const [processing, setProcessing] = useState(false);
  const MOCK_APPROVER_ID = '00000000-0000-0000-0000-000000000001';
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const appr = await get_approval(id);
        setApproval(appr);
        const [req, dests] = await Promise.all([
          get_travel_request(appr.travel_request_id),
          list_destinations(appr.travel_request_id)
        ]);
        setRequest(req);
        setDestinations(dests);
        try {
          const exp = await get_expense_estimate(appr.travel_request_id);
          setExpense(exp);
        } catch { setExpense(null); }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleDecision = async (action: 'approve' | 'reject') => {
    if (!id) return;
    setProcessing(true);
    try {
      const fn = action === 'approve' ? approve_request : reject_request;
      const updated = await fn(id, { approver_id: MOCK_APPROVER_ID, comments: comments || null });
      setApproval(updated);
      setShowModal(null);
      setComments('');
      setToast(action === 'approve' ? 'Request approved' : 'Request rejected');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessing(false);
    }
  };
  const getStatusPill = (status: ApprovalStatus) => {
    const colors: Record<ApprovalStatus, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const getCompliancePill = (cs: ComplianceStatus | null) => {
    if (!cs) return '-';
    const colors: Record<ComplianceStatus, string> = {
      compliant: 'pill-green', non_compliant: 'pill-red', requires_exception: 'pill-orange'
    };
    return <span className={`pill ${colors[cs]}`}>{cs.replace(/_/g, ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!approval || !request) return null;
  const isPending = approval.status === 'pending';
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/approvals')}>← Back</button>
          <h1 className="page-title">Approval Review</h1>
          {getStatusPill(approval.status)}
        </div>
        {isPending && (
          <div className="action-buttons">
            <button className="btn btn-danger" onClick={() => setShowModal('reject')}>Reject</button>
            <button className="btn btn-success" onClick={() => setShowModal('approve')}>Approve</button>
          </div>
        )}
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title">Approval Information</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Request ID</div><div className="detail-value">{approval.request_id}</div></div>
          <div className="detail-item"><div className="detail-label">Approval Type</div><div className="detail-value"><span className="pill pill-gray">{approval.approval_type.replace(/_/g, ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{approval.due_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Decided At</div><div className="detail-value">{approval.decided_at || '-'}</div></div>
          {approval.approver_name && <div className="detail-item"><div className="detail-label">Approved By</div><div className="detail-value">{approval.approver_name}</div></div>}
          {approval.comments && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Comments</div><div className="detail-value">{approval.comments}</div></div>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title">Travel Request Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Requester</div><div className="detail-value">{request.employee_name}</div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{request.department}</div></div>
          <div className="detail-item"><div className="detail-label">Travel Grade</div><div className="detail-value">{request.travel_grade}</div></div>
          <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{request.purpose_category.replace(/_/g, ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Cost Center</div><div className="detail-value">{request.cost_center}</div></div>
          <div className="detail-item"><div className="detail-label">Compliance</div><div className="detail-value">{getCompliancePill(request.compliance_status)}</div></div>
          <div className="detail-item"><div className="detail-label">Departure</div><div className="detail-value">{request.departure_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Return</div><div className="detail-value">{request.return_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Business Days</div><div className="detail-value">{request.business_days ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Hotel Tier</div><div className="detail-value">{request.hotel_tier || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Room Type</div><div className="detail-value">{request.room_type || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Est. Cost</div><div className="detail-value">{request.estimated_total_cost ? `$${request.estimated_total_cost.toLocaleString()}` : '-'}</div></div>
        </div>
        <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Purpose Description</div><div className="detail-value">{request.purpose_description}</div></div>
        <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Business Justification</div><div className="detail-value">{request.business_justification}</div></div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title">Destinations ({destinations.length})</h3>
        {destinations.length === 0 ? (
          <p style={{ color: 'var(--color-text-secondary)' }}>No destinations</p>
        ) : (
          destinations.sort((a, b) => a.sequence_order - b.sequence_order).map(d => (
            <div key={d.id} className="destination-card">
              <div className="destination-order">{d.sequence_order}</div>
              <div className="destination-content">
                <div className="destination-city">{d.city}, {d.country} {d.is_international ? <span className="badge badge-blue">International</span> : <span className="badge badge-gray">Domestic</span>}</div>
                <div className="destination-dates">{d.arrival_date} → {d.departure_date} · {d.nights} night{d.nights !== 1 ? 's' : ''}</div>
              </div>
            </div>
          ))
        )}
      </div>
      {expense && (
        <div className="expense-card">
          <h3 className="section-title">Expense Estimate</h3>
          <div className="expense-total">Total: ${expense.total_estimate.toLocaleString()}</div>
          <div className={`budget-indicator budget-${expense.budget_status}`}>
            Budget utilization: {expense.budget_utilization_percent.toFixed(1)}% · ${expense.budget_remaining.toLocaleString()} remaining
          </div>
          <div className="expense-breakdown" style={{ marginTop: '1rem' }}>
            {[
              { label: 'Airfare', value: expense.airfare_estimate, pct: expense.airfare_percentage },
              { label: 'Accommodation', value: expense.accommodation_estimate, pct: expense.accommodation_percentage },
              { label: 'Ground Transport', value: expense.ground_transport_estimate, pct: expense.ground_transport_percentage },
              { label: 'Meals', value: expense.meals_per_diem_estimate, pct: expense.meals_percentage },
              { label: 'Incidentals', value: expense.incidentals_estimate, pct: expense.incidentals_percentage }
            ].map(item => (
              <div key={item.label} className="expense-row">
                <span style={{ width: '120px' }}>{item.label}</span>
                <div className="expense-bar-container"><div className="expense-bar" style={{ width: `${item.pct}%` }} /></div>
                <span style={{ width: '100px', textAlign: 'right' }}>${item.value.toLocaleString()}</span>
                <span style={{ width: '50px', textAlign: 'right', color: 'var(--color-text-secondary)' }}>{item.pct.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{showModal === 'approve' ? 'Approve Request' : 'Reject Request'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Comments</label>
                <textarea className="form-input" maxLength={2000} value={comments} onChange={e => setComments(e.target.value)} placeholder={showModal === 'reject' ? 'Please provide a reason for rejection' : 'Optional comments'} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(null)}>Cancel</button>
              <button className={`btn ${showModal === 'approve' ? 'btn-success' : 'btn-danger'}`} disabled={processing} onClick={() => handleDecision(showModal)}>
                {processing ? 'Processing...' : showModal === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}