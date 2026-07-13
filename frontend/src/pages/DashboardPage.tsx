import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_pipelines, get_executions, get_deployments } from '../api-client';
import type { PipelineListResponse, ExecutionListResponse, DeploymentListResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    pipelines: 0,
    executions: 0,
    deployments: 0
  });
  const [recentExecutions, setRecentExecutions] = useState<ExecutionListResponse['items']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [pipelinesRes, executionsRes, deploymentsRes] = await Promise.all([
          get_pipelines({ page_size: 1 }),
          get_executions({ page_size: 5 }),
          get_deployments({ page_size: 1 })
        ]);
        
        setStats({
          pipelines: pipelinesRes.total,
          executions: executionsRes.total,
          deployments: deploymentsRes.total
        });
        
        setRecentExecutions(executionsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-content">
        <div className="error">{error}</div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/pipelines')}>
          <div className="stat-label">Total Pipelines</div>
          <div className="stat-value">{stats.pipelines}</div>
        </div>
        
        <div className="card stat-card" onClick={() => navigate('/executions')}>
          <div className="stat-label">Total Executions</div>
          <div className="stat-value">{stats.executions}</div>
        </div>
        
        <div className="card stat-card" onClick={() => navigate('/deployments')}>
          <div className="stat-label">Total Deployments</div>
          <div className="stat-value">{stats.deployments}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Executions</h2>
        </div>
        <div className="card-content">
          {recentExecutions.length === 0 ? (
            <div className="empty-state">No recent executions</div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Execution</th>
                    <th>Status</th>
                    <th>Trigger</th>
                    <th>Started</th>
                  </tr>
                </thead>
                <tbody>
                  {recentExecutions.map((execution) => (
                    <tr 
                      key={execution.id} 
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/executions/${execution.id}`)}
                    >
                      <td>{execution.execution_number}</td>
                      <td>
                        <span className={`status-pill status-${execution.status}`}>
                          {execution.status}
                        </span>
                      </td>
                      <td>{execution.trigger}</td>
                      <td>{new Date(execution.started_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}