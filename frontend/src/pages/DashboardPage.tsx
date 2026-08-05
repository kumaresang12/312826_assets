import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_metrics, get_courses } from '../api-client';
import type { DashboardMetrics, DashboardParams, CourseResponse } from '../types';

export function DashboardPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [filters, setFilters] = useState<DashboardParams>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_metrics(filters);
      setMetrics(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    try {
      const data = await get_courses();
      setCourses(data.courses);
    } catch (e) {
      console.error('Failed to load courses:', e);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, [filters]);

  useEffect(() => {
    loadCourses();
  }, []);

  const handleFilterChange = (key: keyof DashboardParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleOverdueClick = () => {
    navigate('/enrollments?completion_status=overdue');
  };

  const handleAtRiskClick = () => {
    navigate('/enrollments');
  };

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
        <h1 className="page-title">Dashboard</h1>
        <button onClick={loadMetrics} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-control"
            placeholder="Filter by department"
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Course</label>
          <select
            className="form-control"
            value={filters.course_id || ''}
            onChange={(e) => handleFilterChange('course_id', e.target.value)}
          >
            <option value="">All courses</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>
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
        <div className="stat-card" onClick={handleOverdueClick}>
          <div className="stat-value overdue-text">{metrics.overdue_enrollments}</div>
          <div className="stat-label">Overdue Enrollments</div>
        </div>
        <div className="stat-card" onClick={handleAtRiskClick}>
          <div className="stat-value overdue-text">{metrics.at_risk_employees}</div>
          <div className="stat-label">At Risk Employees</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Completion by Course</h3>
        </div>
        <div className="card-body">
          {metrics.by_course.length === 0 ? (
            <div className="empty-state">No course data available</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Completion Rate</th>
                  <th>Total</th>
                  <th>Completed</th>
                  <th>Overdue</th>
                </tr>
              </thead>
              <tbody>
                {metrics.by_course.map(course => (
                  <tr key={course.course_code}>
                    <td>{course.course_code}</td>
                    <td>{course.course_name}</td>
                    <td>{course.completion_rate.toFixed(1)}%</td>
                    <td>{course.total}</td>
                    <td>{course.completed}</td>
                    <td className={course.overdue > 0 ? 'overdue-text' : ''}>{course.overdue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Completion by Department</h3>
        </div>
        <div className="card-body">
          {metrics.by_department.length === 0 ? (
            <div className="empty-state">No department data available</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Completion Rate</th>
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
          )}
        </div>
      </div>
    </div>
  );
}