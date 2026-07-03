import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_analytics } from '../api-client';
import type { DashboardAnalytics } from '../types';

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_analytics();
      setAnalytics(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'badge-blue';
      case 'reviewed': return 'badge-yellow';
      case 'shortlisted': return 'badge-orange';
      case 'interview': return 'badge-purple';
      case 'accepted': return 'badge-green';
      case 'rejected': return 'badge-red';
      case 'withdrawn': return 'badge-gray';
      default: return 'badge-gray';
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="toast toast-error" style={{ position: 'static' }}>
          {error}
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of platform statistics and activity</p>
      </div>

      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <span className="stat-value">{analytics.total_students}</span>
          <span className="stat-label">Total Students</span>
        </div>
        <div className="stat-card" onClick={() => navigate('/companies')}>
          <span className="stat-value">{analytics.total_companies}</span>
          <span className="stat-label">Total Companies</span>
        </div>
        <div className="stat-card" onClick={() => navigate('/jobs')}>
          <span className="stat-value">{analytics.total_jobs}</span>
          <span className="stat-label">Total Jobs</span>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <span className="stat-value">{analytics.total_applications}</span>
          <span className="stat-label">Total Applications</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Applications by Status</h2>
          </div>
          <div className="card-content">
            {Object.entries(analytics.applications_by_status).map(([status, count]) => (
              <div key={status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span className={`badge ${getStatusColor(status)}`}>
                  {status}
                </span>
                <span style={{ fontWeight: '600' }}>{count}</span>
              </div>
            ))}
            {Object.keys(analytics.applications_by_status).length === 0 && (
              <p style={{ color: 'var(--text-muted)' }}>No application data available</p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Placement Rate</h2>
          </div>
          <div className="card-content">
            <div style={{ textAlign: 'center', padding: '2rem 0' }}>
              <span style={{ fontSize: '3rem', fontWeight: '700', color: 'var(--primary)' }}>
                {(analytics.placement_rate * 100).toFixed(1)}%
              </span>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Students placed successfully
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Applications</h2>
          </div>
          <div className="card-content">
            {analytics.recent_applications.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No recent applications</p>
            ) : (
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {analytics.recent_applications.map((app) => (
                  <div 
                    key={app.id} 
                    style={{ 
                      padding: '0.75rem 0', 
                      borderBottom: '1px solid var(--border)', 
                      cursor: 'pointer'
                    }}
                    onClick={() => navigate(`/applications/${app.id}`)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: '500' }}>{app.student_name}</div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                          {app.job_title} at {app.company_name}
                        </div>
                      </div>
                      <span className={`badge ${getStatusColor(app.status)}`}>
                        {app.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Top Companies</h2>
          </div>
          <div className="card-content">
            {analytics.top_companies.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No companies available</p>
            ) : (
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {analytics.top_companies.map((company) => (
                  <div 
                    key={company.id} 
                    style={{ 
                      padding: '0.75rem 0', 
                      borderBottom: '1px solid var(--border)', 
                      cursor: 'pointer'
                    }}
                    onClick={() => navigate(`/companies/${company.id}`)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: '500' }}>{company.company_name}</div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                          {company.industry} • {company.location}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', fontSize: '0.875rem' }}>
                        <div>{company.job_count} jobs</div>
                        <div style={{ color: 'var(--text-muted)' }}>{company.application_count} applications</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}