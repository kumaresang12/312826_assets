import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_at_risk_students, list_departments } from '../api-client';
import type { DashboardStats, AtRiskStudent, Department } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudent[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [s, ar, d] = await Promise.all([
        get_dashboard_stats({ department_id: deptFilter || undefined, date: dateFilter || undefined }),
        get_at_risk_students({ department_id: deptFilter || undefined, page_size: 5 }),
        list_departments({ page_size: 100 })
      ]);
      setStats(s);
      setAtRisk(ar.items);
      setDepartments(d.items);
    } catch (e) { setToast((e as Error).message); }
    setLoading(false);
  };
  useEffect(() => { loadData(); }, [deptFilter, dateFilter]);
  const statCards = stats ? [
    { label: 'Total Students', value: stats.total_students, icon: 'primary', path: '/students' },
    { label: 'At-Risk Students', value: stats.at_risk_students, icon: 'error', path: '/students?is_at_risk=true' },
    { label: 'Active Courses', value: stats.active_courses, icon: 'info', path: '/courses?status=active' },
    { label: 'Pending Sessions', value: stats.pending_sessions, icon: 'warning', path: '/attendance?status=open' },
    { label: 'Today Attendance', value: `${stats.today_attendance_rate.toFixed(1)}%`, icon: 'success', path: '' },
    { label: 'Week Attendance', value: `${stats.week_attendance_rate.toFixed(1)}%`, icon: 'success', path: '' },
  ] : [];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of student attendance and system metrics</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Refresh
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select className="input" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" className="input" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
        </div>
      </div>
      {loading ? (
        <div className="stats-grid">
          {[1,2,3,4,5,6].map(i => <div key={i} className="stat-card"><div className="skeleton" style={{height:120}} /></div>)}
        </div>
      ) : (
        <div className="stats-grid">
          {statCards.map((card, i) => (
            <div key={i} className="stat-card" onClick={() => card.path && navigate(card.path)}>
              <div className={`stat-card-icon ${card.icon}`}>
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
              </div>
              <div className="stat-value">{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          ))}
        </div>
      )}
      <div className="card" style={{marginTop:24}}>
        <div className="card-header">
          <h3 className="card-title">At-Risk Students</h3>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate('/students?is_at_risk=true')}>View All</button>
        </div>
        <div className="card-body" style={{padding:0}}>
          {atRisk.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No at-risk students</div>
              <p className="empty-state-desc">All students are meeting attendance requirements.</p>
            </div>
          ) : (
            <table className="data-table">
              <thead><tr><th>Student</th><th>Attendance Rate</th><th>Absences</th><th>Risk Level</th></tr></thead>
              <tbody>
                {atRisk.map(s => (
                  <tr key={s.student_id} onClick={() => navigate(`/students/${s.student_id}`)}>
                    <td className="table-cell-primary">{s.first_name} {s.last_name}</td>
                    <td>{s.attendance_rate.toFixed(1)}%</td>
                    <td>{s.total_absences}</td>
                    <td><span className={`pill pill-${s.risk_level}`}>{s.risk_level}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {toast && (
        <div className={`toast toast-error`} onClick={() => setToast(null)}>
          <span className="toast-icon"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></span>
          <span className="toast-message">{toast}</span>
        </div>
      )}
    </div>
  );
}