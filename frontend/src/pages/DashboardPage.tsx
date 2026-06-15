import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_overview, get_at_risk_students } from '../api-client';
import type { DashboardOverviewResponse, AtRiskStudentListResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudentListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [ov, ar] = await Promise.all([
          get_dashboard_overview({ date_range: 'this_week' }),
          get_at_risk_students({ page_size: 5 })
        ]);
        setOverview(ov);
        setAtRisk(ar);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading-container"><div className="loading-spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--color-danger)' }}>{error}</p></div>;
  if (!overview) return null;
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of attendance and student metrics</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">🎓</div>
          <div className="stat-value">{overview.total_students.toLocaleString()}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📚</div>
          <div className="stat-value">{overview.total_courses.toLocaleString()}</div>
          <div className="stat-label">Total Courses</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-value">{overview.overall_attendance_rate.toFixed(1)}%</div>
          <div className="stat-label">Attendance Rate</div>
          <div className={`stat-trend ${overview.attendance_rate_trend >= 0 ? 'up' : 'down'}`}>
            {overview.attendance_rate_trend >= 0 ? '↑' : '↓'} {Math.abs(overview.attendance_rate_trend).toFixed(1)}%
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⚠️</div>
          <div className="stat-value">{overview.at_risk_students_count}</div>
          <div className="stat-label">At-Risk Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📅</div>
          <div className="stat-value">{overview.active_sessions_today}</div>
          <div className="stat-label">Sessions Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📝</div>
          <div className="stat-value">{overview.pending_attendance_submissions}</div>
          <div className="stat-label">Pending Submissions</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📉</div>
          <div className="stat-value">{overview.chronic_absenteeism_rate.toFixed(1)}%</div>
          <div className="stat-label">Chronic Absenteeism</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔄</div>
          <div className="stat-value" style={{ textTransform: 'capitalize' }}>{overview.recent_sync_status}</div>
          <div className="stat-label">Sync Status</div>
        </div>
      </div>
      {atRisk && atRisk.items.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">At-Risk Students</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/dashboard/at-risk-students')}>View All</button>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Attendance Rate</th>
                  <th>Absences</th>
                  <th>At Risk Since</th>
                </tr>
              </thead>
              <tbody>
                {atRisk.items.map(item => (
                  <tr key={item.student.id} onClick={() => navigate(`/students/${item.student.id}`)} style={{ cursor: 'pointer' }}>
                    <td>
                      <div className="user-cell">
                        <div className="avatar">{item.student.first_name[0]}{item.student.last_name[0]}</div>
                        <div className="user-info">
                          <div className="user-name">{item.student.full_name}</div>
                          <div className="user-email">{item.student.student_id_number}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge badge-danger">{item.attendance_rate.toFixed(1)}%</span></td>
                    <td>{item.absences_count}</td>
                    <td>{new Date(item.at_risk_since).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}