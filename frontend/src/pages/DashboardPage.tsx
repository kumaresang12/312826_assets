import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_projects } from '../api-client';
import type { ProjectResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_projects({ page_size: 5 });
        setProjects(res.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="section">
        <h2 className="section-title">Recent Projects</h2>
        {projects.length === 0 ? (
          <div className="empty-state">
            <h3>No projects yet</h3>
            <p>Create your first migration project to get started.</p>
            <button className="btn btn-primary" onClick={() => navigate('/projects')}>
              Go to Projects
            </button>
          </div>
        ) : (
          <div className="stat-cards">
            {projects.map(p => (
              <div key={p.id} className="stat-card" onClick={() => navigate(`/projects/${p.id}`)} style={{ cursor: 'pointer' }}>
                <div className="stat-value">{p.progress_percentage}%</div>
                <div className="stat-label">{p.name}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}