import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_at_risk_students } from '../api-client';
import type { DashboardStatsResponse, AtRiskStudentResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [threshold, setThreshold] = useState(75);
  const [toast, setToast] = useState<string | null>(null);
  const atRiskRef = useRef<HTMLDivElement>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, atRiskData] = await Promise.all([
        get_dashboard_stats(),
        get_at_risk_students({ threshold, page_size: 100 })
      ]);
      setStats(statsData);
      setAtRisk(atRiskData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [threshold]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const scrollToAtRisk = () => { atRiskRef.current?.scrollIntoView({ behavior: 'smooth' }); };
  const columns: Column<AtRiskStudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'program', header: 'Program', render: v => v || '-' },
    { key: 'attendance_percentage', header: 'Attendance %', render: v => <span className="attendance-pct bad">{Number(v).toFixed(1)}%</span> },
    { key: 'classes_attended', header: 'Attended' },
    { key: 'total_classes', header: 'Total' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
          {loading ? 'Loading...' : '↻ Refresh'}
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats?.total_students ?? '-'}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/students?status=active')}>
          <div className="stat-label">Active Students</div>
          <div className="stat-value">{stats?.active_students ?? '-'}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses')}>
          <div className="stat-label">Total Courses</div>
          <div className="stat-value">{stats?.total_courses ?? '-'}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/courses?status=active')}>
          <div className="stat-label">Active Courses</div>
          <div className="stat-value">{stats?.active_courses ?? '-'}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Overall Attendance Rate</div>
          <div className="stat-value">{stats ? `${stats.overall_attendance_rate.toFixed(1)}%` : '-'}</div>
        </div>
        <div className="stat-card danger" onClick={scrollToAtRisk}>
          <div className="stat-label">At-Risk Students</div>
          <div className="stat-value">{stats?.at_risk_student_count ?? '-'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today's Attendance</div>
          <div className="stat-value">{stats?.today_attendance_count ?? '-'}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Present Today</div>
          <div className="stat-value">{stats?.today_present_count ?? '-'}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Absent Today</div>
          <div className="stat-value">{stats?.today_absent_count ?? '-'}</div>
        </div>
      </div>
      <div ref={atRiskRef} className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>At-Risk Students (Attendance &lt; {threshold}%)</h2>
          <div className="filter-group">
            <label className="filter-label">Threshold %</label>
            <input type="number" className="filter-input" value={threshold} onChange={e => setThreshold(Number(e.target.value))} min={0} max={100} style={{ width: '80px' }} />
          </div>
        </div>
        <DataTable<AtRiskStudentResponse>
          data={atRisk}
          columns={columns}
          loading={loading}
          emptyMessage="No at-risk students found"
          rowClassName={() => 'at-risk'}
          onRowClick={row => navigate(`/students/${row.id}`)}
        />
      </div>
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}