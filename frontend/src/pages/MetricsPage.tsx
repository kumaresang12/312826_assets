import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_agent, get_agent_metrics, update_agent, delete_agent } from '../api-client';
import type { AgentResponse, AgentMetricsResponse, AgentUpdate } from '../types';
import { AUTONOMY_LEVEL_OPTIONS, AGENT_STATUS_OPTIONS } from '../types';
export default function MetricsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [metrics, setMetrics] = useState<AgentMetricsResponse | null>(null);
  const [timeRange, setTimeRange] = useState('24h');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AgentUpdate>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [a, m] = await Promise.all([get_agent(id), get_agent_metrics(id, timeRange)]);
        setAgent(a);
        setMetrics(m);
        setForm({ name: a.name, description: a.description || '', autonomy_level: a.autonomy_level, max_concurrent_tasks: a.max_concurrent_tasks, status: a.status === 'active' || a.status === 'inactive' ? a.status : undefined });
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id, timeRange]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_agent(id, form);
      setToast('Agent updated');
      setModalOpen(false);
      const a = await get_agent(id);
      setAgent(a);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this agent?')) return;
    try {
      await delete_agent(id);
      setToast('Agent deleted');
      navigate('/agents');
    } catch (e) { setToast((e as Error).message); }
  };
  if (loading) return <div className="page-content"><div className="skeleton skeleton-title" /><div className="detail-grid">{[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 300 }} />)}</div></div>;
  if (!agent) return <div className="page-content"><div className="card"><div className="card-body">Agent not found</div></div></div>;
  return (
    <>
      <a className="back-link" onClick={() => navigate('/agents')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Back to Agents
      </a>
      <div className="page-header">
        <div>
          <h1 className="page-title">{agent.name}</h1>
          <p className="page-subtitle">{agent.description || 'No description'}</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => setModalOpen(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-header">Agent Details</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{agent.id}</span></div>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="tag">{agent.agent_type}</span></span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${agent.status}`}>{agent.status}</span></span></div>
            <div className="detail-row"><span className="detail-label">Autonomy Level</span><span className="detail-value">{agent.autonomy_level}</span></div>
            <div className="detail-row"><span className="detail-label">Tasks</span><span className="detail-value">{agent.current_tasks}/{agent.max_concurrent_tasks}</span></div>
            <div className="detail-row"><span className="detail-label">Total Completed</span><span className="detail-value">{agent.total_tasks_completed}</span></div>
            <div className="detail-row"><span className="detail-label">Last Active</span><span className="detail-value">{agent.last_active_at ? new Date(agent.last_active_at).toLocaleString() : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(agent.created_at).toLocaleString()}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Performance Metrics</span>
            <select className="filter-input" style={{ width: 'auto' }} value={timeRange} onChange={e => setTimeRange(e.target.value)}>
              <option value="1h">Last Hour</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>
          <div className="detail-section-body">
            {metrics && (
              <>
                <div className="detail-row"><span className="detail-label">Tasks Completed</span><span className="detail-value">{metrics.tasks_completed}</span></div>
                <div className="detail-row"><span className="detail-label">Tasks Failed</span><span className="detail-value">{metrics.tasks_failed}</span></div>
                <div className="detail-row"><span className="detail-label">Success Rate</span><span className="detail-value">{(metrics.success_rate * 100).toFixed(1)}%</span></div>
                <div className="detail-row"><span className="detail-label">Avg Task Duration</span><span className="detail-value">{metrics.avg_task_duration_ms.toFixed(0)}ms</span></div>
                <div className="detail-row"><span className="detail-label">Messages Sent</span><span className="detail-value">{metrics.messages_sent}</span></div>
                <div className="detail-row"><span className="detail-label">Messages Received</span><span className="detail-value">{metrics.messages_received}</span></div>
                <div className="detail-row"><span className="detail-label">CPU Usage</span><span className="detail-value">{(metrics.cpu_usage_avg * 100).toFixed(1)}%</span></div>
                <div className="detail-row"><span className="detail-label">Memory Usage</span><span className="detail-value">{(metrics.memory_usage_avg * 100).toFixed(1)}%</span></div>
              </>
            )}
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Capabilities</div>
          <div className="detail-section-body">
            <div className="tags">{agent.capabilities.length > 0 ? agent.capabilities.map(c => <span key={c} className="tag">{c}</span>) : <span className="detail-label">No capabilities defined</span>}</div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Agent</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Autonomy</label><select className="form-select" value={form.autonomy_level || ''} onChange={e => setForm(f => ({ ...f, autonomy_level: e.target.value as AgentUpdate['autonomy_level'] }))}>{AUTONOMY_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as AgentUpdate['status'] }))}>{AGENT_STATUS_OPTIONS.filter(s => s === 'active' || s === 'inactive').map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Max Concurrent Tasks</label><input className="form-input" type="number" min="1" max="100" value={form.max_concurrent_tasks || ''} onChange={e => setForm(f => ({ ...f, max_concurrent_tasks: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}