import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_attendance_trends, list_classes } from '../api-client';
import type { AttendanceTrendsResponse, ClassResponse } from '../types';
export default function AttendanceTrendsPage() {
  const navigate = useNavigate();
  const [trends, setTrends] = useState<AttendanceTrendsResponse | null>(null);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [classId, setClassId] = useState('');
  useEffect(() => {
    loadClasses();
  }, []);
  const loadClasses = async () => {
    try {
      const res = await list_classes({ page_size: 100 });
      setClasses(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadTrends = async () => {
    if (!dateFrom || !dateTo) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_attendance_trends(dateFrom, dateTo, classId || undefined);
      setTrends(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Trends</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select value={classId} onChange={e => setClassId(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-primary" onClick={loadTrends}>Load Trends</button>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : trends ? (
          <div>
            <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
              <div className="stat-card">
                <div className="stat-value">{(trends.average_rate * 100).toFixed(1)}%</div>
                <div className="stat-label">Average Attendance Rate</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{trends.daily_rates.length}</div>
                <div className="stat-label">Days Tracked</div>
              </div>
            </div>
            <h3 style={{ marginBottom: '1rem' }}>Daily Breakdown</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Rate</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Late</th>
                    <th>Excused</th>
                  </tr>
                </thead>
                <tbody>
                  {trends.daily_rates.map(day => (
                    <tr key={day.date}>
                      <td>{day.date}</td>
                      <td>{(day.attendance_rate * 100).toFixed(1)}%</td>
                      <td><span className="pill pill-green">{day.present}</span></td>
                      <td><span className="pill pill-red">{day.absent}</span></td>
                      <td><span className="pill pill-yellow">{day.late}</span></td>
                      <td><span className="pill pill-blue">{day.excused}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="empty-state">Select date range and click "Load Trends" to view data</div>
        )}
      </div>
    </div>
  );
}