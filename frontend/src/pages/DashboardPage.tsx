import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_at_risk_students, get_course_attendance_summary } from '../api-client';
import type { DashboardStats, AtRiskStudentResponse, CourseAttendanceSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudentResponse[]>([]);
  const [courseAttendance, setCourseAttendance] = useState<CourseAttendanceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, r, c] = await Promise.all([
          get_dashboard_stats(),
          get_at_risk_students({ page_size: 5 }),
          get_course_attendance_summary()
        ]);
        setStats(s);
        setAtRisk(r.items);
        setCourseAttendance(c);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>{error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard Overview</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">👥</div>
          <div className="stat-value">{stats?.total_students ?? 0}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">📖</div>
          <div className="stat-value">{stats?.active_courses ?? 0}</div>
          <div className="stat-label">Active Courses</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">📊</div>
          <div className="stat-value">{stats?.overall_attendance_rate?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Overall Attendance</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon danger">⚠️</div>
          <div className="stat-value">{stats?.at_risk_student_count ?? 0}</div>
          <div className="stat-label">At-Risk Students</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon success">✅</div>
          <div className="stat-value">{stats?.todays_attendance_recorded ?? 0}</div>
          <div className="stat-label">Today's Recorded</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">⏳</div>
          <div className="stat-value">{stats?.todays_attendance_pending ?? 0}</div>
          <div className="stat-label">Today's Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon primary">🎓</div>
          <div className="stat-value">{stats?.active_students ?? 0}</div>
          <div className="stat-label">Active Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">📚</div>
          <div className="stat-value">{stats?.total_courses ?? 0}</div>
          <div className="stat-label">Total Courses</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <h3 className="section-title">⚠️ At-Risk Students</h3>
          {atRisk.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No at-risk students found</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Program</th>
                  <th>Attendance</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {atRisk.map(s => (
                  <tr key={s.student_id}>
                    <td>
                      <div>{s.student_name}</div>
                      <small style={{ color: 'var(--text-secondary)' }}>{s.student_code}</small>
                    </td>
                    <td>{s.program}</td>
                    <td>
                      <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
                        {s.attendance_percentage.toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${s.student_id}`)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <h3 className="section-title">📊 Course Attendance Summary</h3>
          {courseAttendance.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No course data available</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Enrolled</th>
                  <th>Avg. Attendance</th>
                  <th>Sessions</th>
                </tr>
              </thead>
              <tbody>
                {courseAttendance.slice(0, 5).map(c => (
                  <tr key={c.course_id}>
                    <td>
                      <div>{c.course_name}</div>
                      <small style={{ color: 'var(--text-secondary)' }}>{c.course_code}</small>
                    </td>
                    <td>{c.enrolled_count}</td>
                    <td>
                      <span style={{ color: c.average_attendance_rate >= 75 ? 'var(--success)' : 'var(--warning)', fontWeight: 600 }}>
                        {c.average_attendance_rate.toFixed(1)}%
                      </span>
                    </td>
                    <td>{c.total_sessions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}