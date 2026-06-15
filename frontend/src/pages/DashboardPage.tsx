import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadStats();
  }, []);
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
  const today = new Date().toISOString().split('T')[0];
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Overview of attendance and statistics</p>
          </div>
        </div>
        <div className="loading-container">
          <span className="loading-spinner" style={{ width: '48px', height: '48px' }} />
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Overview of attendance and statistics</p>
          </div>
        </div>
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">Error loading dashboard</div>
            <p>{error}</p>
            <button className="btn btn-primary" onClick={loadStats} style={{ marginTop: '16px' }}>Retry</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of attendance and statistics</p>
        </div>
        <button className="btn btn-secondary" onClick={loadStats}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon primary">👥</div>
          <div className="stat-value">{stats?.total_students || 0}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-icon info">📚</div>
          <div className="stat-value">{stats?.total_classes || 0}</div>
          <div className="stat-label">Total Classes</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/attendance?status=present&date=${today}`)}>
          <div className="stat-icon success">✓</div>
          <div className="stat-value">{stats?.present_today || 0}</div>
          <div className="stat-label">Present Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/attendance?status=absent&date=${today}`)}>
          <div className="stat-icon error">✗</div>
          <div className="stat-value">{stats?.absent_today || 0}</div>
          <div className="stat-label">Absent Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-icon warning">⏱</div>
          <div className="stat-value">{stats?.late_today || 0}</div>
          <div className="stat-label">Late Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-icon gray">📋</div>
          <div className="stat-value">{stats?.classes_pending_today || 0}</div>
          <div className="stat-label">Classes Pending</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '20px' }}>Today's Summary</h3>
          <div className="detail-row">
            <span className="detail-label">Attendance Recorded</span>
            <span className="detail-value">{stats?.attendance_recorded_today || 0}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Classes Completed</span>
            <span className="detail-value">{stats?.classes_completed_today || 0}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Excused</span>
            <span className="detail-value">{stats?.excused_today || 0}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Attendance Rate</span>
            <span className="detail-value" style={{ color: 'var(--color-success)' }}>
              {stats?.attendance_rate_today?.toFixed(1) || 0}%
            </span>
          </div>
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '20px' }}>Weekly Attendance Trend</h3>
          {stats?.weekly_trend && stats.weekly_trend.length > 0 ? (
            <div className="chart-container">
              {stats.weekly_trend.map((day, i) => {
                const height = Math.max(20, (day.attendance_rate / 100) * 200);
                return (
                  <div key={i} className="chart-bar-wrapper">
                    <div className="chart-value">{day.attendance_rate.toFixed(0)}%</div>
                    <div className="chart-bar" style={{ height: `${height}px` }} />
                    <div className="chart-label">{new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '40px 20px' }}>
              <p>No trend data available</p>
            </div>
          )}
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Quick Actions</h3>
        </div>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => navigate('/attendance')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
            Take Attendance
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
            Add Student
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/reports')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>
            View Reports
          </button>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;