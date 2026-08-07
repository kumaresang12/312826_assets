import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_profile_for_review, approve_profile, reject_profile } from '../api-client';
import type { StudentProfileResponse, Gender, ProfileStatus } from '../types';
const genderLabels: Record<Gender, string> = {
  MALE: 'Male',
  FEMALE: 'Female',
  NON_BINARY: 'Non-binary',
  PREFER_NOT_TO_SAY: 'Prefer not to say'
};
export default function RejectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<StudentProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_profile_for_review(id);
        setProfile(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleApprove = async () => {
    if (!id || !window.confirm('Are you sure you want to approve this profile?')) return;
    setApproving(true);
    try {
      await approve_profile(id);
      setToast({ type: 'success', message: 'Profile approved successfully!' });
      setTimeout(() => navigate('/admin/profiles'), 1500);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setApproving(false);
    }
  };
  const handleReject = async () => {
    if (!id) return;
    if (rejectionReason.length < 10) {
      setRejectError('Rejection reason must be at least 10 characters');
      return;
    }
    if (rejectionReason.length > 500) {
      setRejectError('Rejection reason must not exceed 500 characters');
      return;
    }
    setRejecting(true);
    try {
      await reject_profile(id, { rejection_reason: rejectionReason });
      setShowRejectModal(false);
      setToast({ type: 'success', message: 'Profile rejected successfully!' });
      setTimeout(() => navigate('/admin/profiles'), 1500);
    } catch (e) {
      setRejectError((e as Error).message);
    } finally {
      setRejecting(false);
    }
  };
  const formatDate = (date: string | null | undefined) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  };
  const statusClass = (status: ProfileStatus | undefined) => {
    if (status === 'DRAFT') return 'draft';
    if (status === 'PENDING_REVIEW') return 'pending';
    if (status === 'APPROVED') return 'approved';
    if (status === 'REJECTED') return 'rejected';
    return '';
  };
  if (loading) return <div className="loading">Loading profile...</div>;
  if (error) return <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div>;
  if (!profile) return <div className="empty-state">Profile not found</div>;
  return (
    <div>
      {toast && (
        <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>
          {toast.message}
        </div>
      )}
      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/admin/profiles')}>
          ← Back to Profiles
        </button>
      </div>
      <div className={`status-banner ${statusClass(profile.status)}`} style={{ marginBottom: '1.5rem' }}>
        <strong>Status:</strong> {profile.status?.replace('_', ' ')}
        {profile.student_id && <span style={{ marginLeft: '1.5rem' }}><strong>Student ID:</strong> {profile.student_id}</span>}
      </div>
      <div className="card">
        <div className="card-header">Personal Information</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <label>First Name</label>
              <p>{profile.first_name || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>Last Name</label>
              <p>{profile.last_name || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>Email</label>
              <p>{profile.email || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>Date of Birth</label>
              <p>{profile.date_of_birth || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>Gender</label>
              <p>{profile.gender ? genderLabels[profile.gender] : 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>Phone Number</label>
              <p>{profile.phone_number || 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Address</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <label>Address Line 1</label>
              <p>{profile.address_line_1 || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>Address Line 2</label>
              <p>{profile.address_line_2 || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>City</label>
              <p>{profile.city || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>State/Province</label>
              <p>{profile.state_province || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>Postal Code</label>
              <p>{profile.postal_code || 'N/A'}</p>
            </div>
            <div className="detail-item">
              <label>Country</label>
              <p>{profile.country || 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Timeline</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <label>Created At</label>
              <p>{formatDate(profile.created_at)}</p>
            </div>
            <div className="detail-item">
              <label>Updated At</label>
              <p>{formatDate(profile.updated_at)}</p>
            </div>
            <div className="detail-item">
              <label>Submitted At</label>
              <p>{formatDate(profile.submitted_at)}</p>
            </div>
            <div className="detail-item">
              <label>Reviewed At</label>
              <p>{formatDate(profile.reviewed_at)}</p>
            </div>
          </div>
        </div>
      </div>
      {profile.rejection_reason && (
        <div className="card" style={{ marginTop: '1.5rem', borderColor: 'var(--color-error)' }}>
          <div className="card-header" style={{ color: 'var(--color-error)' }}>Rejection Reason</div>
          <div className="card-body">
            <p>{profile.rejection_reason}</p>
          </div>
        </div>
      )}
      {profile.status === 'PENDING_REVIEW' && (
        <div className="actions-row" style={{ marginTop: '2rem' }}>
          <button className="btn btn-success" onClick={handleApprove} disabled={approving}>
            {approving ? 'Approving...' : '✓ Approve'}
          </button>
          <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>
            ✗ Reject
          </button>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span>Reject Profile</span>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <textarea
                  className={`form-textarea ${rejectError ? 'error' : ''}`}
                  rows={4}
                  value={rejectionReason}
                  onChange={(e) => { setRejectionReason(e.target.value); setRejectError(null); }}
                  placeholder="Provide a detailed reason for rejection (10-500 characters)"
                />
                {rejectError && <div className="form-error">{rejectError}</div>}
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                  {rejectionReason.length}/500 characters
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleReject} disabled={rejecting}>
                {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}