import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_overview, get_at_risk_students, get_attendance_trends } from '../api-client';
import type { DashboardOverviewResponse, AtRiskStudentResponse, AttendanceTrendsResponse, TrendPeriod } from '../types';
import { TREND_PERIOD_OPTIONS } from '../types';
function DashboardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudentResponse[]>([]);
  const [trends, setTrends] = useState<AttendanceTrendsResponse | null>(null);
  const [trendPeriod, setTrendPeriod] = useState<TrendPeriod>('weekly');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [ov, ar, tr] = await Promise.all([
        get_dashboard_overview(),
        get_at_risk_students({ threshold: 75, page_size: 5 }),
        get_attendance_trends({ period: trendPeriod })
      ]);
      setOverview(ov);
      setAtRisk(ar.items);
      setTrends(tr);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [trendPeriod]);
  const loadTrends = async (period: TrendPeriod) => {
    setTrendPeriod(period);
  };
  const today = new Date().toISOString().split('T')[0];
  if (loading && !overview) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }
  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Error loading dashboard</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard Overview</h1>
          <p className="page-subtitle">Real-time insights into student attendance and performance</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stat-grid">
        <div className="stat-card primary" onClick={() => navigate('/students')}>
          <div className="stat-icon primary">👥</div>
          <div className="stat-value">{overview?.total_students ?? 0}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/students?attendance_below=75')}>
          <div className="stat-icon danger">⚠️</div>
          <div className="stat-value">{overview?.at_risk_student_count ?? 0}</div>
          <div className="stat-label">At-Risk Students</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/courses')}>
          <div className="stat-icon info">📚</div>
          <div className="stat-value">{overview?.total_courses ?? 0}</div>
          <div className="stat-label">Active Courses</div>
        </div>
        <div className="stat-card success" onClick={() => navigate(`/attendance?date=${today}`)}>
          <div className="stat-icon success">✅</div>
          <div className="stat-value">{overview?.todays_present_count ?? 0}/{overview?.todays_attendance_count ?? 0}</div>
          <div className="stat-label">Today's Attendance</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Overall Attendance Rate</h3>
          </div>
          <div className="card-body">
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: '64px', fontWeight: '700', color: 'var(--success)' }}>
                {overview?.overall_attendance_rate?.toFixed(1) ?? 0}%
              </div>
              <div style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Average across all courses</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginTop: '16px' }}>
              {overview?.attendance_by_status && Object.entries(overview.attendance_by_status).map(([status, count]) => (
                <div key={status} style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '20px', fontWeight: '600' }}>{count}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{status}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">Attendance Trends</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              {TREND_PERIOD_OPTIONS.map(p => (
                <button
                  key={p}
                  className={`btn btn-sm ${trendPeriod === p ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => loadTrends(p)}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
          </div>
          {trends && trends.data_points.length > 0 ? (
            <div className="trend-bars">
              {trends.data_points.slice(-14).map((dp, i) => {
                const maxRate = Math.max(...trends.data_points.map(d => d.attendance_rate), 1);
                const height = (dp.attendance_rate / maxRate) * 180;
                return (
                  <div
                    key={i}
                    className="trend-bar"
                    style={{ height: `${height}px` }}
                    title={`${dp.date}: ${dp.attendance_rate.toFixed(1)}%`}
                  >
                    <span className="trend-bar-label">{dp.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
              No trend data available
            </div>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">At-Risk Students</h3>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate('/students?attendance_below=75')}>View All</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {atRisk.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
              No at-risk students found
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Program</th>
                  <th>Attendance</th>
                  <th>Absences</th>
                  <th>Risk Level</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {atRisk.map(s => (
                  <tr key={s.id}>
                    <td>{s.student_number}</td>
                    <td>{s.first_name} {s.last_name}</td>
                    <td>{s.program || '-'}</td>
                    <td>{s.attendance_percentage.toFixed(1)}%</td>
                    <td>{s.total_absences}</td>
                    <td><span className={`pill ${s.risk_level}`}>{s.risk_level}</span></td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${s.id}`)}>View</button>
                    </td>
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
export default DashboardPage;