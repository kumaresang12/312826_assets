import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_dashboard_summary, list_classes } from '../api-client';
import type { DashboardSummaryResponse, ClassResponse, DashboardParams } from '../types';
function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DashboardParams>({
    date: searchParams.get('date') || new Date().toISOString().split('T')[0],
    class_id: searchParams.get('class_id') || undefined
  });
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const res = await list_classes({ page_size: 100 });
        setClasses(res.items);
      } catch (e) { setToast((e as Error).message); }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    const loadSummary = async () => {
      setLoading(true);
      try {
        const res = await get_dashboard_summary(filters);
        setSummary(res);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    loadSummary();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input
            type="date"
            className="input"
            value={filters.date || ''}
            onChange={e => setFilters({ ...filters, date: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="select"
            value={filters.class_id || ''}
            onChange={e => setFilters({ ...filters, class_id: e.target.value || undefined })}
          >
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : summary ? (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{summary.total_students}</div>
              <div className="stat-label">Total Students</div>
            </div>
            <div className="stat-card success">
              <div className="stat-value">{summary.total_present}</div>
              <div className="stat-label">Present</div>
            </div>
            <div className="stat-card danger">
              <div className="stat-value">{summary.total_absent}</div>
              <div className="stat-label">Absent</div>
            </div>
            <div className="stat-card warning">
              <div className="stat-value">{summary.total_late}</div>
              <div className="stat-label">Late</div>
            </div>
            <div className="stat-card info">
              <div className="stat-value">{summary.total_excused}</div>
              <div className="stat-label">Excused</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{summary.attendance_rate.toFixed(1)}%</div>
              <div className="stat-label">Attendance Rate</div>
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Classes Overview</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
              {summary.classes_summary.map(cls => (
                <div
                  key={cls.class_id}
                  className="class-card"
                  onClick={() => navigate(`/roster?class_id=${cls.class_id}`)}
                >
                  <div className="class-card-header">
                    <div>
                      <div className="class-card-name">{cls.class_name}</div>
                      <div className="class-card-code">{cls.class_code}</div>
                    </div>
                    <span className="pill pill-active">{cls.attendance_rate.toFixed(0)}%</span>
                  </div>
                  <div className="class-card-stats">
                    <div className="class-stat">
                      <div className="class-stat-value" style={{ color: 'var(--success)' }}>{cls.present}</div>
                      <div className="class-stat-label">Present</div>
                    </div>
                    <div className="class-stat">
                      <div className="class-stat-value" style={{ color: 'var(--danger)' }}>{cls.absent}</div>
                      <div className="class-stat-label">Absent</div>
                    </div>
                    <div className="class-stat">
                      <div className="class-stat-value" style={{ color: 'var(--warning)' }}>{cls.late}</div>
                      <div className="class-stat-label">Late</div>
                    </div>
                    <div className="class-stat">
                      <div className="class-stat-value">{cls.total_students}</div>
                      <div className="class-stat-label">Total</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Activity</h3>
            </div>
            {summary.recent_activity.length === 0 ? (
              <div className="empty-state">No recent activity</div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Student</th>
                      <th>Class</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recent_activity.slice(0, 10).map(record => (
                      <tr
                        key={record.id}
                        className="clickable-row"
                        onClick={() => navigate(`/records?student_id=${record.student_id}`)}
                      >
                        <td>{formatTime(record.check_in_time)}</td>
                        <td>{record.student_name}</td>
                        <td>{record.class_name}</td>
                        <td><span className={`pill pill-${record.status}`}>{record.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}
export default DashboardPage;