import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_profile_status } from '../api-client';
import type { ProfileStatusResponse } from '../types';
export default function SubmitPage() {
  const [status, setStatus] = useState<ProfileStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_profile_status();
        setStatus(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading status...</div>;
  if (error) return <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div>;
  if (!status) return <div className="empty-state">No profile found. Please create your profile first.</div>;
  const statusClass = status.status === 'DRAFT' ? 'draft' : status.status === 'PENDING_REVIEW' ? 'pending' : status.status === 'APPROVED' ? 'approved' : 'rejected';
  const statusColors: Record<string, string> = {
    DRAFT: 'var(--color-text-muted)',
    PENDING_REVIEW: 'var(--color-warning)',
    APPROVED: 'var(--color-success)',
    REJECTED: 'var(--color-error)'
  };
  const formatDate = (date: string | null | undefined) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  };
  return (
    <div className="card">
      <div className="card-header">Profile Status</div>
      <div className="card-body">
        <div className={`status-banner ${statusClass}`} style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.5rem' }}>
              {status.status === 'DRAFT' && '📝'}
              {status.status === 'PENDING_REVIEW' && '⏳'}
              {status.status === 'APPROVED' && '✅'}
              {status.status === 'REJECTED' && '❌'}
            </span>
            <div>
              <div style={{ fontWeight: 600, fontSize: '1.125rem', color: statusColors[status.status || ''] }}>
                {status.status?.replace('_', ' ')}
              </div>
              <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                {status.status === 'DRAFT' && 'Complete your profile and submit for review'}
                {status.status === 'PENDING_REVIEW' && 'Your profile is being reviewed by an administrator'}
                {status.status === 'APPROVED' && 'Congratulations! Your profile has been approved'}
                {status.status === 'REJECTED' && 'Your profile needs updates before it can be approved'}
              </div>
            </div>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <label>Submitted At</label>
            <p>{formatDate(status.submitted_at)}</p>
          </div>
          <div className="detail-item">
            <label>Reviewed At</label>
            <p>{formatDate(status.reviewed_at)}</p>
          </div>
        </div>
        {status.rejection_reason && (
          <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#fee2e2', borderRadius: 'var(--radius)' }}>
            <strong style={{ color: 'var(--color-error)' }}>Rejection Reason:</strong>
            <p style={{ marginTop: '0.5rem' }}>{status.rejection_reason}</p>
          </div>
        )}
        {(status.status === 'DRAFT' || status.status === 'REJECTED') && (
          <div className="actions-row" style={{ marginTop: '2rem' }}>
            <button className="btn btn-primary" onClick={() => navigate('/profile')}>
              Edit Profile
            </button>
          </div>
        )}
      </div>
    </div>
  );
}