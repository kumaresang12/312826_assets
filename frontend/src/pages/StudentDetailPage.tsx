import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student_detail, approve_student, reject_student } from '../api-client';
import type { StudentDetailResponse, ApproveStudentInput, RejectStudentInput } from '../types';

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approveForm, setApproveForm] = useState<ApproveStudentInput>({ admin_notes: '' });
  const [rejectForm, setRejectForm] = useState<RejectStudentInput>({ rejection_reason: '', admin_notes: '' });
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const loadStudent = async () => {
      try {
        setLoading(true);
        const data = await get_student_detail(id);
        setStudent(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadStudent();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !student) return;

    setActionLoading(true);
    try {
      await approve_student(id, approveForm);
      setToast('Student approved successfully');
      setShowApproveModal(false);
      setStudent(prev => prev ? { ...prev, status: 'approved' as const } : null);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !student) return;

    setActionLoading(true);
    try {
      await reject_student(id, rejectForm);
      setToast('Student rejected successfully');
      setShowRejectModal(false);
      setStudent(prev => prev ? { ...prev, status: 'rejected' as const } : null);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  const renderStatus = (status: string) => {
    return (
      <span className={`status-badge status-${status}`}>
        {status}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
      </div>
    );
  }

  if (!student) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Details</h1>
        <button onClick={() => navigate(-1)} className="btn btn-secondary">
          ← Back
        </button>
      </div>

      <div className="detail-layout">
        <div>
          <div className="card">
            <div className="detail-section">
              <h2 className="detail-section-title">Student Information</h2>
              
              <div className="detail-field">
                <span className="detail-label">Name:</span>
                <span className="detail-value">{student.full_name}</span>
              </div>
              
              <div className="detail-field">
                <span className="detail-label">Email:</span>
                <span className="detail-value">{student.email}</span>
              </div>
              
              <div className="detail-field">
                <span className="detail-label">Institution:</span>
                <span className="detail-value">{student.institution}</span>
              </div>
              
              <div className="detail-field">
                <span className="detail-label">Student ID:</span>
                <span className="detail-value">{student.student_id}</span>
              </div>
              
              <div className="detail-field">
                <span className="detail-label">Status:</span>
                <span className="detail-value">{renderStatus(student.status)}</span>
              </div>
              
              <div className="detail-field">
                <span className="detail-label">Created:</span>
                <span className="detail-value">{formatDate(student.created_at)}</span>
              </div>
              
              {student.email_verified_at && (
                <div className="detail-field">
                  <span className="detail-label">Email Verified:</span>
                  <span className="detail-value">{formatDate(student.email_verified_at)}</span>
                </div>
              )}
              
              {student.reviewed_at && (
                <div className="detail-field">
                  <span className="detail-label">Reviewed:</span>
                  <span className="detail-value">{formatDate(student.reviewed_at)}</span>
                </div>
              )}
              
              {student.rejection_reason && (
                <div className="detail-field">
                  <span className="detail-label">Rejection Reason:</span>
                  <span className="detail-value">{student.rejection_reason}</span>
                </div>
              )}
              
              {student.admin_notes && (
                <div className="detail-field">
                  <span className="detail-label">Admin Notes:</span>
                  <span className="detail-value">{student.admin_notes}</span>
                </div>
              )}
            </div>

            {student.status === 'verified' && (
              <div className="action-buttons">
                <button
                  onClick={() => setShowApproveModal(true)}
                  className="btn btn-success"
                >
                  Approve Student
                </button>
                <button
                  onClick={() => setShowRejectModal(true)}
                  className="btn btn-danger"
                >
                  Reject Student
                </button>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="card">
            <div className="detail-section">
              <h2 className="detail-section-title">Audit Log</h2>
              
              <div className="timeline">
                {student.audit_logs.map((log) => (
                  <div key={log.id} className="timeline-item">
                    <div className="timeline-title">{log.action}</div>
                    <div className="timeline-meta">
                      {formatDate(log.timestamp)} • {log.admin_id || 'System'} • {log.ip_address}
                    </div>
                    {log.details && (
                      <div className="timeline-content">
                        {JSON.stringify(log.details)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showApproveModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Approve Student</h2>
            </div>
            <form onSubmit={handleApprove}>
              <div className="form-group">
                <label className="form-label">Admin Notes *</label>
                <textarea
                  value={approveForm.admin_notes}
                  onChange={(e) => setApproveForm(prev => ({ ...prev, admin_notes: e.target.value }))}
                  className="form-textarea"
                  required
                  maxLength={1000}
                  placeholder="Enter notes about the approval decision..."
                />
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowApproveModal(false)}
                  className="btn btn-secondary"
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Approving...' : 'Approve'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Reject Student</h2>
            </div>
            <form onSubmit={handleReject}>
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <textarea
                  value={rejectForm.rejection_reason}
                  onChange={(e) => setRejectForm(prev => ({ ...prev, rejection_reason: e.target.value }))}
                  className="form-textarea"
                  required
                  maxLength={500}
                  placeholder="Enter the reason for rejection..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Admin Notes *</label>
                <textarea
                  value={rejectForm.admin_notes}
                  onChange={(e) => setRejectForm(prev => ({ ...prev, admin_notes: e.target.value }))}
                  className="form-textarea"
                  required
                  maxLength={1000}
                  placeholder="Enter additional notes..."
                />
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="btn btn-secondary"
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-danger"
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Rejecting...' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}