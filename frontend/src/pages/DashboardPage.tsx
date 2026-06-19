import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="loading-spinner"><div className="spinner" /></div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="card"><p style={{ color: 'var(--color-danger)' }}>Error: {error}</p></div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/sessions')}>
          <div className="stat-label">Total Sessions</div>
          <div className="stat-value">{stats.total_sessions}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Attendance Rate</div>
          <div className="stat-value success">{(stats.attendance_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance?status=present')}>
          <div className="stat-label">Present</div>
          <div className="stat-value success">{stats.present_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance?status=late')}>
          <div className="stat-label">Late</div>
          <div className="stat-value warning">{stats.late_count}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-hover">
          <div className="stat-label">Absent</div>
          <div className="stat-value">{stats.absent_count}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Excused</div>
          <div className="stat-value">{stats.excused_count}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Active Users</div>
          <div className="stat-value">{stats.active_users}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Active Geofences</div>
          <div className="stat-value">{stats.active_geofences}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 className="section-title">Verification Methods</h3>
        <div className="stats-grid">
          <div className="stat-card no-hover">
            <div className="stat-label">Facial</div>
            <div className="stat-value">{stats.facial_verifications}</div>
          </div>
          <div className="stat-card no-hover">
            <div className="stat-label">Manual</div>
            <div className="stat-value">{stats.manual_verifications}</div>
          </div>
          <div className="stat-card no-hover">
            <div className="stat-label">Geofence</div>
            <div className="stat-value">{stats.geofence_verifications}</div>
          </div>
        </div>
      </div>
    </div>
  );
}