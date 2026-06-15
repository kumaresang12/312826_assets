import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, delete_pipeline, execute_pipeline } from '../api-client';
import type { PipelineResponse, PipelineUpdate, PipelineExecuteRequest } from '../types';
import { PIPELINE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function ExecutePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [execModal, setExecModal] = useState(false);
  const [form, setForm] = useState<PipelineUpdate>({});
  const [execForm, setExecForm] = useState<PipelineExecuteRequest>({ priority: 'normal' });
  const [executing, setExecuting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const p = await get_pipeline(id);
        setPipeline(p);
        setForm({ name: p.name, description: p.description || '', schedule: p.schedule, timeout_seconds: p.timeout_seconds, status: p.status as PipelineUpdate['status'] });
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_pipeline(id, form);
      setToast('Pipeline updated');
      setEditModal(false);
      const p = await get_pipeline(id);
      setPipeline(p);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this pipeline?')) return;
    try {
      await delete_pipeline(id);
      setToast('Deleted');
      navigate('/pipelines');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleExecute = async () => {
    if (!id) return;
    setExecuting(true);
    try {
      const exec = await execute_pipeline(id, execForm);
      setToast('Execution started');
      setExecModal(false);
      navigate(`/executions/${exec.id}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setExecuting(false); }
  };
  if (loading) return <div className="page-content"><div className="skeleton skeleton-title" /><div className="detail-grid">{[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 300 }} />)}</div></div>;
  if (!pipeline) return <div className="page-content"><div className="card"><div className="card-body">Pipeline not found</div></div></div>;
  return (
    <>
      <a className="back-link" onClick={() => navigate('/pipelines')}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>Back to Pipelines</a>
      <div className="page-header">
        <div><h1 className="page-title">{pipeline.name}</h1><p className="page-subtitle">{pipeline.description || 'No description'}</p></div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => setExecModal(true)}>Execute</button>
          <button className="btn btn-secondary" onClick={() => setEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-header">Pipeline Details</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{pipeline.id}</span></div>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="tag">{pipeline.pipeline_type}</span></span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${pipeline.status}`}>{pipeline.status}</span></span></div>
            <div className="detail-row"><span className="detail-label">Schedule</span><span className="detail-value">{pipeline.schedule || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Timeout</span><span className="detail-value">{pipeline.timeout_seconds}s</span></div>
            <div className="detail-row"><span className="detail-label">Executions</span><span className="detail-value">{pipeline.total_executions} ({pipeline.successful_executions} successful)</span></div>
            <div className="detail-row"><span className="detail-label">Last Run</span><span className="detail-value">{pipeline.last_run_at ? new Date(pipeline.last_run_at).toLocaleString() : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Next Run</span><span className="detail-value">{pipeline.next_run_at ? new Date(pipeline.next_run_at).toLocaleString() : '-'}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Stages ({pipeline.stages.length})</div>
          <div className="detail-section-body">
            <div className="stages-timeline">
              {pipeline.stages.map((stage, i) => (
                <div key={stage.id || i} className="stage-item">
                  <div className="stage-number">{i + 1}</div>
                  <div className="stage-info"><div className="stage-name">{stage.name}</div><div className="stage-type">{stage.stage_type}</div></div>
                </div>
              ))}
              {pipeline.stages.length === 0 && <div className="empty-state"><p className="empty-text">No stages defined</p></div>}
            </div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Retry Policy</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Max Retries</span><span className="detail-value">{pipeline.retry_policy.max_retries || 3}</span></div>
            <div className="detail-row"><span className="detail-label">Retry Delay</span><span className="detail-value">{pipeline.retry_policy.retry_delay_seconds || 60}s</span></div>
            <div className="detail-row"><span className="detail-label">Exponential Backoff</span><span className="detail-value">{pipeline.retry_policy.exponential_backoff !== false ? 'Yes' : 'No'}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Assigned Agents</div>
          <div className="detail-section-body">
            <div className="tags">{pipeline.assigned_agents.length > 0 ? pipeline.assigned_agents.map(a => <span key={a} className="tag" style={{ cursor: 'pointer' }} onClick={() => navigate(`/agents/${a}`)}>{a.slice(0, 8)}...</span>) : <span className="detail-label">No agents assigned</span>}</div>
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Pipeline</h3><button className="modal-close" onClick={() => setEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as PipelineUpdate['status'] }))}>{PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Timeout</label><input className="form-input" type="number" value={form.timeout_seconds || ''} onChange={e => setForm(f => ({ ...f, timeout_seconds: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Schedule</label><input className="form-input" placeholder="cron expression" value={form.schedule || ''} onChange={e => setForm(f => ({ ...f, schedule: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {execModal && (
        <div className="modal-overlay" onClick={() => setExecModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Execute Pipeline</h3><button className="modal-close" onClick={() => setExecModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={execForm.priority || 'normal'} onChange={e => setExecForm(f => ({ ...f, priority: e.target.value as PipelineExecuteRequest['priority'] }))}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Parameters (JSON)</label><textarea className="form-textarea" placeholder='{"key": "value"}' onChange={e => { try { setExecForm(f => ({ ...f, parameters: JSON.parse(e.target.value || '{}') })); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setExecModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleExecute} disabled={executing}>{executing ? 'Starting...' : 'Execute'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}