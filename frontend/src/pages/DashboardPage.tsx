import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse, AttendanceResponse } from '../types';

function getAttendancePill(status: string) {
  const colors: Record<string, string> = { present: 'green', absent: 'red', late: 'yellow', excused: 'blue', sick: 'orange' };
  return <span className={`pill pill-${colors[status] || 'gray'}`}>{status}</span>;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_dashboard_summary();
        setData(res);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div>
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => <div key={i} className="stat-card"><div className="skeleton" style={{ height: 100 }} /></div>)}
        </div>
      </div>
    );
  }

  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  if (!data) return null;

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon blue">👨‍🎓</div>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{data.total_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses?status=active')}>
          <div className="stat-icon green">📚</div>
          <div className="stat-label">Active Courses</div>
          <div className="stat-value">{data.active_courses}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon red">⚠️</div>
          <div className="stat-label">At-Risk Students</div>
          <div className="stat-value">{data.at_risk_student_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-icon orange">✓</div>
          <div className="stat-label">Today's Attendance</div>
          <div className="stat-value">{data.todays_attendance_count}</div>
        </div>
      </div>
      <div className="stats-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="stat-card" style={{ cursor: 'default' }}>
          <div className="stat-label">Overall Attendance Rate</div>
          <div className="stat-value" style={{ color: data.overall_attendance_rate >= 75 ? 'var(--success)' : 'var(--danger)' }}>
            {data.overall_attendance_rate.toFixed(1)}%
          </div>
        </div>
        <div className="stat-card" style={{ cursor: 'default' }}>
          <div className="stat-label">Active Students</div>
          <div className="stat-value">{data.active_students}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Recent Attendance Records</h3>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Course</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_attendance_records.slice(0, 5).map((r: AttendanceResponse) => (
                <tr key={r.id} className="clickable" onClick={() => navigate('/attendance')}>
                  <td>{r.attendance_date}</td>
                  <td>{r.student_name}</td>
                  <td>{r.course_code}</td>
                  <td>{getAttendancePill(r.status)}</td>
                </tr>
              ))}
              {data.recent_attendance_records.length === 0 && (
                <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No recent records</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}