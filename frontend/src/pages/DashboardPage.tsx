import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_at_risk_employees } from '../api-client';
import type { DashboardStats, AtRiskEmployee } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, atRiskData] = await Promise.all([
        get_dashboard_stats(),
        get_at_risk_employees({ page_size: 10 })
      ]);
      setStats(statsData);
      setAtRisk(atRiskData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const getDaysClass = (days: number) => {
    if (days > 7) return 'days-green';
    if (days >= 3) return 'days-yellow';
    return 'days-red';
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card info" onClick={() => navigate('/employees?status=in_progress')}>
          <div className="stat-value">{stats.total_active_onboardings}</div>
          <div className="stat-label">Active Onboardings</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/employees')}>
          <div className="stat-value">{stats.starting_this_week}</div>
          <div className="stat-label">Starting This Week</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/employees?status=blocked')}>
          <div className="stat-value">{stats.blocked_employees}</div>
          <div className="stat-label">Blocked Employees</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/tasks?status=overdue')}>
          <div className="stat-value">{stats.overdue_tasks}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.gate1_pending}</div>
          <div className="stat-label">Gate 1 Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.gate2_pending}</div>
          <div className="stat-label">Gate 2 Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.documents_pending_review}</div>
          <div className="stat-label">Docs Pending Review</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{stats.completion_rate.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
      </div>
      <div className="card">
        <h2 className="card-title">At-Risk Employees</h2>
        {atRisk.length === 0 ? (
          <div className="empty-state">No at-risk employees.</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Start Date</th>
                  <th>Days Left</th>
                  <th>Risk Reason</th>
                  <th>Current Gate</th>
                  <th>Blocked Tasks</th>
                </tr>
              </thead>
              <tbody>
                {atRisk.map(emp => (
                  <tr key={emp.id} className="at-risk-row clickable-row" onClick={() => navigate(`/employees/${emp.id}`)}>
                    <td><strong>{emp.full_name}</strong><br /><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{emp.employee_number}</span></td>
                    <td><span className={`pill pill-${emp.department}`}>{emp.department}</span></td>
                    <td>{emp.start_date}</td>
                    <td><span className={getDaysClass(emp.days_until_start)}>{emp.days_until_start} days</span></td>
                    <td>{emp.risk_reason}</td>
                    <td>Gate {emp.current_gate}</td>
                    <td>{emp.blocked_tasks_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}