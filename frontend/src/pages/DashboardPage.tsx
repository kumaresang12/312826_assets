import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_incident } from '../api-client'
import type { IncidentResponse } from '../types'

export default function DashboardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<IncidentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    
    const loadIncident = async () => {
      try {
        setLoading(true);
        const data = await get_incident(id);
        setIncident(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadIncident();
  }, [id]);

  if (loading) return <div className="loading">Loading incident details...</div>;
  if (error) return <div className="card">Error: {error}</div>;
  if (!incident) return <div className="card">Incident not found</div>;

  const getSeverityClass = (severity: string) => {
    return `badge badge-${severity.toLowerCase()}`;
  };

  const getStatusClass = (status: string) => {
    return `badge badge-${status}`;
  };

  return (
    <div>
      <div className="page-header">
        <div className="actions-bar">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            ← Back
          </button>
          <button className="btn btn-primary">
            Edit Incident
          </button>
        </div>
        <h1 className="page-title">Incident Details</h1>
        <p className="page-subtitle">{incident.incident_number}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{incident.title}</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <span className={getSeverityClass(incident.severity)}>
              {incident.severity}
            </span>
            <span className={getStatusClass(incident.status)}>
              {incident.status}
            </span>
          </div>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Description</span>
            <span className="detail-value">{incident.description || 'No description'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">System</span>
            <span className="detail-value">{incident.system_name || incident.system_id}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Business Impact</span>
            <span className="detail-value">{incident.business_impact || 'Not specified'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created At</span>
            <span className="detail-value">{new Date(incident.created_at).toLocaleString()}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Updated At</span>
            <span className="detail-value">{new Date(incident.updated_at).toLocaleString()}</span>
          </div>
          {incident.resolved_at && (
            <div className="detail-item">
              <span className="detail-label">Resolved At</span>
              <span className="detail-value">{new Date(incident.resolved_at).toLocaleString()}</span>
            </div>
          )}
          <div className="detail-item">
            <span className="detail-label">Root Cause</span>
            <span className="detail-value">{incident.root_cause || 'Not determined'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Resolution</span>
            <span className="detail-value">{incident.resolution || 'Not resolved'}</span>
          </div>
        </div>

        {incident.affected_components && incident.affected_components.length > 0 && (
          <div className="section">
            <h3 className="section-title">Affected Components</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {incident.affected_components.map((component, index) => (
                <span key={index} className="badge badge-open">
                  {component}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}