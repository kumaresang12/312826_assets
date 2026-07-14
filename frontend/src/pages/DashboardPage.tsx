import { useEffect, useState } from 'react';
import { get_dashboard_stats, get_user_progress } from '../api-client';
import type { DashboardStatsResponse, ProgressResponse } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    verification: true,
    profile: true,
    programs: false
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [statsData, progressData] = await Promise.all([
          get_dashboard_stats().catch(() => null),
          get_user_progress('current').catch(() => null)
        ]);
        setStats(statsData);
        setProgress(progressData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 67) return '';
    if (percentage >= 34) return 'warning';
    return 'danger';
  };

  const getTierBadge = (tier: number) => {
    switch (tier) {
      case 0:
        return <span className="badge badge-gray">Account Created</span>;
      case 1:
        return <span className="badge badge-warning">Email Verified</span>;
      case 2:
        return <span className="badge badge-success">Full Access</span>;
      default:
        return <span className="badge badge-gray">Unknown</span>;
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Track your onboarding progress and system overview</p>

      {stats && (
        <div className="grid grid-4" style={{ marginBottom: '32px' }}>
          <div className="stat-card">
            <div className="stat-value">{stats.total_registrations}</div>
            <div className="stat-label">Total Registrations</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.email_verified_count}</div>
            <div className="stat-label">Email Verified</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.phone_verified_count}</div>
            <div className="stat-label">Phone Verified</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.profile_complete_count}</div>
            <div className="stat-label">Profile Complete</div>
          </div>
        </div>
      )}

      {progress && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Your Progress</h3>
            </div>
            <div className="card-body">
              <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span>Completion</span>
                  <span>{progress.completion_percentage}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className={`progress-fill ${getProgressColor(progress.completion_percentage)}`}
                    style={{ width: `${progress.completion_percentage}%` }}
                  ></div>
                </div>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <strong>Access Level:</strong> {getTierBadge(progress.access_tier)}
              </div>
              <div>
                <h4 style={{ marginBottom: '8px' }}>Next Steps:</h4>
                <ul style={{ marginLeft: '20px' }}>
                  {progress.next_steps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="card">
            <div 
              className="collapsible-header"
              onClick={() => toggleSection('verification')}
            >
              <h3 className="collapsible-title">Verification Status</h3>
              <span className={`collapsible-icon ${openSections.verification ? 'expanded' : ''}`}>
                ▼
              </span>
            </div>
            {openSections.verification && (
              <div className="collapsible-content">
                <div style={{ display: 'grid', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Email Verification</span>
                    {progress.steps.email_verified ? (
                      <span className="badge badge-success">✓ Verified</span>
                    ) : (
                      <span className="badge badge-warning">⏳ Pending</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Phone Verification</span>
                    {progress.steps.phone_verified ? (
                      <span className="badge badge-success">✓ Verified</span>
                    ) : (
                      <span className="badge badge-warning">⏳ Pending</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Profile Complete</span>
                    {progress.steps.profile_complete ? (
                      <span className="badge badge-success">✓ Complete</span>
                    ) : (
                      <span className="badge badge-warning">⏳ Incomplete</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Student ID</span>
                    {progress.steps.student_id_assigned ? (
                      <span className="badge badge-success">✓ Assigned</span>
                    ) : (
                      <span className="badge badge-gray">⏳ Pending</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}