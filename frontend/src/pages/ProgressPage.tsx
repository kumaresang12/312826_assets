import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_user_progress } from '../api-client';
import type { ProgressResponse } from '../types';

export default function ProgressPage() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProgress = async () => {
      try {
        setLoading(true);
        const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null;
        
        if (!user || !user.id) {
          setError('No user ID available');
          return;
        }

        const data = await get_user_progress(user.id);
        setProgress(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadProgress();
  }, []);

  const getProgressColor = (percentage: number) => {
    if (percentage >= 67) return 'var(--success)';
    if (percentage >= 34) return 'var(--warning)';
    return 'var(--danger)';
  };

  const getTierBadge = (tier: number) => {
    switch (tier) {
      case 0:
        return { label: 'Account Created', class: 'badge-gray' };
      case 1:
        return { label: 'Email Verified', class: 'badge-warning' };
      case 2:
        return { label: 'Full Access', class: 'badge-success' };
      default:
        return { label: 'Unknown', class: 'badge-gray' };
    }
  };

  const getStepStatus = (completed: boolean) => {
    return completed ? 
      <span className="badge badge-success">✓ Complete</span> :
      <span className="badge badge-warning">⏳ Pending</span>;
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading progress...
      </div>
    );
  }

  if (error || !progress) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--danger)' }}>Error: {error || 'Progress not found'}</p>
          <button onClick={() => navigate('/dashboard')} className="btn btn-secondary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const tierBadge = getTierBadge(progress.access_tier);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 className="page-title">Onboarding Progress</h1>
          <p className="page-subtitle">Track your registration and verification progress</p>
        </div>
        <button onClick={() => navigate('/dashboard')} className="btn btn-secondary">
          Back to Dashboard
        </button>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Overall Progress</h3>
          </div>
          <div className="card-body">
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontWeight: '500' }}>Completion Status</span>
                <span style={{ fontWeight: '600', color: getProgressColor(progress.completion_percentage) }}>
                  {progress.completion_percentage}%
                </span>
              </div>
              <div className="progress-bar">
                <div 
                  className={`progress-fill ${progress.completion_percentage < 67 ? (progress.completion_percentage < 34 ? 'danger' : 'warning') : ''}`}
                  style={{ 
                    width: `${progress.completion_percentage}%`,
                    backgroundColor: getProgressColor(progress.completion_percentage)
                  }}
                ></div>
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: '500' }}>Current Access Level</span>
                <span className={`badge ${tierBadge.class}`}>{tierBadge.label}</span>
              </div>
            </div>

            {progress.next_steps.length > 0 && (
              <div>
                <h4 style={{ marginBottom: '12px', fontSize: '16px' }}>Next Steps:</h4>
                <ul style={{ marginLeft: '20px', color: 'var(--text-muted)' }}>
                  {progress.next_steps.map((step, index) => (
                    <li key={index} style={{ marginBottom: '4px' }}>{step}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Step Details</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '500' }}>Email Verification</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Verify your email address to secure your account
                  </div>
                </div>
                {getStepStatus(progress.steps.email_verified)}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '500' }}>Phone Verification</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Verify your phone number for account recovery
                  </div>
                </div>
                {getStepStatus(progress.steps.phone_verified)}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '500' }}>Profile Completion</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Fill out all required profile information
                  </div>
                </div>
                {getStepStatus(progress.steps.profile_complete)}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '500' }}>Student ID Assignment</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Automatic assignment upon profile completion
                  </div>
                </div>
                {getStepStatus(progress.steps.student_id_assigned)}
              </div>
            </div>

            {progress.completion_percentage < 100 && (
              <div style={{ marginTop: '24px', padding: '16px', background: 'var(--surface)', borderRadius: 'var(--radius)' }}>
                <h4 style={{ marginBottom: '8px', fontSize: '14px' }}>Quick Actions</h4>
                <div style={{ display: 'grid', gap: '8px' }}>
                  {!progress.steps.email_verified && (
                    <button 
                      onClick={() => navigate('/resend-verification')}
                      className="btn btn-sm btn-secondary"
                    >
                      Resend Email Verification
                    </button>
                  )}
                  {!progress.steps.phone_verified && (
                    <button 
                      onClick={() => navigate('/send-otp')}
                      className="btn btn-sm btn-secondary"
                    >
                      Verify Phone Number
                    </button>
                  )}
                  {!progress.steps.profile_complete && (
                    <button 
                      onClick={() => navigate('/users')}
                      className="btn btn-sm btn-secondary"
                    >
                      Complete Profile
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}