import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_at_risk_students } from '../api-client';
import type { DashboardStats, AtRiskStudent } from '../types';
import DataTable, { Column } from '../components/DataTable';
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
        get_at_risk_students({ page_size: 10 })
      ]);
      setStats(statsData);
      setAtRisk(atRiskData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  const columns: Column<AtRiskStudent>[] = [
    { key: 'student_id', header: 'ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'program', header: 'Program' },
    { key: 'attendance_percentage', header: 'Attendance %', render: (v) => (
      <span className={`pill ${Number(v) < 75 ? 'red' : 'green'}`}>
        {Number(v).toFixed(1)}%
      </span>
    )},
    { key: 'classes_attended', header: 'Attended' },
    { key: 'total_classes', header: 'Total Classes' }
  ];
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--accent-danger)' }}>Error: {error}</p></div>;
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
        <div className="stat-card blue">
          <div className="stat-icon">👨‍🎓</div>
          <p className="stat-label">Total Students</p>
          <p className="stat-value">{stats?.total_students ?? 0}</p>
        </div>
        <div className="stat-card green">
          <div className="stat-icon">✓</div>
          <p className="stat-label">Active Students</p>
          <p className="stat-value">{stats?.active_students ?? 0}</p>
        </div>
        <div className="stat-card cyan">
          <div className="stat-icon">📚</div>
          <p className="stat-label">Active Courses</p>
          <p className="stat-value">{stats?.active_courses ?? 0}</p>
        </div>
        <div className="stat-card orange">
          <div className="stat-icon">📈</div>
          <p className="stat-label">Attendance Rate</p>
          <p className="stat-value">{(stats?.overall_attendance_rate ?? 0).toFixed(1)}%</p>
        </div>
      </div>
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="stat-card red" style={{ cursor: 'pointer' }} onClick={() => navigate('/students?status=active')}>
          <div className="stat-icon">⚠️</div>
          <p className="stat-label">At-Risk Students</p>
          <p className="stat-value">{stats?.at_risk_student_count ?? 0}</p>
          <p className="stat-change" style={{ color: 'var(--text-muted)' }}>Click to view</p>
        </div>
        <div className="stat-card blue">
          <div className="stat-icon">📅</div>
          <p className="stat-label">Today's Records</p>
          <p className="stat-value">{stats?.todays_attendance_count ?? 0}</p>
        </div>
        <div className="stat-card green">
          <div className="stat-icon">📊</div>
          <p className="stat-label">Total Courses</p>
          <p className="stat-value">{stats?.total_courses ?? 0}</p>
        </div>
      </div>
      {stats?.attendance_by_status && (
        <div className="card" style={{ marginBottom: 28 }}>
          <h3 className="section-title">Attendance Breakdown</h3>
          <div className="attendance-breakdown">
            <div className="breakdown-item">
              <span className="breakdown-dot present"></span>
              <span className="breakdown-label">Present:</span>
              <span className="breakdown-value">{stats.attendance_by_status.present}</span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-dot absent"></span>
              <span className="breakdown-label">Absent:</span>
              <span className="breakdown-value">{stats.attendance_by_status.absent}</span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-dot late"></span>
              <span className="breakdown-label">Late:</span>
              <span className="breakdown-value">{stats.attendance_by_status.late}</span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-dot excused"></span>
              <span className="breakdown-label">Excused:</span>
              <span className="breakdown-value">{stats.attendance_by_status.excused}</span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-dot sick"></span>
              <span className="breakdown-label">Sick:</span>
              <span className="breakdown-value">{stats.attendance_by_status.sick}</span>
            </div>
          </div>
        </div>
      )}
      <div className="card">
        <h3 className="section-title">At-Risk Students (Below 75% Attendance)</h3>
        <DataTable
          data={atRisk}
          columns={columns}
          onRowClick={(row) => navigate(`/students/${row.id}`)}
          rowClassName={(row) => row.attendance_percentage < 75 ? 'at-risk-row' : ''}
          emptyMessage="No at-risk students found"
        />
      </div>
    </div>
  );
}