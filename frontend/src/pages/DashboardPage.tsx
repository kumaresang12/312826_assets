import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!stats) return <div className="error">No data available</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Webinar registration overview and statistics</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/webinars')}>
          <div className="stat-label">Total Webinars</div>
          <div className="stat-value">{stats.total_webinars}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/registrations')}>
          <div className="stat-label">Total Registrations</div>
          <div className="stat-value">{stats.total_registrations}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/webinars?status=scheduled')}>
          <div className="stat-label">Upcoming Webinars</div>
          <div className="stat-value">{stats.upcoming_webinars}</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Recent Registrations</h2>
        {stats.recent_registrations.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No recent registrations</p>
        ) : (
          <ul className="recent-list">
            {stats.recent_registrations.map((registration) => (
              <li 
                key={registration.id} 
                className="recent-item"
                onClick={() => navigate(`/registrations/${registration.id}`)}
              >
                <div className="recent-name">
                  {registration.first_name} {registration.last_name}
                </div>
                <div className="recent-details">
                  {registration.email} • {new Date(registration.created_at).toLocaleDateString()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}