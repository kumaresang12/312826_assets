import { useState, useEffect } from 'react';
import { get_dashboard_metrics } from '../api-client';
import type { DashboardMetrics } from '../types';

export function MetricsPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_metrics();
      setMetrics(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return <div className="error-message">Error: {error}</div>;
  }

  if (!metrics) {
    return <div className="empty-state">No metrics available</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics</h1>
        <button onClick={loadMetrics} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{metrics.overall_completion_rate.toFixed(1)}%</div>
          <div className="stat-label">Overall Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{metrics.total_enrollments}</div>
          <div className="stat-label">Total Enrollments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{metrics.completed_enrollments}</div>
          <div className="stat-label">Completed Enrollments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value overdue-text">{metrics.overdue_enrollments}</div>
          <div className="stat-label">Overdue Enrollments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value overdue-text">{metrics.at_risk_employees}</div>
          <div className="stat-label">At Risk Employees</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">By Course</h3>
          </div>
          <div className="card-body">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Rate</th>
                  <th>Total</th>
                  <th>Completed</th>
                  <th>Overdue</th>
                </tr>
              </thead>
              <tbody>
                {metrics.by_course.map(course => (
                  <tr key={course.course_code}>
                    <td>{course.course_name}</td>
                    <td>{course.completion_rate.toFixed(1)}%</td>
                    <td>{course.total}</td>
                    <td>{course.completed}</td>
                    <td className={course.overdue > 0 ? 'overdue-text' : ''}>{course.overdue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">By Department</h3>
          </div>
          <div className="card-body">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Rate</th>
                  <th>Total</th>
                  <th>Completed</th>
                  <th>Overdue</th>
                </tr>
              </thead>
              <tbody>
                {metrics.by_department.map(dept => (
                  <tr key={dept.department}>
                    <td>{dept.department}</td>
                    <td>{dept.completion_rate.toFixed(1)}%</td>
                    <td>{dept.total}</td>
                    <td>{dept.completed}</td>
                    <td className={dept.overdue > 0 ? 'overdue-text' : ''}>{dept.overdue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}