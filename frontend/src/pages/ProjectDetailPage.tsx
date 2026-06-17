import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project } from '../api-client';
import type { Project, ProjectUpdate } from '../types';
import { PROJECT_STATUS_OPTIONS, FRAMEWORK_OPTIONS } from '../types';

function getStatusPillClass(status: string): string {
  switch (status) {
    case 'active': return 'pill pill-green';
    case 'archived': return 'pill pill-gray';
    case 'draft': return 'pill pill-blue';
    default: return 'pill';
  }
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProjectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_project(id);
        setProject(data);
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
    setForm({
      name: project.name, description: project.description, framework: project.framework,
      node_version: project.node_version, repository_url: project.repository_url,
      build_command: project.build_command, output_directory: project.output_directory, status: project.status
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_project(id, form);
      setProject(updated);
      setModalOpen(false);
      setToast('Project updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>;
  if (!project) return <div className="empty-state"><div className="empty-state-title">Project not found</div></div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{project.name}</h1>
          <span className={getStatusPillClass(project.status)}>{project.status}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Framework</div>
            <div className="detail-value"><span className="pill pill-blue">{project.framework}</span></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Node Version</div>
            <div className="detail-value">v{project.node_version}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Repository URL</div>
            <div className="detail-value"><a href={project.repository_url} target="_blank" rel="noopener noreferrer">{project.repository_url}</a></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Build Command</div>
            <div className="detail-value"><code>{project.build_command}</code></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Output Directory</div>
            <div className="detail-value"><code>{project.output_directory}</code></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(project.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(project.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {project.description && (
          <div className="detail-field" style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{project.description}</div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(prev => ({ ...prev, description: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Framework</label>
                  <select className="form-select" value={form.framework || ''} onChange={e => setForm(prev => ({ ...prev, framework: e.target.value as ProjectUpdate['framework'] }))}>
                    {FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Node Version</label>
                  <input type="text" className="form-input" value={form.node_version || ''} onChange={e => setForm(prev => ({ ...prev, node_version: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Repository URL</label>
                  <input type="url" className="form-input" value={form.repository_url || ''} onChange={e => setForm(prev => ({ ...prev, repository_url: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Build Command</label>
                  <input type="text" className="form-input" value={form.build_command || ''} onChange={e => setForm(prev => ({ ...prev, build_command: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Output Directory</label>
                  <input type="text" className="form-input" value={form.output_directory || ''} onChange={e => setForm(prev => ({ ...prev, output_directory: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(prev => ({ ...prev, status: e.target.value as ProjectUpdate['status'] }))}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}