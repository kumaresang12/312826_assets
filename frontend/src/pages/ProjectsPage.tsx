import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_projects } from '../api-client';
import type { ProjectResponse } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_projects();
        setProjects(data.items);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return <div className="page-loading">Loading projects...</div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">All projects across clients</p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {projects.map(p => (
          <div key={p.id} style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 16, cursor: 'pointer' }} onClick={() => navigate(`/projects/${p.id}`)}>
            <div style={{ fontWeight: 500, color: 'var(--color-secondary)' }}>{p.name}</div>
            <div style={{ fontSize: 13, color: 'var(--color-primary)' }}>{p.client_name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}