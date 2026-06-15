import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_agent, get_agent_metrics } from '../api-client';
import type { AgentResponse, AgentMetricsResponse } from '../types';
export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [metrics, setMetrics] = useState<AgentMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [a, m] = await Promise.all([get_agent(id), get_agent_metrics(id)]);
        setAgent(a);
        setMetrics(m);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!agent) return <div className="error">Agent not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{agent.name}</h1>
          <p className="page-subtitle">{agent.description || 'No description'}</p>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Type:</span><span className="tag">{agent.agent_type}</span></div>
          <div className="detail-row"><span>Status:</span><span className={`pill pill-${agent.status}`}>{agent.status}</span></div>
          <div className="detail-row"><span>Autonomy:</span><span>{agent.autonomy_level}</span></div>
          <div className="detail-row"><span>Tasks:</span><span>{agent.current_tasks}/{agent.max_concurrent_tasks}</span></div>
          <div className="detail-row"><span>Completed:</span><span>{agent.total_tasks_completed}</span></div>
          <div className="detail-row"><span>Last Active:</span><span>{agent.last_active_at ? new Date(agent.last_active_at).toLocaleString() : '-'}</span></div>
          <div className="detail-row"><span>Created:</span><span>{new Date(agent.created_at).toLocaleString()}</span></div>
        </div>
        {metrics && (
          <div className="card"><h3>Metrics</h3>
            <div className="detail-row"><span>Tasks Completed:</span><span>{metrics.tasks_completed}</span></div>
            <div className="detail-row"><span>Tasks Failed:</span><span>{metrics.tasks_failed}</span></div>
            <div className="detail-row"><span>Avg Duration:</span><span>{(metrics.avg_task_duration_ms / 1000).toFixed(1)}s</span></div>
            <div className="detail-row"><span>Success Rate:</span><span>{(metrics.success_rate * 100).toFixed(0)}%</span></div>
          </div>
        )}
      </div>
    </>
  );
}