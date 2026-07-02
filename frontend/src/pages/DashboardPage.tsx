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
        <h1 className="page-title">Dashboard</h1>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 100 }} />
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <h1 className="page-title">Dashboard</h1>
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      </div>
    );
  }
  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-value">{stats?.total_classes ?? 0}</div>
          <div className="stat-label">Total Classes</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes?status=active')}>
          <div className="stat-value">{stats?.active_classes ?? 0}</div>
          <div className="stat-label">Active Classes</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.total_students ?? 0}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {stats?.today_attendance_rate != null ? `${stats.today_attendance_rate.toFixed(1)}%` : 'N/A'}
          </div>
          <div className="stat-label">Today's Attendance</div>
        </div>
        {stats?.classes_needing_attendance !== undefined && stats.classes_needing_attendance > 0 && (
          <div className="stat-card" onClick={() => navigate('/classes')}>
            <div className="stat-value" style={{ color: 'var(--warning)' }}>
              {stats.classes_needing_attendance}
            </div>
            <div className="stat-label">Classes Needing Attention</div>
          </div>
        )}
      </div>
    </div>
  );
}