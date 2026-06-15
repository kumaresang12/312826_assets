import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, execute_pipeline } from '../api-client';
import { PipelineResponse, PipelineUpdate, PIPELINE_TYPE_OPTIONS, PipelineType, Priority, PRIORITY_OPTIONS, ExecutePipelineRequest } from '../types';
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showExecModal, setShowExecModal] = useState(false);
  const [form, setForm] = useState<PipelineUpdate>({});
  const [execForm, setExecForm] = useState<ExecutePipelineRequest>({ priority: 'normal' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  useEffect(() => { if (id) loadPipeline(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadPipeline = async () => {
    setLoading(true);
    try { const data = await get_pipeline(id!); setPipeline(data); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleUpdate = async () => {
    if (!pipeline) return;
    try { await update_pipeline(pipeline.id, form); setShowEditModal(false); setToast({ message: 'Pipeline updated', type: 'success' }); loadPipeline(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleExecute = async () => {
    if (!pipeline) return;
    setActionLoading(true);
    try { const exec = await execute_pipeline(pipeline.id, execForm); setShowExecModal(false); setToast({ message: 'Execution started', type: 'success' }); navigate(`/executions/${exec.id}`); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(false); }
  };
  const openEdit = () => {
    if (!pipeline) return;
    setForm({ name: pipeline.name, description: pipeline.description || '', steps: pipeline.steps, schedule_cron: pipeline.schedule_cron, timeout_seconds: pipeline.timeout_seconds, retry_policy: pipeline.retry_policy });
    setShowEditModal(true);
  };
  if (loading) return <div className="card"><div className="skeleton skeleton-row" /><div className="skeleton skeleton-row" /></div>;
  if (!pipeline) return <div className="empty-state"><div className="empty-state-title">Pipeline not found</div></div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back to Pipelines</button>
      <div className="page-header">
        <div><h1 className="page-title">{pipeline.name}</h1><p className="page-subtitle">{pipeline.description || 'No description'}</p></div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-primary" onClick={() => setShowExecModal(true)}>▶️ Execute</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="detail-section">
            <h3 className="detail-section-title">Pipeline Info</h3>
            <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '12px' }}>{pipeline.id}</span></div>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="tag">{pipeline.pipeline_type}</span></span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`status-pill status-${pipeline.status}`}>{pipeline.status}</span></span></div>
            <div className="detail-row"><span className="detail-label">Schedule</span><span className="detail-value">{pipeline.schedule_cron || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Timeout</span><span className="detail-value">{pipeline.timeout_seconds}s</span></div>
            <div className="detail-row"><span className="detail-label">Total Executions</span><span className="detail-value">{pipeline.total_executions}</span></div>
            <div className="detail-row"><span className="detail-label">Successful</span><span className="detail-value">{pipeline.successful_executions}</span></div>
            <div className="detail-row"><span className="detail-label">Last Run</span><span className="detail-value">{pipeline.last_run_at ? new Date(pipeline.last_run_at).toLocaleString() : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Next Run</span><span className="detail-value">{pipeline.next_run_at ? new Date(pipeline.next_run_at).toLocaleString() : '-'}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section">
            <h3 className="detail-section-title">Pipeline Steps ({pipeline.steps.length})</h3>
            {pipeline.steps.length > 0 ? (
              <div className="accordion">
                {pipeline.steps.map((step, idx) => (
                  <div key={step.step_id} className="accordion-item">
                    <div className="accordion-header">
                      <span><strong>Step {idx + 1}:</strong> {step.name || step.step_id}</span>
                      <span className="tag">{step.agent_type}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : <div style={{ color: 'var(--text-muted)' }}>No steps defined</div>}
          </div>
          <div className="detail-section" style={{ marginTop: '24px' }}>
            <h3 className="detail-section-title">Retry Policy</h3>
            <div className="json-viewer">{JSON.stringify(pipeline.retry_policy, null, 2)}</div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Pipeline</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Steps (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(form.steps || [], null, 2)} onChange={(e) => { try { setForm({ ...form, steps: JSON.parse(e.target.value) }); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Schedule (Cron)</label><input className="form-input" value={form.schedule_cron || ''} onChange={(e) => setForm({ ...form, schedule_cron: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Timeout (seconds)</label><input className="form-input" type="number" value={form.timeout_seconds || 3600} onChange={(e) => setForm({ ...form, timeout_seconds: Number(e.target.value) })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {showExecModal && (
        <div className="modal-overlay" onClick={() => setShowExecModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Execute Pipeline</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowExecModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={execForm.priority} onChange={(e) => setExecForm({ ...execForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Parameters (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(execForm.parameters || {}, null, 2)} onChange={(e) => { try { setExecForm({ ...execForm, parameters: JSON.parse(e.target.value) }); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowExecModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleExecute} disabled={actionLoading}>{actionLoading ? 'Starting...' : 'Execute'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}