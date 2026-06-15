import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project } from '../api-client';
import type { ProjectDetailResponse } from '../types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_project(id);
        setProject(data);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  if (loading) return <div className="page-loading">Loading project...</div>;
  if (!project) return <div className="page-loading">Project not found</div>;

  return (
    <div className="page-container">
      <button onClick={() => navigate(-1)} style={{ marginBottom: 16, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-primary)' }}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">{project.name}</h1>
        <p className="page-subtitle">{project.client_name}</p>
      </div>
      <div style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 20 }}>
        <div style={{ marginBottom: 12 }}><strong>Status:</strong> {project.status}</div>
        <div style={{ marginBottom: 12 }}><strong>Description:</strong> {project.description || 'N/A'}</div>
        <div style={{ marginBottom: 12 }}><strong>Tasks:</strong> {project.completed_task_count}/{project.task_count} completed</div>
        <div style={{ marginBottom: 12 }}><strong>Start Date:</strong> {project.start_date || 'N/A'}</div>
        <div><strong>End Date:</strong> {project.end_date || 'N/A'}</div>
      </div>
    </div>
  );
}