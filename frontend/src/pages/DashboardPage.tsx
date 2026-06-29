import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard } from '../api-client';
import type { DashboardResponse } from '../types';

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const data = await get_dashboard();
        setDashboard(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="page-header">
        <div className="toast toast-error">Error: {error}</div>
      </div>
    );
  }

  if (!dashboard) {
    return <div className="empty-state">No dashboard data found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's your daily overview.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-number">{dashboard.classes_today}</div>
          <div className="stat-label">Classes Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{dashboard.attendance_summary.marked}</div>
          <div className="stat-label">Attendance Marked</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{dashboard.attendance_summary.pending}</div>
          <div className="stat-label">Pending Classes</div>
        </div>
      </div>

      {dashboard.attendance_summary.pending > 0 && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-content">
            <h3>Action Needed</h3>
            <p>You have {dashboard.attendance_summary.pending} classes with pending attendance.</p>
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/classes')}
            >
              Mark Attendance
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Classes</h2>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate('/classes')}
          >
            View All Classes
          </button>
        </div>
        <div className="card-content">
          {dashboard.recent_classes.length === 0 ? (
            <div className="empty-state">No recent classes found</div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {dashboard.recent_classes.map((cls) => (
                <div 
                  key={cls.id}
                  className="card"
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/classes/${cls.id}/roster`)}
                >
                  <div className="card-content">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4>{cls.name}</h4>
                        <p>{cls.grade} - {cls.section} • {cls.subject}</p>
                        <p>{cls.student_count} students</p>
                      </div>
                      <div>
                        {cls.attendance_marked_today ? (
                          <span className="pill pill-present">Marked</span>
                        ) : (
                          <span className="pill pill-not-marked">Pending</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}