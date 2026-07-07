import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_leave_request, update_leave_request } from '../api-client';
import type { LeaveRequest, UpdateLeaveRequest } from '../types';

export default function LeaveRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<LeaveRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<UpdateLeaveRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadRequest();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadRequest = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const requestData = await get_leave_request(id);
      setRequest(requestData);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !editForm) return;
    try {
      const updatedRequest = await update_leave_request(id, editForm);
      setRequest(updatedRequest);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Leave request updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = () => {
    if (!request) return;
    setEditForm({
      start_date: request.start_date,
      end_date: request.end_date,
      reason: request.reason,
      attachment_url: request.attachment_url,
    });
    setShowEditModal(true);
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Leave request not found</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Request Details</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Request #{request.request_number}</h2>
          <span className={`status-pill status-${request.status.toLowerCase().replace(/_/g, '-')}`}>
            {request.status.replace(/_/g, ' ')}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div>
            <div className="form-group">
              <label className="form-label">Employee</label>
              <div>{request.employee_name || 'N/A'}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <div>{request.employee_department || 'N/A'}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Leave Type</label>
              <span className={`status-pill leave-type-${request.leave_type.toLowerCase()}`}>
                {request.leave_type}
              </span>
            </div>
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <div>{request.start_date}</div>
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <div>{request.end_date}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Days Requested</label>
              <div>{request.days_requested}</div>
            </div>
          </div>

          <div>
            <div className="form-group">
              <label className="form-label">Created At</label>
              <div>{new Date(request.created_at).toLocaleString()}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Updated At</label>
              <div>{new Date(request.updated_at).toLocaleString()}</div>
            </div>
            {request.manager_approved_at && (
              <div className="form-group">
                <label className="form-label">Manager Approved At</label>
                <div>{new Date(request.manager_approved_at).toLocaleString()}</div>
              </div>
            )}
            {request.hr_approved_at && (
              <div className="form-group">
                <label className="form-label">HR Approved At</label>
                <div>{new Date(request.hr_approved_at).toLocaleString()}</div>
              </div>
            )}
            {request.attachment_url && (
              <div className="form-group">
                <label className="form-label">Attachment</label>
                <a href={request.attachment_url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary">
                  View Attachment
                </a>
              </div>
            )}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Reason</label>
          <div style={{ padding: '12px', background: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
            {request.reason}
          </div>
        </div>

        {request.manager_approval_notes && (
          <div className="form-group">
            <label className="form-label">Manager Approval Notes</label>
            <div style={{ padding: '12px', background: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
              {request.manager_approval_notes}
            </div>
          </div>
        )}

        {request.hr_approval_notes && (
          <div className="form-group">
            <label className="form-label">HR Approval Notes</label>
            <div style={{ padding: '12px', background: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
              {request.hr_approval_notes}
            </div>
          </div>
        )}

        {request.rejection_reason && (
          <div className="form-group">
            <label className="form-label">Rejection Reason</label>
            <div style={{ padding: '12px', background: '#fee2e2', borderRadius: 'var(--border-radius)', color: 'var(--danger)' }}>
              {request.rejection_reason}
            </div>
          </div>
        )}
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Leave Request</h3>
            </div>
            <form onSubmit={handleEditRequest}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.start_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.end_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.reason || ''}
                    onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                    minLength={10}
                    maxLength={500}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Attachment URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={editForm.attachment_url || ''}
                    onChange={(e) => setEditForm({ ...editForm, attachment_url: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}