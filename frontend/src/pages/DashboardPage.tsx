import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_attendance_trends, get_chronic_absenteeism_alerts } from '../api-client';
import type { DashboardStatsResponse, AttendanceTrendsResponse, ChronicAbsenteeismResponse, Period } from '../types';
import { PERIOD_OPTIONS } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [trends, setTrends] = useState<AttendanceTrendsResponse | null>(null);
  const [chronic, setChronic] = useState<ChronicAbsenteeismResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('month');
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, trendsData, chronicData] = await Promise.all([
        get_dashboard_stats(),
        get_attendance_trends({ period }),
        get_chronic_absenteeism_alerts({ page_size: 5 })
      ]);
      setStats(statsData);
      setTrends(trendsData);
      setChronic(chronicData);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [period]);

  const handleRefresh = () => { loadData(); };

  if (loading) {
    return <div className="loading-container"><div className="loading-spinner" /></div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">{stats?.date || 'Today'}</p>
        </div>
        <button className="btn btn-secondary" onClick={handleRefresh}>🔄 Refresh</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon blue">👥</div>
          <div className="stat-value">{stats?.total_students || 0}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-icon green">✓</div>
          <div className="stat-value">{stats?.attendance_today?.attendance_percentage?.toFixed(1) || 0}%</div>
          <div className="stat-label">Today's Attendance</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?chronic_absenteeism=true')}>
          <div className="stat-icon red">⚠️</div>
          <div className="stat-value">{stats?.chronic_absenteeism_count || 0}</div>
          <div className="stat-label">Chronic Absentees</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/notifications?status=pending')}>
          <div className="stat-icon yellow">🔔</div>
          <div className="stat-value">{stats?.pending_notifications || 0}</div>
          <div className="stat-label">Pending Notifications</div>
        </div>
      </div>

      <div className="grid-2 mb-3">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance Trends</h3>
            <select className="form-select" style={{ width: 'auto' }} value={period} onChange={e => setPeriod(e.target.value as Period)}>
              {PERIOD_OPTIONS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>
          </div>
          <div className="card-body">
            <div className="chart-container">
              {trends && (
                <div style={{ display: 'flex', alignItems: 'flex-end', height: '200px', gap: '8px' }}>
                  {trends.data_points.slice(-14).map((dp, i) => (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{
                        width: '100%',
                        height: `${dp.attendance_percentage * 2}px`,
                        background: `linear-gradient(180deg, var(--color-accent-primary), var(--color-accent-secondary))`,
                        borderRadius: '4px 4px 0 0',
                        minHeight: '10px'
                      }} title={`${dp.attendance_percentage.toFixed(1)}%`} />
                      <span className="text-muted text-sm" style={{ fontSize: '10px', marginTop: '4px' }}>{dp.date.slice(5)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="text-center text-muted mt-2">
                Average: {trends?.average_attendance_percentage?.toFixed(1) || 0}%
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today's Breakdown</h3>
          </div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Present</span>
                <span className="detail-value" style={{ color: 'var(--color-success)' }}>{stats?.attendance_today?.present || 0}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Absent</span>
                <span className="detail-value" style={{ color: 'var(--color-error)' }}>{stats?.attendance_today?.absent || 0}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Late</span>
                <span className="detail-value" style={{ color: 'var(--color-warning)' }}>{stats?.attendance_today?.late || 0}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Leave</span>
                <span className="detail-value" style={{ color: 'var(--color-info)' }}>{stats?.attendance_today?.leave || 0}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Not Marked</span>
                <span className="detail-value">{stats?.attendance_today?.not_marked || 0}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Total Classes</span>
                <span className="detail-value">{stats?.total_classes || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Chronic Absenteeism Alerts</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/students?chronic_absenteeism=true')}>View All</button>
          </div>
          <div className="card-body">
            {chronic?.items.length === 0 ? (
              <p className="text-muted text-center">No chronic absenteeism alerts</p>
            ) : (
              <div className="attendance-grid">
                {chronic?.items.map(item => (
                  <div key={item.student_id} className="attendance-row" onClick={() => navigate(`/students/${item.student_id}`)} style={{ cursor: 'pointer' }}>
                    <div>
                      <div className="attendance-student">{item.student_name}</div>
                      <div className="text-muted text-sm">{item.grade_level} - {item.section}</div>
                    </div>
                    <span className="chronic-badge">{item.absence_rate.toFixed(1)}% absent</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Class Attendance Today</h3>
          </div>
          <div className="card-body">
            {stats?.classes_attendance.length === 0 ? (
              <p className="text-muted text-center">No classes with attendance data</p>
            ) : (
              <div className="attendance-grid">
                {stats?.classes_attendance.slice(0, 5).map(cls => (
                  <div key={cls.class_id} className="attendance-row" onClick={() => navigate(`/classes/${cls.class_id}`)} style={{ cursor: 'pointer' }}>
                    <div>
                      <div className="attendance-student">{cls.class_name}</div>
                      <div className="text-muted text-sm">{cls.grade_level} • {cls.student_count} students</div>
                    </div>
                    <span className={`badge ${cls.attendance_percentage >= 90 ? 'badge-green' : cls.attendance_percentage >= 75 ? 'badge-yellow' : 'badge-red'}`}>
                      {cls.attendance_percentage.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}