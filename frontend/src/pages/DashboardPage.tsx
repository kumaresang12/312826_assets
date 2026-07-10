import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_admin_dashboard } from '../api-client'
import type { DashboardResponse } from '../types'

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await get_admin_dashboard();
      setDashboard(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        Loading dashboard...
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="empty-state">
        Failed to load dashboard data
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Registration system overview and statistics</p>
        <button className="btn btn-secondary" onClick={loadDashboard}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div 
          className="stat-card"
          onClick={() => navigate('/registrations')}
        >
          <div className="stat-value">{dashboard.total_registrations}</div>
          <div className="stat-label">Total Registrations</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/registrations?status=pending')}
        >
          <div className="stat-value">{dashboard.pending_registrations}</div>
          <div className="stat-label">Pending Registrations</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/registrations?status=approved')}
        >
          <div className="stat-value">{dashboard.approved_registrations}</div>
          <div className="stat-label">Approved Registrations</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/registrations?status=rejected')}
        >
          <div className="stat-value">{dashboard.rejected_registrations}</div>
          <div className="stat-label">Rejected Registrations</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{dashboard.completion_rate.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{dashboard.avg_processing_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Processing Time</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Registrations</h2>
          </div>
          <div className="card-content">
            {dashboard.recent_registrations.length === 0 ? (
              <p style={{ color: 'var(--gray-600)' }}>No recent registrations</p>
            ) : (
              <div className="recent-list">
                {dashboard.recent_registrations.map(registration => (
                  <div key={registration.id} className="recent-item">
                    <div className="recent-name">
                      {registration.first_name} {registration.last_name}
                    </div>
                    <div className="recent-detail">
                      {registration.email} • {registration.registration_number}
                      <span className={`status-badge status-${registration.status}`} style={{ marginLeft: '0.5rem' }}>
                        {registration.status}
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
            <h2 className="card-title">Popular Programs</h2>
          </div>
          <div className="card-content">
            {dashboard.popular_programs.length === 0 ? (
              <p style={{ color: 'var(--gray-600)' }}>No program data available</p>
            ) : (
              <div className="recent-list">
                {dashboard.popular_programs.map((item, index) => (
                  <div key={index} className="recent-item">
                    <div className="recent-name">
                      {item.program.name}
                    </div>
                    <div className="recent-detail">
                      <span className={`category-badge category-${item.program.category}`}>
                        {item.program.category}
                      </span>
                      <span style={{ marginLeft: '0.5rem' }}>
                        {item.registration_count} registration{item.registration_count !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}