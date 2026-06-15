import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_chronic_absentees, list_tasks } from '../api-client';
import type { DashboardStats, ChronicAbsenteeResponse, TaskResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chronicAbsentees, setChronicAbsentees] = useState<ChronicAbsenteeResponse[]>([]);
  const [pendingTasks, setPendingTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, c, t] = await Promise.all([
          get_dashboard_stats(),
          get_chronic_absentees({ page_size: 5 }),
          list_tasks({ status: 'pending', page_size: 5 })
        ]);
        setStats(s);
        setChronicAbsentees(c.items);
        setPendingTasks(t.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--color-danger)' }}>{error}</p></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of today's attendance and alerts</p>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-card-header">
            <div className="stat-icon blue">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={24} height={24}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            </div>
          </div>
          <div className="stat-value">{stats.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance/history?status=present')}>
          <div className="stat-card-header">
            <div className="stat-icon green">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={24} height={24}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            </div>
          </div>
          <div className="stat-value">{stats.present_count}</div>
          <div className="stat-label">Present Today</div>
          <div className="stat-change positive">↑ {stats.attendance_rate.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance/history?status=absent')}>
          <div className="stat-card-header">
            <div className="stat-icon red">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={24} height={24}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </div>
          </div>
          <div className="stat-value">{stats.absent_count}</div>
          <div className="stat-label">Absent Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?chronic_absentee=true')}>
          <div className="stat-card-header">
            <div className="stat-icon orange">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={24} height={24}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
          </div>
          <div className="stat-value">{stats.chronic_absentee_count}</div>
          <div className="stat-label">Chronic Absentees</div>
        </div>
      </div>
      <div className="quick-actions">
        <button className="btn btn-primary" onClick={() => navigate('/attendance')}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={18} height={18}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
          Mark Attendance
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/students')}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={18} height={18}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
          Add Student
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/reports')}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={18} height={18}><path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          Generate Report
        </button>
      </div>
      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance by Grade</h3>
          </div>
          <div className="chart-placeholder">
            {stats.attendance_by_grade.length > 0 ? (
              <div style={{ width: '100%', padding: 20 }}>
                {stats.attendance_by_grade.map((g) => (
                  <div key={g.grade_name} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <span style={{ width: 80, fontSize: 13 }}>{g.grade_name}</span>
                    <div style={{ flex: 1, background: 'var(--color-bg-secondary)', borderRadius: 4, height: 24, overflow: 'hidden' }}>
                      <div style={{ width: `${g.attendance_rate}%`, height: '100%', background: 'linear-gradient(90deg, var(--color-success), var(--color-accent))', borderRadius: 4, transition: 'width 0.5s' }}></div>
                    </div>
                    <span style={{ width: 50, fontSize: 13, textAlign: 'right' }}>{g.attendance_rate.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <span>No data available</span>
            )}
          </div>
        </div>
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <h3 className="card-title">Chronic Absentees</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/students?chronic_absentee=true')}>View All</button>
            </div>
            {chronicAbsentees.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>No chronic absentees found.</p>
            ) : (
              chronicAbsentees.map((s) => (
                <div className="list-item" key={s.student_id} onClick={() => navigate(`/students/${s.student_id}/attendance`)} style={{ cursor: 'pointer' }}>
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: 2 }}>{s.student_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{s.grade_name} - {s.section_name}</div>
                  </div>
                  <span className="pill pill-absent">{s.absence_percentage.toFixed(1)}% absent</span>
                </div>
              ))
            )}
          </div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Pending Tasks</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/tasks')}>View All</button>
            </div>
            {pendingTasks.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>No pending tasks.</p>
            ) : (
              pendingTasks.map((t) => (
                <div className="list-item" key={t.id} onClick={() => navigate(`/tasks/${t.id}`)} style={{ cursor: 'pointer' }}>
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: 2 }}>{t.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{t.due_date ? `Due: ${t.due_date}` : 'No due date'}</div>
                  </div>
                  <span className={`pill pill-${t.priority}`}>{t.priority}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}