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
      const [statsData, atRiskData] = await Promise.all([get_dashboard_stats(), get_at_risk_students({ page_size: 10 })]);
      setStats(statsData);
      setAtRisk(atRiskData.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  const scrollToAtRisk = () => {
    document.getElementById('at-risk-section')?.scrollIntoView({ behavior: 'smooth' });
  };
  const columns: Column<AtRiskStudent>[] = [
    { key: 'student_number', header: 'ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program', render: v => v || '-' },
    { key: 'attendance_percentage', header: 'Attendance', render: v => {
      const pct = v as number;
      const cls = pct >= 75 ? 'warning' : 'danger';
      return <span className={`attendance-badge ${cls}`}>{pct.toFixed(1)}%</span>;
    }},
    { key: 'classes_missed', header: 'Missed' },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--color-danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of student records and attendance</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh
        </button>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses?status=active')}>
          <div className="stat-label">Active Courses</div>
          <div className="stat-value">{stats.active_courses}</div>
        </div>
        <div className="stat-card" onClick={scrollToAtRisk}>
          <div className="stat-label">At Risk Students</div>
          <div className="stat-value danger">{stats.at_risk_student_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Attendance</div>
          <div className={`stat-value ${stats.overall_attendance_rate >= 90 ? 'success' : stats.overall_attendance_rate >= 75 ? 'warning' : 'danger'}`}>
            {stats.overall_attendance_rate.toFixed(1)}%
          </div>
        </div>
      </div>
      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-label">Active Students</div>
          <div className="stat-value success">{stats.active_students}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Courses</div>
          <div className="stat-value">{stats.total_courses}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today's Attendance</div>
          <div className="stat-value success">{stats.todays_attendance_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today's Absences</div>
          <div className="stat-value danger">{stats.todays_absent_count}</div>
        </div>
      </div>
      <div className="card" id="at-risk-section" style={{ marginTop: '32px' }}>
        <h2 className="section-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          At-Risk Students (Attendance below 75%)
        </h2>
        <DataTable data={atRisk} columns={columns} keyExtractor={r => r.student_id} onRowClick={r => navigate(`/students/${r.student_id}`)} />
      </div>
    </div>
  );
}