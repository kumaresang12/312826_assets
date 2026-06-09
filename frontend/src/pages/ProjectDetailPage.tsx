import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project } from '../api-client';
import type { ProjectResponse, ProjectUpdate } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProjectUpdate>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_project(id);
        setProject(data);
        setForm({ name: data.name, description: data.description, status: data.status });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_project(id, form);
      setProject(updated);
      setShowModal(false);
      setToast('Project updated');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!project) return <div className="error-message">Project not found</div>;

  return (
    <div className="main-container">
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', marginBottom: 16, color: 'var(--color-teal)' }}>← Back</button>
      <div style={{ background: 'white', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 16 }}>
          <h1 className="page-title">{project.name}</h1>
          <button onClick={() => setShowModal(true)} style={{ padding: '8px 16px', border: '1px solid var(--color-text-secondary)', borderRadius: 8, background: 'none', cursor: 'pointer' }}>Edit</button>
        </div>
        <div style={{ marginBottom: 12 }}><strong>Client:</strong> {project.client_name}</div>
        <div style={{ marginBottom: 12 }}><strong>Status:</strong> {project.status}</div>
        <div style={{ marginBottom: 12 }}><strong>Description:</strong> {project.description || 'No description'}</div>
        <div><strong>Created:</strong> {new Date(project.created_at).toLocaleDateString()}</div>
      </div>
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 24, width: 400 }}>
            <h2 style={{ marginBottom: 16 }}>Edit Project</h2>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Name</label>
              <input type="text" value={form.name || ''} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} style={{ width: '100%', padding: 8, border: '1px solid var(--color-text-secondary)', borderRadius: 8 }} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Description</label>
              <textarea value={form.description || ''} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} style={{ width: '100%', padding: 8, border: '1px solid var(--color-text-secondary)', borderRadius: 8 }} rows={3} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Status</label>
              <select value={form.status || ''} onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as ProjectUpdate['status'] }))} style={{ width: '100%', padding: 8, border: '1px solid var(--color-text-secondary)', borderRadius: 8 }}>
                {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowModal(false)} style={{ padding: '8px 16px', border: '1px solid var(--color-text-secondary)', borderRadius: 8, background: 'none', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleUpdate} style={{ padding: '8px 16px', background: 'var(--color-secondary)', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer' }}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}