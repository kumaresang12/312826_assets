import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_attendance_trends, get_at_risk_students } from '../api-client';
import type { DashboardStats, AttendanceTrendsResponse, AtRiskStudent } from '../types';
const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [trends, setTrends] = useState<AttendanceTrendsResponse | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudent[]>([]);
  const [period, setPeriod] = useState<'week' | 'month' | 'semester'>('month');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, trendsData, atRiskData] = await Promise.all([
        get_dashboard_stats(),
        get_attendance_trends({ period }),
        get_at_risk_students({})
      ]);
      setStats(statsData);
      setTrends(trendsData);
      setAtRisk(atRiskData.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [period]);
  const formatRate = (rate: number) => `${(rate * 100).toFixed(1)}%`;
  if (loading && !stats) {
    return (
      <div>
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{ width: '48px', height: '48px', borderRadius: '10px', marginBottom: '16px' }}></div>
              <div className="loading-skeleton" style={{ width: '60%', height: '32px', marginBottom: '8px' }}></div>
              <div className="loading-skeleton" style={{ width: '40%', height: '16px' }}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of student records and attendance</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon primary">👨‍🎓</div>
          <div className="stat-value">{stats?.total_students ?? 0}</div>
          <div className="stat-label">Total Students</div>
          <div className="stat-change positive">{stats?.active_students ?? 0} active</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses?status=active')}>
          <div className="stat-icon success">📚</div>
          <div className="stat-value">{stats?.active_courses ?? 0}</div>
          <div className="stat-label">Active Courses</div>
          <div className="stat-change">{stats?.total_courses ?? 0} total</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/departments')}>
          <div className="stat-icon warning">🏢</div>
          <div className="stat-value">{stats?.total_departments ?? 0}</div>
          <div className="stat-label">Departments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?academic_standing=warning')}>
          <div className="stat-icon error">⚠️</div>
          <div className="stat-value">{stats?.at_risk_students_count ?? 0}</div>
          <div className="stat-label">At-Risk Students</div>
          <div className="stat-change negative">Below 75% attendance</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">Attendance Overview</h3>
            <select className="input" value={period} onChange={e => setPeriod(e.target.value as 'week' | 'month' | 'semester')}>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="semester">This Semester</option>
            </select>
          </div>
          {stats?.todays_attendance && (
            <div className="chart-placeholder">
              <div className="chart-bar-row">
                <span className="chart-bar-label">Present</span>
                <div className="chart-bar present" style={{ width: `${Math.min(stats.todays_attendance.present * 2, 100)}%` }}></div>
                <span style={{ marginLeft: '8px', fontSize: '14px' }}>{stats.todays_attendance.present}</span>
              </div>
              <div className="chart-bar-row">
                <span className="chart-bar-label">Absent</span>
                <div className="chart-bar absent" style={{ width: `${Math.min(stats.todays_attendance.absent * 5, 100)}%` }}></div>
                <span style={{ marginLeft: '8px', fontSize: '14px' }}>{stats.todays_attendance.absent}</span>
              </div>
              <div className="chart-bar-row">
                <span className="chart-bar-label">Late</span>
                <div className="chart-bar late" style={{ width: `${Math.min(stats.todays_attendance.late * 5, 100)}%` }}></div>
                <span style={{ marginLeft: '8px', fontSize: '14px' }}>{stats.todays_attendance.late}</span>
              </div>
              <div className="chart-bar-row">
                <span className="chart-bar-label">Excused</span>
                <div className="chart-bar excused" style={{ width: `${Math.min(stats.todays_attendance.excused * 5, 100)}%` }}></div>
                <span style={{ marginLeft: '8px', fontSize: '14px' }}>{stats.todays_attendance.excused}</span>
              </div>
            </div>
          )}
          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Overall Attendance Rate</span>
            <span className={`attendance-rate ${(stats?.overall_attendance_rate ?? 0) >= 0.9 ? 'high' : (stats?.overall_attendance_rate ?? 0) >= 0.75 ? 'medium' : 'low'}`}>
              {formatRate(stats?.overall_attendance_rate ?? 0)}
            </span>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">At-Risk Students</h3>
          </div>
          {atRisk.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>No at-risk students 🎉</p>
          ) : (
            <div className="at-risk-list">
              {atRisk.slice(0, 5).map(student => (
                <div key={student.student_id} className="at-risk-item" onClick={() => navigate(`/students/${student.student_id}`)}>
                  <div className="at-risk-info">
                    <span className="at-risk-name">{student.full_name}</span>
                    <span className="at-risk-course">{student.course_name}</span>
                  </div>
                  <span className="at-risk-rate">{formatRate(student.attendance_rate)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {trends && trends.data_points.length > 0 && (
        <div className="chart-container" style={{ marginTop: '24px' }}>
          <h3 className="chart-title">Attendance Trends - {trends.period}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '12px', marginTop: '16px' }}>
            {trends.data_points.slice(-7).map((dp, i) => (
              <div key={i} style={{ background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>{dp.date}</div>
                <div style={{ fontSize: '18px', fontWeight: '600', color: 'var(--success)' }}>{(dp.present_rate * 100).toFixed(0)}%</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
export default DashboardPage;