import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_at_risk_students } from '../api-client';
import type { DashboardStats, AtRiskStudent } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, atRiskData] = await Promise.all([
        get_dashboard_stats(),
        get_at_risk_students(80),
      ]);
      setStats(statsData);
      setAtRisk(atRiskData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  const getGradePillClass = (grade: string) => {
    const classes: Record<string, string> = {
      freshman: 'light-blue',
      sophomore: 'teal',
      junior: 'purple',
      senior: 'indigo',
    };
    return classes[grade] || 'gray';
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="error">{error}</div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadData} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon blue">👨‍🎓</div>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats?.total_students ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon green">✓</div>
          <div className="stat-label">Active Students</div>
          <div className="stat-value">{stats?.active_students ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses?status=active')}>
          <div className="stat-icon blue">📚</div>
          <div className="stat-label">Active Courses</div>
          <div className="stat-value">{stats?.active_courses ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon red">⚠️</div>
          <div className="stat-label">At Risk Students</div>
          <div className="stat-value">{stats?.at_risk_student_count ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">📅</div>
          <div className="stat-label">Today's Attendance</div>
          <div className="stat-value">{stats?.today_attendance_rate?.toFixed(1) ?? 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">📈</div>
          <div className="stat-label">Week Attendance</div>
          <div className="stat-value">{stats?.week_attendance_rate?.toFixed(1) ?? 0}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses')}>
          <div className="stat-icon blue">📖</div>
          <div className="stat-label">Total Courses</div>
          <div className="stat-value">{stats?.total_courses ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">📝</div>
          <div className="stat-label">Total Enrollments</div>
          <div className="stat-value">{stats?.total_enrollments ?? 0}</div>
        </div>
      </div>
      <div className="card at-risk-list">
        <div className="section-header">
          <h2 className="section-title">At-Risk Students (Below 80% Attendance)</h2>
        </div>
        {atRisk.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🎉</div>
            <div className="empty-text">No at-risk students found</div>
          </div>
        ) : (
          atRisk.map((student) => (
            <div
              key={student.student_id}
              className="at-risk-item"
              onClick={() => navigate(`/students/${student.student_id}`)}
            >
              <div>
                <div className="at-risk-name">{student.student_name}</div>
                <div className="at-risk-info">
                  {student.student_number} • <span className={`pill ${getGradePillClass(student.grade_level)}`}>{student.grade_level}</span> • {student.absences_count} absences
                </div>
              </div>
              <div className="at-risk-percentage">{student.attendance_percentage.toFixed(1)}%</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}