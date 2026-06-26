import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, list_components } from '../api-client';
import type { DashboardSummary, ComponentResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentComponents, setRecentComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [summaryData, componentsData] = await Promise.all([
          get_dashboard_summary(),
          list_components({ page_size: 5, sort_by: 'created_at', order: 'desc' })
        ]);
        setSummary(summaryData);
        setRecentComponents(componentsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'pending': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'testing': return 'pill pill-yellow';
      case 'completed': return 'pill pill-green';
      default: return 'pill pill-gray';
    }
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p className="text-danger">{error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{summary.completed_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value warning">{summary.in_progress_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=todo')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value danger">{summary.overdue_tasks}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{summary.total_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Tasks</div>
          <div className="stat-value success">{summary.completed_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{summary.avg_test_coverage?.toFixed(1) || 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Metrics on Target</div>
          <div className="stat-value">{summary.metrics_meeting_targets}/{summary.total_metrics}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Recent Components</div>
        <div className="card-body" style={{ padding: 0 }}>
          {recentComponents.length === 0 ? (
            <div className="empty-state">
              <p>No components yet</p>
              <button className="btn btn-primary" onClick={() => navigate('/components')}>Add Component</button>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {recentComponents.map(comp => (
                  <tr key={comp.id} className="clickable-row" onClick={() => navigate(`/components/${comp.id}`)}>
                    <td>{comp.name}</td>
                    <td><span className={getStatusPillClass(comp.status)}>{comp.status.replace('_', ' ')}</span></td>
                    <td><span className={`priority-badge priority-${comp.priority}`}>{comp.priority}</span></td>
                    <td>{comp.completed_task_count}/{comp.task_count} tasks</td>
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