import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_dashboard_summary(date);
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [date]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!summary) return null;
  const attendanceRate = typeof summary.attendance_rate === 'number' ? (summary.attendance_rate * 100).toFixed(1) : '0.0';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-value">{summary.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-value">{summary.total_classes}</div>
          <div className="stat-label">Total Classes</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/attendance?date=${date}`)}>
          <div className="stat-value">{attendanceRate}%</div>
          <div className="stat-label">Attendance Rate</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-value">{summary.classes_marked_today}</div>
          <div className="stat-label">Classes Marked Today</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Today's Breakdown</h3>
        <div className="stats-grid">
          <div>
            <span className="pill pill-green" style={{ marginRight: '0.5rem' }}>Present</span>
            <strong>{summary.present_count}</strong>
          </div>
          <div>
            <span className="pill pill-red" style={{ marginRight: '0.5rem' }}>Absent</span>
            <strong>{summary.absent_count}</strong>
          </div>
          <div>
            <span className="pill pill-yellow" style={{ marginRight: '0.5rem' }}>Late</span>
            <strong>{summary.late_count}</strong>
          </div>
          <div>
            <span className="pill pill-blue" style={{ marginRight: '0.5rem' }}>Excused</span>
            <strong>{summary.excused_count}</strong>
          </div>
        </div>
        <div style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>
          {summary.unmarked_classes} classes still unmarked
        </div>
      </div>
    </div>
  );
}