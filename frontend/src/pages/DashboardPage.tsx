import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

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

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{stats.total_modules}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.modules_pending}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.modules_in_progress}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/modules?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value">{stats.modules_migrated}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/modules?status=failed')}>
          <div className="stat-label">Failed</div>
          <div className="stat-value">{stats.modules_failed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{stats.total_waves}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/waves?status=active')}>
          <div className="stat-label">Active Waves</div>
          <div className="stat-value">{stats.active_waves}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{stats.open_defects}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value">{stats.critical_defects}</div>
        </div>
      </div>
    </div>
  );
}