import { useState, useEffect } from 'react';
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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=active')}>
          <div className="stat-label">Active Students</div>
          <div className="stat-value">{stats.active_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/exams')}>
          <div className="stat-label">Total Exams</div>
          <div className="stat-value">{stats.total_exams}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/exams?status=published')}>
          <div className="stat-label">Upcoming Exams</div>
          <div className="stat-value">{stats.upcoming_exams}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/registrations')}>
          <div className="stat-label">Total Registrations</div>
          <div className="stat-value">{stats.total_registrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/results?status=pending')}>
          <div className="stat-label">Pending Results</div>
          <div className="stat-value">{stats.pending_results}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pass Rate</div>
          <div className="stat-value">{stats.pass_rate.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}