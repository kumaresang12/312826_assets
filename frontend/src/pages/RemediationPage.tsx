import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_incident } from '../api-client'
import type { IncidentResponse } from '../types'

export default function RemediationPage() {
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

  if (loading) return <div className="loading">Loading remediation data...</div>;
  if (error) return <div className="card">Error: {error}</div>;
  if (!incident) return <div className="card">Incident not found</div>;

  return (
    <div>
      <div className="page-header">
        <div className="actions-bar">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            ← Back
          </button>
        </div>
        <h1 className="page-title">Remediation Actions</h1>
        <p className="page-subtitle">For incident: {incident.incident_number}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Incident Summary</h2>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Title</span>
            <span className="detail-value">{incident.title}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Severity</span>
            <span className={`badge badge-${incident.severity.toLowerCase()}`}>{incident.severity}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Status</span>
            <span className={`badge badge-${incident.status}`}>{incident.status}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">System</span>
            <span className="detail-value">{incident.system_name || incident.system_id}</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Available Remediation Actions</h2>
        </div>
        <div className="empty-state">
          <h3>No remediation history</h3>
          <p>Remediation actions will appear here once executed</p>
        </div>
      </div>
    </div>
  );
}