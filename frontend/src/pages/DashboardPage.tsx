import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().split('T')[0];
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats({ date: today });
      setStats(data);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p><button className="btn btn-primary" onClick={loadStats}>Retry</button></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-label">Total Classes</div>
          <div className="stat-value">{stats.total_classes}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate(`/attendance?status=present&date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Present Today</div>
          <div className="stat-value">{stats.present_count}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate(`/attendance?status=absent&date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Absent Today</div>
          <div className="stat-value">{stats.absent_count}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate(`/attendance?status=late&date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Late Today</div>
          <div className="stat-value">{stats.late_count}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate(`/attendance?status=excused&date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Excused Today</div>
          <div className="stat-value">{stats.excused_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Attendance Rate</div>
          <div className="stat-value">{stats.attendance_rate.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-label">Classes Needing Attendance</div>
          <div className="stat-value">{stats.classes_needing_attendance}</div>
        </div>
      </div>
    </div>
  );
}