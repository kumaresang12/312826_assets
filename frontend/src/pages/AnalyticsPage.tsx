import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_department, get_department_analytics } from '../api-client';
import type { Department, DepartmentAnalytics } from '../types';
export default function AnalyticsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dept, setDept] = useState<Department | null>(null);
  const [analytics, setAnalytics] = useState<DepartmentAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [d, a] = await Promise.all([get_department(id), get_department_analytics(id, { start_date: startDate || undefined, end_date: endDate || undefined })]);
        setDept(d);
        setAnalytics(a);
      } catch (e) { setToast((e as Error).message); }
      setLoading(false);
    };
    load();
  }, [id, startDate, endDate]);
  if (loading) return <div className="page-content"><div className="skeleton" style={{height:400}} /></div>;
  if (!dept) return <div className="page-content"><p>Department not found.</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/departments')}>&larr; Back to Departments</button>
          <h1 className="page-title">{dept.name}</h1>
          <p className="page-subtitle">{dept.code} • {dept.is_active ? 'Active' : 'Inactive'}</p>
        </div>
        <div style={{display:'flex',gap:12}}>
          <button className="btn btn-secondary" onClick={() => navigate(`/courses?department_id=${dept.id}`)}>View Courses</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/students?department_id=${dept.id}`)}>View Students</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Start Date</label><input type="date" className="input" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
        <div className="filter-group"><label className="filter-label">End Date</label><input type="date" className="input" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
      </div>
      {analytics && (
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-card-icon primary"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg></div><div className="stat-value">{analytics.total_students}</div><div className="stat-label">Total Students</div></div>
          <div className="stat-card"><div className="stat-card-icon info"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg></div><div className="stat-value">{analytics.total_courses}</div><div className="stat-label">Total Courses</div></div>
          <div className="stat-card"><div className="stat-card-icon success"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg></div><div className="stat-value">{analytics.average_attendance_rate.toFixed(1)}%</div><div className="stat-label">Avg Attendance</div></div>
          <div className="stat-card"><div className="stat-card-icon error"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg></div><div className="stat-value">{analytics.at_risk_student_count}</div><div className="stat-label">At-Risk Students</div></div>
          <div className="stat-card"><div className="stat-card-icon warning"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg></div><div className="stat-value">{analytics.total_faculty}</div><div className="stat-label">Total Faculty</div></div>
          <div className="stat-card"><div className="stat-card-icon error"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg></div><div className="stat-value">{analytics.chronic_absenteeism_rate.toFixed(1)}%</div><div className="stat-label">Chronic Absenteeism</div></div>
        </div>
      )}
      <div className="card"><div className="card-header"><h3 className="card-title">Department Details</h3></div><div className="card-body">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{dept.description || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(dept.created_at).toLocaleDateString()}</div></div>
        </div>
      </div></div>
      {toast && <div className="toast toast-error" onClick={() => setToast(null)}><span className="toast-message">{toast}</span></div>}
    </div>
  );
}