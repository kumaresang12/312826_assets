import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BASE, get_client } from '../api-client';
import type { ClientDetailResponse } from '../types';

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [client, setClient] = useState<ClientDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadClient = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await get_client(id);
        setClient(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadClient();
  }, [id]);

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="client-detail-page">
        <div className="loading-spinner"><span className="loading-text">Loading...</span></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="client-detail-page">
        <div className="error-message">{error}</div>
        <button className="client-detail-back-btn" type="button" onClick={() => navigate(-1)}>
          <img src={`${BASE}/icons/svg-77.svg`} alt="Back" style={{ width: 16, height: 16 }} />
          <span>Go Back</span>
        </button>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="client-detail-page">
        <div className="empty-state">Client not found.</div>
        <button className="client-detail-back-btn" type="button" onClick={() => navigate(-1)}>
          <img src={`${BASE}/icons/svg-77.svg`} alt="Back" style={{ width: 16, height: 16 }} />
          <span>Go Back</span>
        </button>
      </div>
    );
  }

  return (
    <div className="client-detail-page">
      <div className="client-detail-header">
        <button className="client-detail-back-btn" type="button" onClick={() => navigate(-1)}>
          <img src={`${BASE}/icons/svg-77.svg`} alt="Back" style={{ width: 16, height: 16 }} />
          <span>Back</span>
        </button>
      </div>
      <div className="client-detail-content">
        <div className="client-detail-info-card">
          <div className="client-detail-info-header">
            <div className="client-detail-icon">
              <img src={`${BASE}/icons/svg-37.svg`} alt="Client" style={{ width: 32, height: 32 }} />
            </div>
            <div className="client-detail-title-section">
              <h1 className="client-detail-title">{client.name}</h1>
              <p className="client-detail-meta">Created {formatDate(client.created_at)}</p>
            </div>
          </div>
          <div className="client-detail-stats">
            <div className="client-detail-stat">
              <span className="client-detail-stat-value">{client.project_count ?? 0}</span>
              <span className="client-detail-stat-label">Projects</span>
            </div>
            <div className="client-detail-stat">
              <span className="client-detail-stat-value">{client.task_count ?? 0}</span>
              <span className="client-detail-stat-label">Tasks</span>
            </div>
          </div>
        </div>
        <div className="client-detail-projects-section">
          <div className="client-detail-section-header">
            <h2 className="client-detail-section-title">Projects</h2>
            <span className="client-detail-section-count">{client.projects?.length ?? 0} projects</span>
          </div>
          {client.projects && client.projects.length > 0 ? (
            <div className="client-detail-projects-grid">
              {client.projects.map(project => (
                <div 
                  className="client-detail-project-card" 
                  key={project.id}
                  onClick={() => navigate(`/projects/${project.id}`)}
                >
                  <div className="client-detail-project-icon">
                    <img src={`${BASE}/icons/svg-85.svg`} alt="Project" style={{ width: 24, height: 24 }} />
                  </div>
                  <div className="client-detail-project-content">
                    <h3 className="client-detail-project-name">{project.name}</h3>
                    {project.description && (
                      <p className="client-detail-project-description">{project.description}</p>
                    )}
                    <div className="client-detail-project-stats">
                      <span className="client-detail-project-stat">
                        <strong>{project.step_count ?? 0}</strong> Steps
                      </span>
                      <span className="client-detail-project-stat">
                        <strong>{project.task_count ?? 0}</strong> Tasks
                      </span>
                    </div>
                  </div>
                  <div className="client-detail-project-arrow">
                    <img src={`${BASE}/icons/svg-78.svg`} alt="View" style={{ width: 16, height: 16 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">No projects found for this client.</div>
          )}
        </div>
      </div>
    </div>
  );
}