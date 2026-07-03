import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleRefresh = () => {
    loadStats();
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error loading dashboard: {error}</p>
          <button onClick={handleRefresh} className="btn btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button onClick={handleRefresh} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div 
          className="stat-card"
          onClick={() => navigate('/employees?status=active')}
        >
          <div className="stat-label">Active Employees</div>
          <div className="stat-value">{stats.active_employees}</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/employees?status=pending')}
        >
          <div className="stat-label">Pending Onboarding</div>
          <div className="stat-value">{stats.pending_onboarding}</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/tasks?status=overdue')}
        >
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats.overdue_tasks}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Completed This Month</div>
          <div className="stat-value">{stats.completed_this_month}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Avg. Completion Days</div>
          <div className="stat-value">{stats.avg_completion_days.toFixed(1)}</div>
        </div>
      </div>

      {stats.recent_hires.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Hires</h3>
          </div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Role</th>
                    <th>Hire Date</th>
                    <th>Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent_hires.map((employee) => (
                    <tr key={employee.id}>
                      <td>{employee.first_name} {employee.last_name}</td>
                      <td>{employee.department}</td>
                      <td>{employee.role}</td>
                      <td>{new Date(employee.hire_date).toLocaleDateString()}</td>
                      <td>
                        <div className="progress-bar">
                          <div 
                            className="progress-fill"
                            style={{ width: `${employee.onboarding_progress}%` }}
                          />
                        </div>
                        <span className="text-xs">{employee.onboarding_progress}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}