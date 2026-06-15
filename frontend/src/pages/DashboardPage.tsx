import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_attendance_trend, list_courses } from '../api-client';
import type { DashboardStats, AttendanceTrendDataPoint, CourseResponse } from '../types';
function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [trend, setTrend] = useState<AttendanceTrendDataPoint[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [courseId, setCourseId] = useState('');
  useEffect(() => {
    const load = async () => {
      try {
        const [coursesRes] = await Promise.all([list_courses({ page_size: 100 })]);
        setCourses(coursesRes.items);
      } catch (e) { setError((e as Error).message); }
    };
    load();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = { date_from: dateFrom, date_to: dateTo, course_id: courseId || undefined };
        const [statsRes, trendRes] = await Promise.all([
          get_dashboard_stats(params),
          get_attendance_trend({ ...params, date_from: dateFrom, date_to: dateTo })
        ]);
        setStats(statsRes);
        setTrend(trendRes.data_points || []);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [dateFrom, dateTo, courseId]);
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  return (
    <div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">From</label>
          <input type="date" className="form-input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">To</label>
          <input type="date" className="form-input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Course</label>
          <select className="form-select" value={courseId} onChange={e => setCourseId(e.target.value)}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : stats && (
        <>
          <div className="stats-grid">
            <div className="card stat-card card-clickable" onClick={() => navigate('/students')}>
              <div className="stat-value">{stats.total_students}</div>
              <div className="stat-label">Total Students</div>
              <div className="stat-icon">👥</div>
            </div>
            <div className="card stat-card card-clickable" onClick={() => navigate('/courses?status=active')}>
              <div className="stat-value">{stats.active_courses}</div>
              <div className="stat-label">Active Courses</div>
              <div className="stat-icon">📚</div>
            </div>
            <div className="card stat-card card-clickable" onClick={() => navigate(`/attendance?date_from=${new Date().toISOString().split('T')[0]}&date_to=${new Date().toISOString().split('T')[0]}`)}>
              <div className="stat-value">{stats.today_attendance_count}</div>
              <div className="stat-label">Today's Attendance</div>
              <div className="stat-icon">✅</div>
            </div>
            <div className="card stat-card card-clickable" onClick={() => navigate('/leave-requests?status=pending')}>
              <div className="stat-value">{stats.pending_leave_requests}</div>
              <div className="stat-label">Pending Leaves</div>
              <div className="stat-icon">📝</div>
            </div>
          </div>
          <div className="stats-grid">
            <div className="card stat-card">
              <div className="stat-value">{(stats.today_attendance_rate * 100).toFixed(1)}%</div>
              <div className="stat-label">Today's Rate</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value">{(stats.weekly_attendance_rate * 100).toFixed(1)}%</div>
              <div className="stat-label">Weekly Rate</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value">{(stats.monthly_attendance_rate * 100).toFixed(1)}%</div>
              <div className="stat-label">Monthly Rate</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value">{stats.active_students}</div>
              <div className="stat-label">Active Students</div>
            </div>
          </div>
          <div className="card" style={{ marginBottom: '24px' }}>
            <h3 style={{ marginBottom: '16px' }}>Attendance by Status</h3>
            <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
              <div><span className="pill pill-green">Present</span> <strong style={{ marginLeft: '8px' }}>{stats.attendance_by_status?.present || 0}</strong></div>
              <div><span className="pill pill-red">Absent</span> <strong style={{ marginLeft: '8px' }}>{stats.attendance_by_status?.absent || 0}</strong></div>
              <div><span className="pill pill-yellow">Late</span> <strong style={{ marginLeft: '8px' }}>{stats.attendance_by_status?.late || 0}</strong></div>
              <div><span className="pill pill-blue">Excused</span> <strong style={{ marginLeft: '8px' }}>{stats.attendance_by_status?.excused || 0}</strong></div>
            </div>
          </div>
          {trend.length > 0 && (
            <div className="chart-container">
              <h3 className="chart-title">Attendance Trend</h3>
              <div className="chart-bars">
                {trend.slice(-14).map((dp, i) => (
                  <div key={i} className="chart-bar" style={{ height: `${Math.max(4, (dp.attendance_rate || 0) * 200)}px` }}>
                    <span className="chart-bar-label">{dp.date.slice(5)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
export default DashboardPage;