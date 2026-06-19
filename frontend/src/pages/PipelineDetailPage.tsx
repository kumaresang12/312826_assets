import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, trigger_pipeline } from '../api-client';
import type { PipelineResponse, PipelineUpdate, PipelineStatus, Environment } from '../types';
import { ENVIRONMENT_OPTIONS } from '../types';
const statusColors: Record<PipelineStatus, string> = {
  idle: 'pill-gray',
  running: 'pill-blue',
  succeeded: 'pill-green',
  failed: 'pill-red'
};
const envColors: Record<Environment, string> = {
  development: 'pill-gray',
  staging: 'pill-yellow',
  production: 'pill-green'
};
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<PipelineUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_pipeline(id);
      setPipeline(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!pipeline) return;
    setFormData({
      name: pipeline.name,
      branch: pipeline.branch,
      auto_trigger: pipeline.auto_trigger,
      environment: pipeline.environment,
      description: pipeline.description
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_pipeline(id, formData);
      setToast('Pipeline updated');
      setShowModal(false);
      fetchData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleTrigger = async () => {
    if (!id || !window.confirm('Trigger pipeline?')) return;
    setActionPending(true);
    try {
      await trigger_pipeline(id);
      setToast('Pipeline triggered');
      fetchData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!pipeline) return null;
  return (
    <div>
      <div className="detail-page">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{pipeline.name}</h1>
            <span className={`pill ${statusColors[pipeline.status]}`}>{pipeline.status}</span>
            <span className={`pill ${envColors[pipeline.environment]}`} style={{ marginLeft: '0.5rem' }}>{pipeline.environment}</span>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/pipelines')}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
            <button className="btn btn-primary" onClick={handleTrigger} disabled={actionPending}>🚀 Trigger</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">ID</div>
            <div className="detail-value">{pipeline.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Repository URL</div>
            <div className="detail-value">{pipeline.repository_url}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Branch</div>
            <div className="detail-value">{pipeline.branch}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">IaC Tool</div>
            <div className="detail-value">{pipeline.iac_tool}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Auto Trigger</div>
            <div className="detail-value">{pipeline.auto_trigger ? 'Yes' : 'No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Run Count</div>
            <div className="detail-value">{pipeline.run_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Last Run</div>
            <div className="detail-value">{pipeline.last_run_at ? new Date(pipeline.last_run_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(pipeline.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(pipeline.updated_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Description</div>
            <div className="detail-value">{pipeline.description || '-'}</div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Pipeline</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={formData.name || ''} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Branch</label>
                <input className="form-control" value={formData.branch || ''} onChange={e => setFormData(f => ({ ...f, branch: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Environment</label>
                <select className="form-control" value={formData.environment || ''} onChange={e => setFormData(f => ({ ...f, environment: e.target.value as Environment }))}>
                  {ENVIRONMENT_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="checkbox-group">
                  <input type="checkbox" checked={formData.auto_trigger || false} onChange={e => setFormData(f => ({ ...f, auto_trigger: e.target.checked }))} />
                  Auto Trigger
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}