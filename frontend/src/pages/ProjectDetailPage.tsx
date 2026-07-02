import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project, delete_project, list_agents } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';
import type { ProjectResponse, ProjectUpdateRequest, AgentResponse, ProjectStatus } from '../types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProjectUpdateRequest>({});

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [proj, agentRes] = await Promise.all([
          get_project(id),
          list_agents({ page_size: 100 })
        ]);
        setProject(proj);
        setAgents(agentRes.items.filter(a => a.project_id === id));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!project) return;
    setForm({ name: project.name, description: project.description || '', status: project.status });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!id || !form.name) { setToast('Name is required'); return; }
    try {
      const updated = await update_project(id, form);
      setProject(updated);
      setShowModal(false);
      setToast('Project updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      setToast('Project deleted');
      navigate('/projects');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (s: ProjectStatus) => {
    const map: Record<ProjectStatus, string> = { active: 'pill-green', completed: 'pill-blue', archived: 'pill-gray' };
    return <span className={`pill ${map[s]}`}>{s}</span>;
  };

  if (loading) return <div className="card">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!project) return <div className="card">Project not found</div>;

  return (
    <div className="detail-page">
      <a className="back-link" onClick={() => navigate('/projects')} style={{ cursor: 'pointer' }}>← Back to Projects</a>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="detail-name">{project.name}</h1>
            <p className="detail-desc">{project.description || 'No description'}</p>
            <div style={{ marginTop: '0.75rem' }}>{getStatusPill(project.status)}</div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
        <div className="detail-meta">
          <div className="meta-item">
            <div className="meta-label">Agents</div>
            <div className="meta-value">{project.agent_count}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Created</div>
            <div className="meta-value">{new Date(project.created_at).toLocaleDateString()}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Updated</div>
            <div className="meta-value">{new Date(project.updated_at).toLocaleDateString()}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Project Agents</h2>
        {agents.length === 0 ? (
          <div className="empty-state">
            <p>No agents in this project.</p>
            <button className="btn btn-primary" onClick={() => navigate('/agents/create')}>Create Agent</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {agents.map(agent => (
              <div key={agent.id} style={{ padding: '1rem', background: '#f8fafc', borderRadius: 'var(--radius)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate(`/agents/create?agent_id=${agent.id}`)}>
                <div>
                  <strong>{agent.name}</strong>
                  <span style={{ marginLeft: '0.75rem' }} className={`pill ${agent.status === 'published' ? 'pill-green' : agent.status === 'draft' ? 'pill-gray' : 'pill-yellow'}`}>{agent.status}</span>
                </div>
                <span style={{ color: 'var(--text-muted)' }}>→</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}