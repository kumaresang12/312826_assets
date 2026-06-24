import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, ServiceResponse } from '../types';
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
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="card"><p>Error: {error}</p></div>;
  }
  if (!stats) return null;
  const statusLabels: Record<string, string> = {
    pending: 'Pending',
    in_progress: 'In Progress',
    converted: 'Converted',
    testing: 'Testing',
    approved: 'Approved',
    deployed: 'Deployed',
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-value">{stats.total_services}</div>
          <div className="stat-label">Total Services</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/cutovers?approval_status=pending')}>
          <div className="stat-value">{stats.pending_cutovers}</div>
          <div className="stat-label">Pending Cutovers</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/benchmarks?result=pass')}>
          <div className="stat-value">{stats.benchmarks_passed}</div>
          <div className="stat-label">Benchmarks Passed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/benchmarks?result=fail')}>
          <div className="stat-value">{stats.benchmarks_failed}</div>
          <div className="stat-label">Benchmarks Failed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.total_benchmarks}</div>
          <div className="stat-label">Total Benchmarks</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.approved_cutovers}</div>
          <div className="stat-label">Approved Cutovers</div>
        </div>
      </div>
      <div className="card">
        <h3>Services by Status</h3>
        <div className="status-grid">
          {Object.entries(stats.services_by_status).map(([status, count]) => (
            <div key={status} className="status-item">
              <div className="status-count">{count}</div>
              <div className="status-name">{statusLabels[status] || status}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="recent-list">
        <h3 className="recent-list-title">Recent Services</h3>
        {stats.recent_services.length === 0 ? (
          <p className="empty-state-text">No recent services</p>
        ) : (
          stats.recent_services.map((service: ServiceResponse) => (
            <div
              key={service.id}
              className="recent-item"
              onClick={() => navigate(`/services/${service.id}`)}
            >
              <span className="recent-item-name">{service.name}</span>
              <div className="recent-item-meta">
                <span className={`pill pill-${service.status}`}>{service.status.replace('_', ' ')}</span>
                <span className={`pill pill-${service.priority}`}>{service.priority}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}