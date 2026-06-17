import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/beds')}>
          <div className="stat-label">Total Beds</div>
          <div className="stat-value">{stats.total_beds}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/beds?status=occupied')}>
          <div className="stat-label">Occupied Beds</div>
          <div className="stat-value">{stats.occupied_beds}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/beds?status=vacant')}>
          <div className="stat-label">Vacant Beds</div>
          <div className="stat-value">{stats.vacant_beds}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/beds?status=maintenance')}>
          <div className="stat-label">Maintenance</div>
          <div className="stat-value">{stats.maintenance_beds}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Occupancy Rate</div>
          <div className="stat-value">{(stats.occupancy_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.total_patients}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/discharge-planning?status=pending_approval')}>
          <div className="stat-label">Pending Discharges</div>
          <div className="stat-value">{stats.pending_discharges}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/medications?status=scheduled')}>
          <div className="stat-label">Scheduled Medications</div>
          <div className="stat-value">{stats.scheduled_medications}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/medications?status=scheduled')}>
          <div className="stat-label">Overdue Medications</div>
          <div className="stat-value">{stats.overdue_medications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/rounds')}>
          <div className="stat-label">Rounds Today</div>
          <div className="stat-value">{stats.rounds_today}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/rounds?has_abnormal_findings=true')}>
          <div className="stat-label">Abnormal Findings</div>
          <div className="stat-value">{stats.abnormal_findings_today}</div>
        </div>
      </div>
    </div>
  );
}