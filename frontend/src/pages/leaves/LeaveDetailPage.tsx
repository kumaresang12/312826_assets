import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, X } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { getLeave, approveLeave, rejectLeave } from '../../api-client';
import { Leave } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

export function LeaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [leave, setLeave] = useState<Leave | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      loadLeave();
    }
  }, [id]);

  async function loadLeave() {
    setIsLoading(true);
    try {
      const data = await getLeave(id!);
      setLeave(data);
    } catch (error) {
      showNotification('Failed to load leave request', 'error');
      navigate('/leaves');
    } finally {
      setIsLoading(false);
    }
  }

  const handleAction = (type: 'approve' | 'reject') => {
    setActionType(type);
    setRemarks('');
    setActionModalOpen(true);
  };

  const handleSubmitAction = async () => {
    if (!leave) return;
    setIsSubmitting(true);

    try {
      if (actionType === 'approve') {
        await approveLeave(leave.id, { remarks });
        showNotification('Leave approved successfully', 'success');
      } else {
        await rejectLeave(leave.id, { remarks });
        showNotification('Leave rejected successfully', 'success');
      }
      setActionModalOpen(false);
      loadLeave();
    } catch (error) {
      showNotification(`Failed to ${actionType} leave`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (!leave) {
    return null;
  }

  const getStatusVariant = (status: string): 'success' | 'error' | 'warning' => {
    switch (status) {
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'warning';
    }
  };

  const canManage = (user?.role === 'admin' || user?.role === 'teacher') && leave.status === 'pending';
  const startDate = new Date(leave.start_date);
  const endDate = new Date(leave.end_date);
  const duration = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate('/leaves')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">Leave Request Details</h1>
            <p className="page-subtitle">{leave.student_name}</p>
          </div>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <button
              className="btn btn-success"
              onClick={() => handleAction('approve')}
            >
              <Check size={16} />
              Approve
            </button>
            <button
              className="btn btn-error"
              onClick={() => handleAction('reject')}
            >
              <X size={16} />
              Reject
            </button>
          </div>
        )}
      </div>

      <div className="profile-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Leave Information</h3>
            <Badge variant={getStatusVariant(leave.status)} style={{ textTransform: 'capitalize' }}>
              {leave.status}
            </Badge>
          </div>
          <div className="card-body">
            <div className="profile-info-grid">
              <div className="profile-info-item">
                <div className="profile-info-label">Student</div>
                <div className="profile-info-value">{leave.student_name}</div>
              </div>
              <div className="profile-info-item">
                <div className="profile-info-label">Leave Type</div>
                <div className="profile-info-value" style={{ textTransform: 'capitalize' }}>
                  {leave.type}
                </div>
              </div>
              <div className="profile-info-item">
                <div className="profile-info-label">Start Date</div>
                <div className="profile-info-value">{startDate.toLocaleDateString()}</div>
              </div>
              <div className="profile-info-item">
                <div className="profile-info-label">End Date</div>
                <div className="profile-info-value">{endDate.toLocaleDateString()}</div>
              </div>
              <div className="profile-info-item">
                <div className="profile-info-label">Duration</div>
                <div className="profile-info-value">{duration} day{duration > 1 ? 's' : ''}</div>
              </div>
            </div>

            <div className="profile-info-item mt-4">
              <div className="profile-info-label">Reason</div>
              <div className="profile-info-value">{leave.reason}</div>
            </div>
          </div>
        </div>

        {leave.status !== 'pending' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Review Details</h3>
            </div>
            <div className="card-body">
              <div className="profile-info-grid">
                <div className="profile-info-item">
                  <div className="profile-info-label">Reviewed By</div>
                  <div className="profile-info-value">
                    {leave.reviewed_by || 'N/A'}
                  </div>
                </div>
                <div className="profile-info-item">
                  <div className="profile-info-label">Decision</div>
                  <div className="profile-info-value" style={{ textTransform: 'capitalize' }}>
                    {leave.status}
                  </div>
                </div>
              </div>
              {leave.review_remarks && (
                <div className="profile-info-item mt-4">
                  <div className="profile-info-label">Review Remarks</div>
                  <div className="profile-info-value">{leave.review_remarks}</div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        title={actionType === 'approve' ? 'Approve Leave' : 'Reject Leave'}
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setActionModalOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              className={`btn ${actionType === 'approve' ? 'btn-success' : 'btn-error'}`}
              onClick={handleSubmitAction}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Processing...' : actionType === 'approve' ? 'Approve' : 'Reject'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Remarks (optional)</label>
          <textarea
            className="form-input"
            rows={3}
            placeholder={`Add remarks for ${actionType === 'approve' ? 'approval' : 'rejection'}`}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
