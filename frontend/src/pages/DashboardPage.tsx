import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_attendance } from '../api-client';
import type { DashboardStats, RecentAttendanceItem } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<RecentAttendanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, recentData] = await Promise.all([get_dashboard_stats(), get_recent_attendance(10)]);
        setStats(statsData);
        setRecent(recentData.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/attendance')}>Mark Attendance</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Teachers</div>
          <div className="stat-value">{stats.total_teachers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Class Sections</div>
          <div className="stat-value">{stats.total_class_sections}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today's Attendance</div>
          <div className="stat-value success">{stats.today_attendance_percentage !== null ? `${stats.today_attendance_percentage.toFixed(1)}%` : 'N/A'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Present Today</div>
          <div className="stat-value success">{stats.today_present}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Absent Today</div>
          <div className="stat-value danger">{stats.today_absent}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Classes Submitted</div>
          <div className="stat-value info">{stats.classes_submitted_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Classes Pending</div>
          <div className="stat-value warning">{stats.classes_pending_today}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <h3 style={{ marginBottom: '1rem' }}>Recent Attendance Submissions</h3>
          {recent.length === 0 ? (
            <div className="empty-state"><p>No recent submissions</p></div>
          ) : (
            <div className="recent-list">
              {recent.map((item, idx) => (
                <div key={idx} className="recent-item" onClick={() => navigate(`/attendance/history?class_section_id=${item.class_section_id}&date_from=${item.date}&date_to=${item.date}`)}>
                  <div className="recent-info">
                    <div className="recent-title">Class {item.class_name} - {item.section}</div>
                    <div className="recent-subtitle">{item.date} • {new Date(item.submitted_at).toLocaleTimeString()}</div>
                  </div>
                  <div className="recent-stats">
                    <span className="pill pill-success">{item.present_count} present</span>
                    <span className="pill pill-danger">{item.absent_count} absent</span>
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