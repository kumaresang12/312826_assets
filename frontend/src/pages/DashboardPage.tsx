import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_analytics_dashboard, get_departments } from '../api-client';
import type { AnalyticsDashboard, AnalyticsDashboardParams, Department } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsDashboard | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filters, setFilters] = useState<AnalyticsDashboardParams>({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
    loadDepartments();
  }, []);

  useEffect(() => {
    if (analytics) {
      loadDashboard();
    }
  }, [filters]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await get_analytics_dashboard(filters);
      setAnalytics(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const data = await get_departments();
      setDepartments(data);
    } catch (error) {
      console.error('Failed to load departments:', error);
    }
  };

  const handleRefresh = () => {
    loadDashboard();
  };

  const handleStatClick = (type: string) => {
    switch (type) {
      case 'total':
        navigate('/appointment-requests');
        break;
      case 'pending':
        navigate('/appointment-requests?status=PENDING');
        break;
      case 'confirmed':
        navigate('/appointments?status=SCHEDULED');
        break;
      case 'rejected':
        navigate('/appointment-requests?status=REJECTED');
        break;
    }
  };

  if (loading && !analytics) {
    return (
      <div className="loading">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Analytics Dashboard</h1>
        <p className="page-description">Overview of appointment requests and confirmations</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
          <button onClick={handleRefresh} className="btn btn-secondary btn-sm">
            Refresh
          </button>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">From Date</label>
              <input
                type="date"
                className="input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">To Date</label>
              <input
                type="date"
                className="input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Department</label>
              <select
                className="select"
                value={filters.department_id || ''}
                onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}
              >
                <option value="">All Departments</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {analytics && (
        <>
          <div className="stats-grid">
            <div className="stat-card" onClick={() => handleStatClick('total')}>
              <div className="stat-value">{analytics.total_requests}</div>
              <div className="stat-label">Total Requests</div>
            </div>
            <div className="stat-card" onClick={() => handleStatClick('pending')}>
              <div className="stat-value">{analytics.pending_requests}</div>
              <div className="stat-label">Pending Requests</div>
            </div>
            <div className="stat-card" onClick={() => handleStatClick('confirmed')}>
              <div className="stat-value">{analytics.confirmed_appointments}</div>
              <div className="stat-label">Confirmed Appointments</div>
            </div>
            <div className="stat-card" onClick={() => handleStatClick('rejected')}>
              <div className="stat-value">{analytics.rejected_requests}</div>
              <div className="stat-label">Rejected Requests</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{(analytics.completion_rate * 100).toFixed(1)}%</div>
              <div className="stat-label">Completion Rate</div>
            </div>
            {analytics.average_processing_hours !== undefined && (
              <div className="stat-card">
                <div className="stat-value">{analytics.average_processing_hours.toFixed(1)}h</div>
                <div className="stat-label">Avg Processing Time</div>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Department Statistics</h2>
            </div>
            <div className="card-content">
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Department</th>
                      <th>Total Requests</th>
                      <th>Pending</th>
                      <th>Confirmed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.department_stats.map((stat, index) => (
                      <tr key={index}>
                        <td>{stat.department_name}</td>
                        <td>{stat.total_requests}</td>
                        <td>{stat.pending_count}</td>
                        <td>{stat.confirmed_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className="toast error">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}