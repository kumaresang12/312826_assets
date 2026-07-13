import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_deployment, rollback_deployment } from '../api-client';
import type { DeploymentResponse } from '../types';

export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deployment, setDeployment] = useState<DeploymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      try {
        const data = await get_deployment(id);
        setDeployment(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleRollback = async () => {
    if (!deployment || !window.confirm('Are you sure you want to rollback this deployment?')) return;
    setRolling(true);
    try {
      const rolled = await rollback_deployment(deployment.id);
      setDeployment(rolled);
      setToast('Rollback initiated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRolling(false);
    }
  };

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading">Loading deployment details...</div>
      </div>
    );
  }

  if (error || !deployment) {
    return (
      <div className="page-content">
        <div className="error">{error || 'Deployment not found'}</div>
      </div>
    );
  }

  const canRollback = deployment.status === 'active';

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Deployment {deployment.version}</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/deployments')}>
            Back
          </button>
          {canRollback && (
            <button 
              className="btn btn-danger" 
              onClick={handleRollback}
              disabled={rolling}
            >
              {rolling ? 'Rolling back...' : 'Rollback'}
            </button>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">ID</div>
          <div className="detail-value">{deployment.id}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Pipeline ID</div>
          <div className="detail-value">{deployment.pipeline_id}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Environment</div>
          <div className="detail-value">
            <span className={`status-pill env-${deployment.environment}`}>
              {deployment.environment}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Version</div>
          <div className="detail-value">{deployment.version}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Image Tag</div>
          <div className="detail-value">{deployment.image_tag}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${deployment.status}`}>
              {deployment.status}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Replicas</div>
          <div className="detail-value">{deployment.replicas}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Deployed At</div>
          <div className="detail-value">{new Date(deployment.deployed_at).toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Health Check URL</div>
          <div className="detail-value">
            {deployment.health_check_url ? (
              <a href={deployment.health_check_url} target="_blank" rel="noopener noreferrer">
                {deployment.health_check_url}
              </a>
            ) : '-'}
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Rollback Target</div>
          <div className="detail-value">{deployment.rollback_target || '-'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(deployment.created_at).toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Updated</div>
          <div className="detail-value">{new Date(deployment.updated_at).toLocaleString()}</div>
        </div>
      </div>

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}