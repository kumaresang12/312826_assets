import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_metrics } from '../api-client';
import type { DashboardMetrics } from '../types';
export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    loadMetrics();
    const interval = setInterval(loadMetrics, 300000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadMetrics = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_metrics();
      setMetrics(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  if (loading && !metrics) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="button button-secondary" onClick={loadMetrics}>🔄 Refresh</button>
      </div>
      {metrics && (
        <>
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/students')}>
              <div className="stat-card-label">Total Students</div>
              <div className="stat-card-value">{metrics.total_students}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Active Students</div>
              <div className="stat-card-value">{metrics.active_students}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Overall Attendance</div>
              <div className="stat-card-value">{metrics.overall_attendance_rate.toFixed(2)}%</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/analytics')}>
              <div className="stat-card-label">At-Risk Students</div>
              <div className="stat-card-value">{metrics.at_risk_count}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Total Courses</div>
              <div className="stat-card-value">{metrics.total_courses}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Attendance Today</div>
              <div className="stat-card-value">{metrics.attendance_today}</div>
            </div>
          </div>
          {metrics.recent_alerts.length > 0 && (
            <div className="card">
              <h2 className="card-title">Recent Alerts</h2>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Attendance Rate</th>
                      <th>Created At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.recent_alerts.map((alert, idx) => (
                      <tr key={idx}>
                        <td>{alert.student_name}</td>
                        <td className={alert.attendance_rate < 75 ? 'attendance-rate-low' : 'attendance-rate-medium'}>
                          {alert.attendance_rate.toFixed(2)}%
                        </td>
                        <td>{new Date(alert.created_at).toLocaleString()}</td>
                        <td>
                          <button className="icon-button" onClick={() => navigate(`/students`)} title="View">👁️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          <div className="toast-message">{toast}</div>
        </div>
      )}
    </div>
  );
}