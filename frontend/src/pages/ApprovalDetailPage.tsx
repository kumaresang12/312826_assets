import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_approval, approve_request, reject_request } from '../api-client';
import type { ApprovalResponse } from '../types';

function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [approval, setApproval] = useState<ApprovalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [comments, setComments] = useState('');
  const [processing, setProcessing] = useState(false);

  const loadApproval = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const data = await get_approval(id);
      setApproval(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApproval();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleApprove = () => {
    setComments('');
    setShowApprovalModal(true);
  };

  const handleReject = () => {
    setComments('');
    setShowRejectionModal(true);
  };

  const submitApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approval) return;

    setProcessing(true);
    try {
      const updated = await approve_request(approval.id, { comments });
      setApproval(updated);
      setShowApprovalModal(false);
      setComments('');
      setToast('Request approved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const submitRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approval || !comments.trim()) return;

    setProcessing(true);
    try {
      const updated = await reject_request(approval.id, { comments });
      setApproval(updated);
      setShowRejectionModal(false);
      setComments('');
      setToast('Request rejected successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US');

  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleString('en-US');

  if (loading) {
    return <div className="loading">Loading approval details...</div>;
  }

  if (error) {
    return (
      <div>
        <div className="error">Error loading approval: {error}</div>
        <button onClick={() => navigate('/approvals')} className="btn btn-secondary">
          ← Back to Approvals
        </button>
      </div>
    );
  }

  if (!approval) {
    return <div className="error">Approval not found</div>;
  }

  return (
    <div>
      <div className="section-header">
        <h3 className="section-title">Approval Details</h3>
        <div className="filters">
          {approval.status === 'pending' && (
            <>
              <button onClick={handleApprove} className="btn btn-success">
                Approve
              </button>
              <button onClick={handleReject} className="btn btn-danger">
                Reject
              </button>
            </>
          )}
          <button onClick={() => navigate('/approvals')} className="btn btn-secondary">
            ← Back
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h4 className="detail-section-title">Approval Information</h4>
          
          <div className="detail-field">
            <div className="detail-label">Approver</div>
            <div className="detail-value">{approval.approver_name}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Approver Email</div>
            <div className="detail-value">{approval.approver_email}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`status-pill status-${approval.status}`}>
                {approval.status}
              </span>
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Priority</div>
            <div className="detail-value">
              <span className={`status-pill priority-${approval.priority}`}>
                {approval.priority}
              </span>
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{formatDateTime(approval.due_date)}</div>
          </div>

          {approval.approved_at && (
            <div className="detail-field">
              <div className="detail-label">Approved At</div>
              <div className="detail-value">{formatDateTime(approval.approved_at)}</div>
            </div>
          )}

          {approval.comments && (
            <div className="detail-field">
              <div className="detail-label">Comments</div>
              <div className="detail-value">{approval.comments}</div>
            </div>
          )}
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Travel Request Details</h4>
          
          <div className="detail-field">
            <div className="detail-label">Request Number</div>
            <div className="detail-value">{approval.travel_request.request_number}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Traveler</div>
            <div className="detail-value">{approval.travel_request.traveler_name}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Email</div>
            <div className="detail-value">{approval.travel_request.traveler_email}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Department</div>
            <div className="detail-value">{approval.travel_request.department}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Cost Center</div>
            <div className="detail-value">{approval.travel_request.cost_center}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Request Status</div>
            <div className="detail-value">
              <span className={`status-pill status-${approval.travel_request.status}`}>
                {approval.travel_request.status}
              </span>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Travel Information</h4>
          
          <div className="detail-field">
            <div className="detail-label">Origin</div>
            <div className="detail-value">{approval.travel_request.origin}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Destination</div>
            <div className="detail-value">{approval.travel_request.destination}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Departure Date</div>
            <div className="detail-value">{formatDate(approval.travel_request.departure_date)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Return Date</div>
            <div className="detail-value">{formatDate(approval.travel_request.return_date)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Flight Class</div>
            <div className="detail-value">{approval.travel_request.flight_class}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Hotel Rating</div>
            <div className="detail-value">{approval.travel_request.hotel_rating} Star</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Estimated Cost</div>
            <div className="detail-value">{formatCurrency(approval.travel_request.estimated_cost)}</div>
          </div>
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Purpose</h4>
          
          <div className="detail-field">
            <div className="detail-value">{approval.travel_request.purpose}</div>
          </div>

          {approval.travel_request.notes && (
            <div className="detail-field">
              <div className="detail-label">Notes</div>
              <div className="detail-value">{approval.travel_request.notes}</div>
            </div>
          )}
        </div>
      </div>

      {showApprovalModal && (
        <div className="modal-overlay" onClick={() => setShowApprovalModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Request</h3>
            </div>
            
            <form onSubmit={submitApproval}>
              <p>Are you sure you want to approve the travel request for <strong>{approval.travel_request.traveler_name}</strong>?</p>
              
              <div className="form-group">
                <label className="form-label">Comments (optional)</label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="form-textarea"
                  rows={4}
                  placeholder="Add any comments about this approval..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowApprovalModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={processing} className="btn btn-success">
                  {processing ? 'Processing...' : 'Approve Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectionModal && (
        <div className="modal-overlay" onClick={() => setShowRejectionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Request</h3>
            </div>
            
            <form onSubmit={submitRejection}>
              <p>Are you sure you want to reject the travel request for <strong>{approval.travel_request.traveler_name}</strong>?</p>
              
              <div className="form-group">
                <label className="form-label">Rejection Comments *</label>
                <textarea
                  required
                  minLength={10}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="form-textarea"
                  rows={4}
                  placeholder="Please provide a reason for rejecting this request..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowRejectionModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={processing || !comments.trim()} className="btn btn-danger">
                  {processing ? 'Processing...' : 'Reject Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default ApprovalDetailPage;