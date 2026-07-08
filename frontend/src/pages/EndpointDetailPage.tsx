import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_endpoint, update_endpoint } from '../api-client'
import type { Endpoint, EndpointUpdate } from '../types'
import { MIGRATION_STATUS_OPTIONS } from '../types'

function EndpointDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [endpoint, setEndpoint] = useState<Endpoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState<EndpointUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    
    const loadEndpoint = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await get_endpoint(id);
        setEndpoint(data);
        setEditFormData({
          migration_status: data.migration_status,
          django_implementation: data.django_implementation,
          auth_required: data.auth_required,
          scope_required: data.scope_required,
        });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadEndpoint();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setSubmitting(true);
    try {
      const updated = await update_endpoint(id, editFormData);
      setEndpoint(updated);
      setShowEditModal(false);
      setToast('Endpoint updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Endpoint Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="empty-state">
          <div className="loading-spinner"></div>
          <p>Loading endpoint details...</p>
        </div>
      </div>
    );
  }

  if (error || !endpoint) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Endpoint Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="error-message">{error || 'Endpoint not found'}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">{endpoint.method} {endpoint.path}</h1>
          <p className="page-description">Endpoint details and migration status</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit Endpoint
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">Method</div>
          <div className="detail-value">
            <span className="pill" style={{ backgroundColor: 'var(--gray-100)', color: 'var(--gray-700)' }}>
              {endpoint.method}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Path</div>
          <div className="detail-value">{endpoint.path}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Migration Status</div>
          <div className="detail-value">
            <span className={`pill pill-${endpoint.migration_status}`}>{endpoint.migration_status}</span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Authentication Required</div>
          <div className="detail-value">{endpoint.auth_required ? 'Yes' : 'No'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Scope Required</div>
          <div className="detail-value">{endpoint.scope_required || 'None'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Service ID</div>
          <div className="detail-value">
            <button 
              className="btn btn-sm btn-secondary" 
              onClick={() => navigate(`/services/${endpoint.service_id}`)}
            >
              View Service
            </button>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(endpoint.created_at).toLocaleDateString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Last Updated</div>
          <div className="detail-value">{new Date(endpoint.updated_at).toLocaleDateString()}</div>
        </div>
      </div>

      {endpoint.java_implementation && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">
            <h3 className="card-title">Java Implementation</h3>
          </div>
          <div className="card-content">
            <pre style={{ 
              backgroundColor: 'var(--gray-50)', 
              padding: '1rem', 
              borderRadius: 'var(--radius-md)', 
              fontSize: '0.875rem',
              overflow: 'auto'
            }}>
              {endpoint.java_implementation}
            </pre>
          </div>
        </div>
      )}

      {endpoint.django_implementation && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Django Implementation</h3>
          </div>
          <div className="card-content">
            <pre style={{ 
              backgroundColor: 'var(--gray-50)', 
              padding: '1rem', 
              borderRadius: 'var(--radius-md)', 
              fontSize: '0.875rem',
              overflow: 'auto'
            }}>
              {endpoint.django_implementation}
            </pre>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Endpoint</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowEditModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Migration Status</label>
                  <select
                    className="form-select"
                    value={editFormData.migration_status || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, migration_status: e.target.value as any }))}
                  >
                    {MIGRATION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Django Implementation</label>
                  <textarea
                    className="form-textarea"
                    value={editFormData.django_implementation || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, django_implementation: e.target.value || null }))}
                    placeholder="Django view implementation..."
                    style={{ minHeight: '120px' }}
                  />
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={editFormData.auth_required}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, auth_required: e.target.checked }))}
                  />
                  <label className="form-label">Authentication Required</label>
                </div>
                <div className="form-group">
                  <label className="form-label">Scope Required</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editFormData.scope_required || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, scope_required: e.target.value || null }))}
                    placeholder="read:users, write:orders"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}

export default EndpointDetailPage;