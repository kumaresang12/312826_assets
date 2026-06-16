import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_chronic_absences, get_attendance_trend, list_classes } from '../api-client';
import type { DashboardStats, ChronicAbsenceRecord, AttendanceTrendPoint, ClassResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chronic, setChronic] = useState<ChronicAbsenceRecord[]>([]);
  const [trend, setTrend] = useState<AttendanceTrendPoint[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [classId, setClassId] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const chronicRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const data = await list_classes({ page_size: 100 });
        setClasses(data.items);
      } catch (e) { setToast((e as Error).message); }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    loadData();
  }, [date, classId]);
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, chronicData, trendData] = await Promise.all([
        get_dashboard_stats(date, classId || undefined),
        get_chronic_absences({ page_size: 20 }),
        get_attendance_trend({
          start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          end_date: date,
          granularity: 'daily',
          class_id: classId || undefined
        })
      ]);
      setStats(statsData);
      setChronic(chronicData.items);
      setTrend(trendData.data_points);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const chronicColumns: Column<ChronicAbsenceRecord>[] = [
    { key: 'student_number', header: 'Student ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'absent_days', header: 'Absent Days' },
    { key: 'total_days', header: 'Total Days' },
    { key: 'absence_rate', header: 'Rate', render: v => `${(Number(v) * 100).toFixed(1)}%` },
    { key: 'has_accommodation', header: 'Accom.', render: v => v ? <span className="badge badge-iep">Yes</span> : '-' },
    { key: 'student_id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${row.student_id}`)}>View</button>
    )}
  ];
  const maxRate = Math.max(...trend.map(t => t.attendance_rate), 1);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of attendance and student statistics</p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <input
            type="date"
            className="input"
            value={date}
            onChange={e => setDate(e.target.value)}
          />
          <select className="input" value={classId} onChange={e => setClassId(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
          </select>
          <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
        </div>
      </div>
      {loading ? (
        <div className="stats-grid">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 140 }} />)}
        </div>
      ) : stats && (
        <>
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/students')}>
              <div className="stat-icon blue">👨‍🎓</div>
              <div className="stat-value">{stats.total_students}</div>
              <div className="stat-label">Total Students</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/classes')}>
              <div className="stat-icon purple">📚</div>
              <div className="stat-value">{stats.total_classes}</div>
              <div className="stat-label">Total Classes</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green">✅</div>
              <div className="stat-value">{stats.present_today}</div>
              <div className="stat-label">Present Today</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon red">❌</div>
              <div className="stat-value">{stats.absent_today}</div>
              <div className="stat-label">Absent Today</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon yellow">⏰</div>
              <div className="stat-value">{stats.late_today}</div>
              <div className="stat-label">Late Today</div>
            </div>
            <div className="stat-card" onClick={() => chronicRef.current?.scrollIntoView({ behavior: 'smooth' })}>
              <div className="stat-icon red">⚠️</div>
              <div className="stat-value">{stats.chronic_absence_count}</div>
              <div className="stat-label">Chronic Absences</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Daily Attendance Rate</h3>
              </div>
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ fontSize: '64px', fontWeight: 700, background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-green))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  {(stats.daily_attendance_rate * 100).toFixed(1)}%
                </div>
                <div style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
                  {stats.attendance_taken_today} of {stats.attendance_taken_today + stats.attendance_pending_today} classes recorded
                </div>
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Attendance Trend (30 Days)</h3>
              </div>
              <div className="chart-container">
                {trend.map((point, idx) => (
                  <div
                    key={idx}
                    className="chart-bar"
                    style={{ height: `${(point.attendance_rate / maxRate) * 100}%` }}
                    title={`${point.date}: ${(point.attendance_rate * 100).toFixed(1)}%`}
                  />
                ))}
              </div>
              <div className="chart-labels">
                {trend.length > 0 && (
                  <>
                    <span>{trend[0]?.date}</span>
                    <span>{trend[trend.length - 1]?.date}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="card" style={{ marginBottom: '32px' }}>
            <div className="card-header">
              <h3 className="card-title">Quick Stats</h3>
            </div>
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Attendance Pending</span>
                <span className="info-value">{stats.attendance_pending_today} classes</span>
              </div>
              <div className="info-item">
                <span className="info-label">Students with Accommodations</span>
                <span className="info-value">{stats.students_with_accommodations}</span>
              </div>
            </div>
          </div>
        </>
      )}
      <div ref={chronicRef}>
        <div className="card-header" style={{ marginBottom: '16px' }}>
          <h3 className="card-title">⚠️ Chronic Absence Alerts</h3>
        </div>
        <DataTable
          data={chronic}
          columns={chronicColumns}
          loading={loading}
          emptyMessage="No chronic absences detected."
        />
      </div>
      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}