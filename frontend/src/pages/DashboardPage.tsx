import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStats();
  }, []);
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          Refresh
        </button>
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
        <div className="stat-card" onClick={() => navigate('/students?onboarding_status=in_progress')}>
          <div className="stat-label">Onboarding In Progress</div>
          <div className="stat-value">{stats.students_onboarding_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?onboarding_status=completed')}>
          <div className="stat-label">Onboarding Complete</div>
          <div className="stat-value">{stats.students_onboarding_complete}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses')}>
          <div className="stat-label">Total Courses</div>
          <div className="stat-value">{stats.total_courses}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses?status=published')}>
          <div className="stat-label">Published Courses</div>
          <div className="stat-value">{stats.published_courses}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/enrollments')}>
          <div className="stat-label">Total Enrollments</div>
          <div className="stat-value">{stats.total_enrollments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?verification_status=pending')}>
          <div className="stat-label">Pending Documents</div>
          <div className="stat-value">{stats.pending_documents}</div>
        </div>
      </div>
    </div>
  );
}