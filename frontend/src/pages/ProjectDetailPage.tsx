import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project, toggle_project_favorite, toggle_project_archive } from '../api-client';
import type { Project, ProjectUpdate } from '../types';
const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProjectUpdate>({});
  useEffect(() => {
    if (!id) return;
    get_project(id).then(setProject).finally(() => setLoading(false));
  }, [id]);
  const handleEdit = () => {
    if (project) setForm({ name: project.name, description: project.description || '', status: project.status });
    setEditing(true);
  };
  const handleSave = async () => {
    if (!id) return;
    const updated = await update_project(id, form);
    setProject(updated);
    setEditing(false);
  };
  const handleFavorite = async () => {
    if (!id || !project) return;
    const updated = await toggle_project_favorite(id, { is_favorite: !project.is_favorite });
    setProject(updated);
  };
  const handleArchive = async () => {
    if (!id || !project) return;
    const updated = await toggle_project_archive(id, { archived: project.status !== 'archived' });
    setProject(updated);
  };
  if (loading) return <div className="loading-screen">Loading...</div>;
  if (!project) return <div className="error-state">Project not found</div>;
  return (
    <div>
      <button onClick={() => navigate('/projects')} style={{ marginBottom: '20px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-primary)' }}>← Back to Projects</button>
      {editing ? (
        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-text-secondary)' }}>
          <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Name" className="search-input" style={{ marginBottom: '12px', paddingLeft: '16px' }} />
          <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--color-text-secondary)', marginBottom: '12px' }} />
          <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as 'active' | 'archived' })} className="page-size-dropdown" style={{ width: '150px', height: '44px', marginBottom: '12px' }}>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handleSave} className="retry-btn">Save</button>
            <button onClick={() => setEditing(false)} style={{ padding: '8px 16px', background: 'white', border: '1px solid var(--color-text-secondary)', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
          </div>
        </div>
      ) : (
        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-text-secondary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 500 }}>{project.name}</h1>
            <button onClick={handleFavorite} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <svg width="24" height="24" viewBox="0 0 20 20" fill={project.is_favorite ? '#59C0B7' : 'none'} stroke="#59C0B7" strokeWidth="2">
                <path d="M10 3L12 7L16 8L13 11L14 16L10 14L6 16L7 11L4 8L8 7L10 3Z" />
              </svg>
            </button>
          </div>
          <div style={{ color: 'var(--color-primary)', marginBottom: '8px' }}>Client: {project.client_name}</div>
          <div style={{ marginBottom: '8px' }}>
            <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: project.status === 'active' ? 'var(--color-completed-bg)' : 'var(--color-warning)', color: project.status === 'active' ? 'var(--color-surface)' : 'var(--color-primary)' }}>{project.status}</span>
          </div>
          <div style={{ marginBottom: '16px' }}>{project.description}</div>
          <div style={{ color: 'var(--color-primary)', marginBottom: '16px' }}>Tasks: {project.task_count}</div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handleEdit} className="retry-btn">Edit</button>
            <button onClick={handleArchive} style={{ padding: '8px 16px', background: 'white', border: '1px solid var(--color-text-secondary)', borderRadius: '8px', cursor: 'pointer' }}>{project.status === 'archived' ? 'Unarchive' : 'Archive'}</button>
          </div>
        </div>
      )}
    </div>
  );
};
export default ProjectDetailPage;