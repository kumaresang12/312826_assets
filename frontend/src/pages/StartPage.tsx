import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_agent, update_agent, start_agent, stop_agent } from '../api-client';
import { AgentResponse, AgentUpdate, AGENT_TYPE_OPTIONS, AgentType } from '../types';
export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<AgentUpdate>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  useEffect(() => { if (id) loadAgent(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadAgent = async () => {
    setLoading(true);
    try { const data = await get_agent(id!); setAgent(data); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleUpdate = async () => {
    if (!agent) return;
    try {
      await update_agent(agent.id, form);
      setShowModal(false);
      setToast({ message: 'Agent updated successfully', type: 'success' });
      loadAgent();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleStart = async () => {
    if (!agent) return;
    setActionLoading(true);
    try { await start_agent(agent.id); setToast({ message: 'Agent started', type: 'success' }); loadAgent(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(false); }
  };
  const handleStop = async () => {
    if (!agent) return;
    setActionLoading(true);
    try { await stop_agent(agent.id); setToast({ message: 'Agent stopped', type: 'success' }); loadAgent(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(false); }
  };
  const openEdit = () => {
    if (!agent) return;
    setForm({ name: agent.name, description: agent.description || '', configuration: agent.configuration, capabilities: agent.capabilities, max_concurrent_tasks: agent.max_concurrent_tasks });
    setShowModal(true);
  };
  if (loading) return <div className="card"><div className="skeleton skeleton-row" /><div className="skeleton skeleton-row" /><div className="skeleton skeleton-row" /></div>;
  if (!agent) return <div className="empty-state"><div className="empty-state-title">Agent not found</div></div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back to Agents</button>
      <div className="page-header">
        <div>
          <h1 className="page-title">{agent.name}</h1>
          <p className="page-subtitle">{agent.description || 'No description'}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {agent.status === 'offline' || agent.status === 'idle' ? (
            <button className="btn btn-primary" onClick={handleStart} disabled={actionLoading}>{actionLoading ? 'Starting...' : '▶️ Start'}</button>
          ) : (
            <button className="btn btn-secondary" onClick={handleStop} disabled={actionLoading}>{actionLoading ? 'Stopping...' : '⏹️ Stop'}</button>
          )}
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="detail-section">
            <h3 className="detail-section-title">General Information</h3>
            <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '12px' }}>{agent.id}</span></div>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="tag">{agent.agent_type}</span></span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`status-pill status-${agent.status}`}>{agent.status}</span></span></div>
            <div className="detail-row"><span className="detail-label">Max Concurrent Tasks</span><span className="detail-value">{agent.max_concurrent_tasks}</span></div>
            <div className="detail-row"><span className="detail-label">Current Task Count</span><span className="detail-value">{agent.current_task_count}</span></div>
            <div className="detail-row"><span className="detail-label">Last Active</span><span className="detail-value">{agent.last_active_at ? new Date(agent.last_active_at).toLocaleString() : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(agent.created_at).toLocaleString()}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section">
            <h3 className="detail-section-title">Capabilities</h3>
            <div className="tags-container">{agent.capabilities.length > 0 ? agent.capabilities.map((c, i) => <span key={i} className="tag">{c}</span>) : <span style={{ color: 'var(--text-muted)' }}>No capabilities defined</span>}</div>
          </div>
          <div className="detail-section" style={{ marginTop: '24px' }}>
            <h3 className="detail-section-title">Configuration</h3>
            <div className="json-viewer">{JSON.stringify(agent.configuration, null, 2)}</div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Agent</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Configuration (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(form.configuration || {}, null, 2)} onChange={(e) => { try { setForm({ ...form, configuration: JSON.parse(e.target.value) }); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Capabilities (comma-separated)</label><input className="form-input" value={(form.capabilities || []).join(', ')} onChange={(e) => setForm({ ...form, capabilities: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} /></div>
              <div className="form-group"><label className="form-label">Max Concurrent Tasks</label><input className="form-input" type="number" min="1" max="100" value={form.max_concurrent_tasks || 5} onChange={(e) => setForm({ ...form, max_concurrent_tasks: Number(e.target.value) })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}