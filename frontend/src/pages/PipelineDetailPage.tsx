import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, create_execution } from '../api-client';
import { PIPELINE_STATUS_OPTIONS } from '../types';
import type { PipelineResponse, UpdatePipelineInput } from '../types';

export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState<UpdatePipelineInput>({
    name: '',
    description: null,
    repository: '',
    branch: 'main',
    workflow_file: '',
    status: 'draft',
    auto_deploy: false
  });
  const [toast, setToast] = useState<string | null>(null);
  const [triggering, setTriggering] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      try {
        const data = await get_pipeline(id);
        setPipeline(data);
        setFormData({
          name: data.name,
          description: data.description || null,
          repository: data.repository,
          branch: data.branch,
          workflow_file: data.workflow_file,
          status: data.status,
          auto_deploy: data.auto_deploy
        });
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

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const requestData = {
        ...formData,
        description: formData.description === null ? undefined : formData.description
      };
      const updated = await update_pipeline(id, requestData);
      setPipeline(updated);
      setShowEditModal(false);
      setToast('Pipeline updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleTriggerExecution = async () => {
    if (!pipeline) return;
    setTriggering(true);
    try {
      const execution = await create_execution({
        pipeline_id: pipeline.id,
        trigger: 'manual'
      });
      setToast('Execution triggered successfully');
      navigate(`/executions/${execution.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setTriggering(false);
    }
  };

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading">Loading pipeline details...</div>
      </div>
    );
  }

  if (error || !pipeline) {
    return (
      <div className="page-content">
        <div className="error">{error || 'Pipeline not found'}</div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">{pipeline.name}</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/pipelines')}>
            Back
          </button>
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>
            Edit
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleTriggerExecution}
            disabled={triggering}
          >
            {triggering ? 'Triggering...' : 'Trigger Execution'}
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">ID</div>
          <div className="detail-value">{pipeline.id}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Name</div>
          <div className="detail-value">{pipeline.name}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Repository</div>
          <div className="detail-value">{pipeline.repository}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Branch</div>
          <div className="detail-value">{pipeline.branch}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Workflow File</div>
          <div className="detail-value">{pipeline.workflow_file}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${pipeline.status}`}>
              {pipeline.status}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Auto Deploy</div>
          <div className="detail-value">{pipeline.auto_deploy ? 'Yes' : 'No'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Execution Count</div>
          <div className="detail-value">{pipeline.execution_count}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Last Execution</div>
          <div className="detail-value">
            {pipeline.last_execution_at 
              ? new Date(pipeline.last_execution_at).toLocaleString() 
              : 'Never'
            }
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(pipeline.created_at).toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Updated</div>
          <div className="detail-value">{new Date(pipeline.updated_at).toLocaleString()}</div>
        </div>
      </div>

      {pipeline.description && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Description</h2>
          </div>
          <div className="card-content">
            <p>{pipeline.description}</p>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowEditModal(false);
          }
        }}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Pipeline</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Repository *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.repository}
                    onChange={(e) => setFormData({ ...formData, repository: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Branch</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Workflow File *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.workflow_file}
                    onChange={(e) => setFormData({ ...formData, workflow_file: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  >
                    {PIPELINE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={formData.auto_deploy}
                      onChange={(e) => setFormData({ ...formData, auto_deploy: e.target.checked })}
                    />
                    Auto Deploy
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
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