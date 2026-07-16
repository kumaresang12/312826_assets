import { useState, useEffect } from 'react';
import { get_admin_dashboard } from '../api-client';
import type { AdminDashboard } from '../types';

export default function AdminPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const dashboardData = await get_admin_dashboard();
        setData(dashboardData);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Error</h1>
        <p className="page-subtitle">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Administrator Dashboard</h1>
        <p className="page-subtitle">School overview and statistics.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{data.stats.total_students}</span>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card">
          <span className="stat-value">{data.stats.total_teachers}</span>
          <div className="stat-label">Total Teachers</div>
        </div>
        <div className="stat-card">
          <span className="stat-value">{data.stats.total_classes}</span>
          <div className="stat-label">Total Classes</div>
        </div>
        <div className="stat-card">
          <span className="stat-value">{(data.stats.attendance_rate_today * 100).toFixed(1)}%</span>
          <div className="stat-label">Attendance Rate Today</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Today's Attendance Summary</h2>
        </div>
        {data.attendance_summary.length > 0 ? (
          <table className="table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Late</th>
                <th>Excused</th>
              </tr>
            </thead>
            <tbody>
              {data.attendance_summary.map((summary) => (
                <tr key={summary.class_id}>
                  <td>{summary.class_name}</td>
                  <td>
                    <span className="status-pill status-present">
                      {summary.present_count}
                    </span>
                  </td>
                  <td>
                    <span className="status-pill status-absent">
                      {summary.absent_count}
                    </span>
                  </td>
                  <td>
                    <span className="status-pill status-late">
                      {summary.late_count}
                    </span>
                  </td>
                  <td>
                    <span className="status-pill status-excused">
                      {summary.excused_count}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <p>No attendance data for today.</p>
          </div>
        )}
      </div>
    </div>
  );
}