import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_leave_request, update_leave_request, delete_leave_request, approve_leave_request, reject_leave_request } from '../api-client'
import type { LeaveRequestResponse, LeaveRequestUpdate } from '../types'
import { LEAVE_TYPE_OPTIONS } from '../types'

export default function LeaveRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<LeaveRequestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [actionComments, setActionComments] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<LeaveRequestUpdate | null>(null);

  useEffect(() => {
    if (id) {
      loadRequest();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadRequest = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const response = await get_leave_request(id);
      setRequest(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (!request) return;
    setEditForm({
      start_date: request.start_date,
      end_date: request.end_date,
      leave_type: request.leave_type,
      reason: request.reason
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request || !editForm) return;
    
    try {
      setProcessing('edit');
      const updated = await update_leave_request(request.id, editForm);
      setRequest(updated);
      setToast('Leave request updated successfully');
      setShowEditModal(false);
      setEditForm(null);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async () => {
    if (!request || !window.confirm(`Delete leave request ${request.request_number}?`)) return;
    
    try {
      setProcessing('delete');
      await delete_leave_request(request.id);
      setToast('Leave request deleted successfully');
      navigate('/leave-requests');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleAction = (action: 'approve' | 'reject') => {
    setActionType(action);
    setActionComments('');
    setShowActionModal(true);
  };

  const submitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request) return;

    try {
      setProcessing('action');
      let updated: LeaveRequestResponse;
      if (actionType === 'approve') {
        updated = await approve_leave_request(request.id, actionComments);
        setToast('Leave request approved successfully');
      } else {
        updated = await reject_leave_request(request.id, actionComments);
        setToast('Leave request rejected successfully');
      }
      setRequest(updated);
      setShowActionModal(false);
      setActionComments('');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const className = `status-badge status-${status.toLowerCase()}`;
    return <span className={className}>{status}</span>;
  };

  const getLeaveTypeBadge = (type: string) => {
    const className = `leave-type-badge leave-type-${type.toLowerCase()}`;
    return <span className={className}>{type}</span>;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div className="loading-skeleton" style={{ height: '2.5rem', width: '300px', marginBottom: '0.5rem' }} />
          <div className="loading-skeleton" style={{ height: '1.5rem', width: '200px' }} />
        </div>
        <div className="card">
          <div className="loading-skeleton" style={{ height: '1.5rem', marginBottom: '1rem' }} />
          <div className="loading-skeleton" style={{ height: '1rem', marginBottom: '0.5rem' }} />
          <div className="loading-skeleton" style={{ height: '1rem', marginBottom: '0.5rem' }} />
          <div className="loading-skeleton" style={{ height: '1rem' }} />
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Leave Request Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate('/leave-requests')}>
            Back to List
          </button>
        </div>
        <div className="card">
          <p style={{ color: 'var(--danger)' }}>
            {error || 'Leave request not found'}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/leave-requests')} style={{ marginTop: '1rem' }}>
            Back to Leave Requests
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Leave Request Details</h1>
          <p className="page-subtitle">Request #{request.request_number}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          {request.status === 'DRAFT' && (
            <>
              <button className="btn btn-primary" onClick={handleEdit}>
                Edit Request
              </button>
              <button 
                className="btn btn-danger" 
                onClick={handleDelete}
                disabled={processing === 'delete'}
              >
                {processing === 'delete' ? 'Deleting...' : 'Delete Request'}
              </button>
            </>
          )}
          {request.status === 'SUBMITTED' && (
            <>
              <button 
                className="btn btn-success" 
                onClick={() => handleAction('approve')}
                disabled={processing === 'action'}
              >
                Approve
              </button>
              <button 
                className="btn btn-danger" 
                onClick={() => handleAction('reject')}
                disabled={processing === 'action'}
              >
                Reject
              </button>
            </>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem' }}>Request Information</h2>
          
          <div className="detail-item">
            <div className="detail-label">Request Number</div>
            <div className="detail-value">{request.request_number}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Employee</div>
            <div className="detail-value">{request.employee_name || request.employee_id}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Leave Type</div>
            <div className="detail-value">{getLeaveTypeBadge(request.leave_type)}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusBadge(request.status)}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Start Date</div>
            <div className="detail-value">{request.start_date}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">End Date</div>
            <div className="detail-value">{request.end_date}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Business Days</div>
            <div className="detail-value">{request.business_days}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Reason</div>
            <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{request.reason}</div>
          </div>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: '1.5rem' }}>Management Information</h2>
          
          {request.manager_name && (
            <div className="detail-item">
              <div className="detail-label">Manager</div>
              <div className="detail-value">{request.manager_name}</div>
            </div>
          )}

          {request.manager_comments && (
            <div className="detail-item">
              <div className="detail-label">Manager Comments</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{request.manager_comments}</div>
            </div>
          )}

          {request.approved_at && (
            <div className="detail-item">
              <div className="detail-label">Approved At</div>
              <div className="detail-value">{new Date(request.approved_at).toLocaleString()}</div>
            </div>
          )}

          {request.rejected_at && (
            <div className="detail-item">
              <div className="detail-label">Rejected At</div>
              <div className="detail-value">{new Date(request.rejected_at).toLocaleString()}</div>
            </div>
          )}

          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(request.created_at).toLocaleString()}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(request.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Leave Request</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.start_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, start_date: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.end_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, end_date: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Leave Type</label>
                  <select
                    className="form-select"
                    value={editForm.leave_type || 'ANNUAL'}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, leave_type: e.target.value as any } : null)}
                  >
                    {LEAVE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.reason || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, reason: e.target.value } : null)}
                    maxLength={1000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={processing === 'edit'}>
                  {processing === 'edit' ? 'Updating...' : 'Update Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showActionModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {actionType === 'approve' ? 'Approve' : 'Reject'} Leave Request
              </h2>
              <button className="modal-close" onClick={() => setShowActionModal(false)}>×</button>
            </div>
            <form onSubmit={submitAction}>
              <div className="modal-body">
                <p>Request: {request.request_number}</p>
                <p>Employee: {request.employee_name}</p>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">
                    Comments {actionType === 'reject' ? '*' : ''}
                  </label>
                  <textarea
                    className="form-textarea"
                    value={actionComments}
                    onChange={(e) => setActionComments(e.target.value)}
                    required={actionType === 'reject'}
                    maxLength={500}
                    placeholder={`Add ${actionType} comments...`}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowActionModal(false)}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={`btn ${actionType === 'approve' ? 'btn-success' : 'btn-danger'}`}
                  disabled={processing === 'action'}
                >
                  {processing === 'action' ? 'Processing...' : actionType === 'approve' ? 'Approve' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}