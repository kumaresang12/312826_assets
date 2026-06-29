import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, AuditLogResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const handleActivityClick = (log: AuditLogResponse) => {
    if (log.entity_type === 'student') navigate(`/students/${log.entity_id}`);
    else if (log.entity_type === 'verification') navigate('/verifications');
    else if (log.entity_type === 'consent') navigate('/consents');
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-value">{stats.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?onboarding_status=pending')}>
          <div className="stat-value">{stats.pending_onboarding}</div>
          <div className="stat-label">Pending Onboarding</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?onboarding_status=completed')}>
          <div className="stat-value">{stats.completed_onboarding}</div>
          <div className="stat-label">Completed Onboarding</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/verifications?status=pending')}>
          <div className="stat-value">{stats.pending_verifications}</div>
          <div className="stat-label">Pending Verifications</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/consents?status=active')}>
          <div className="stat-value">{stats.active_consents}</div>
          <div className="stat-label">Active Consents</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.onboarding_completion_rate.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <h2 className="section-title">Recent Activity</h2>
          {stats.recent_activity.length === 0 ? (
            <div className="empty-state">No recent activity</div>
          ) : (
            <table>
              <thead>
                <tr><th>Timestamp</th><th>Entity</th><th>Action</th><th>Actor</th></tr>
              </thead>
              <tbody>
                {stats.recent_activity.map(log => (
                  <tr key={log.id} style={{ cursor: 'pointer' }} onClick={() => handleActivityClick(log)}>
                    <td>{new Date(log.created_at).toLocaleString()}</td>
                    <td><span className="pill pill-gray">{log.entity_type}</span></td>
                    <td>{log.action}</td>
                    <td>{log.actor_type}{log.actor_id ? ` (${log.actor_id.slice(0, 8)}...)` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}