import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, trigger_pipeline, list_executions } from '../api-client';
import type { PipelineResponse, PipelineUpdate, ExecutionResponse, Environment } from '../types';
import { ENVIRONMENT_OPTIONS } from '../types';
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [triggering, setTriggering] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<PipelineUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [pipeData, execData] = await Promise.all([
          get_pipeline(id),
          list_executions({ pipeline_id: id, page_size: 10 })
        ]);
        setPipeline(pipeData);
        setExecutions(execData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleTrigger = async () => {
    if (!id) return;
    setTriggering(true);
    try {
      await trigger_pipeline(id);
      showToast('Pipeline triggered');
      const [pipeData, execData] = await Promise.all([
        get_pipeline(id),
        list_executions({ pipeline_id: id, page_size: 10 })
      ]);
      setPipeline(pipeData);
      setExecutions(execData.items);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setTriggering(false);
    }
  };
  const openEdit = () => {
    if (!pipeline) return;
    setForm({
      name: pipeline.name,
      description: pipeline.description,
      target_environment: pipeline.target_environment,
      repository_url: pipeline.repository_url,
      auto_deploy: pipeline.auto_deploy
    });
    setEditOpen(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_pipeline(id, form);
      setPipeline(updated);
      setEditOpen(false);
      showToast('Pipeline updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  const getStatusClass = (status: string) => `status-badge status-${status}`;
  if (loading) return <div className="loading">Loading pipeline...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!pipeline) return <div className="error-message">Pipeline not found</div>;
  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">{pipeline.name}</h1>
        <div className="actions-row">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={handleTrigger} disabled={triggering}>
            {triggering ? 'Triggering...' : '▶️ Trigger'}
          </button>
        </div>
      </div>
      <div className="card detail-section">
        <div className="card-header">Pipeline Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">ID</div>
              <div className="detail-value">{pipeline.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{pipeline.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Framework</div>
              <div className="detail-value" style={{ textTransform: 'capitalize' }}>{pipeline.iac_framework}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Environment</div>
              <div className="detail-value" style={{ textTransform: 'capitalize' }}>{pipeline.target_environment}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={getStatusClass(pipeline.status)}>{pipeline.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Auto Deploy</div>
              <div className="detail-value">{pipeline.auto_deploy ? 'Yes' : 'No'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Repository URL</div>
              <div className="detail-value">{pipeline.repository_url || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{pipeline.description || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Run</div>
              <div className="detail-value">{formatDate(pipeline.last_run_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDate(pipeline.created_at)}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Executions</div>
        <div className="card-body">
          {executions.length === 0 ? (
            <div className="empty-state">No executions yet</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Execution #</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Finished</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {executions.map(exec => (
                  <tr key={exec.id} onClick={() => navigate(`/executions/${exec.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{exec.execution_number}</td>
                    <td><span className={getStatusClass(exec.status)}>{exec.status}</span></td>
                    <td>{formatDate(exec.started_at)}</td>
                    <td>{formatDate(exec.finished_at)}</td>
                    <td>{exec.duration_seconds != null ? `${exec.duration_seconds}s` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {editOpen && (
        <div className="modal-overlay" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Pipeline</h2>
              <button className="modal-close" onClick={() => setEditOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Environment</label>
                <select className="form-select" value={form.target_environment || ''} onChange={e => setForm({ ...form, target_environment: e.target.value as Environment })}>
                  {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={form.repository_url || ''} onChange={e => setForm({ ...form, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.auto_deploy || false} onChange={e => setForm({ ...form, auto_deploy: e.target.checked })} />
                  <span>Auto Deploy</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}