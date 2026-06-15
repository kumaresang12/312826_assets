import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, delete_pipeline, execute_pipeline, list_executions, list_documents } from '../api-client';
import type { PipelineResponse, PipelineUpdateRequest, PipelineExecutionResponse, DocumentResponse, PipelineStatus } from '../types';
import { PIPELINE_STATUS_OPTIONS } from '../types';
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [executions, setExecutions] = useState<PipelineExecutionResponse[]>([]);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showExecute, setShowExecute] = useState(false);
  const [editForm, setEditForm] = useState<PipelineUpdateRequest>({});
  const [stepsJson, setStepsJson] = useState('[]');
  const [executeForm, setExecuteForm] = useState<{ document_id: string; parameters: string }>({ document_id: '', parameters: '{}' });
  const showToast = (message: string, type: 'success' | 'error') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, execs, docs] = await Promise.all([get_pipeline(id), list_executions({ pipeline_id: id, page_size: 10 }), list_documents({ page_size: 100 })]);
      setPipeline(p);
      setExecutions(execs.items);
      setDocuments(docs.items);
      setEditForm({ name: p.name, description: p.description || '', status: p.status, steps: p.steps, default_parameters: p.default_parameters });
      setStepsJson(JSON.stringify(p.steps, null, 2));
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    setProcessing('update');
    try { const steps = JSON.parse(stepsJson); await update_pipeline(id, { ...editForm, steps }); showToast('Pipeline updated', 'success'); setShowEdit(false); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleDelete = async () => { if (!id || !window.confirm('Are you sure?')) return; try { await delete_pipeline(id); navigate('/pipelines'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleExecute = async () => {
    if (!id || !executeForm.document_id) { showToast('Select a document', 'error'); return; }
    setProcessing('execute');
    try { const params = JSON.parse(executeForm.parameters || '{}'); const exec = await execute_pipeline(id, executeForm.document_id, params); showToast('Pipeline executed', 'success'); setShowExecute(false); navigate(`/executions/${exec.id}`); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const formatDuration = (ms: number | null) => { if (!ms) return '-'; if (ms < 1000) return `${ms}ms`; return `${(ms / 1000).toFixed(1)}s`; };
  if (loading) return <div className="card"><div className="loading-skeleton" style={{ height: 200 }} /></div>;
  if (!pipeline) return <div className="card"><p>Pipeline not found</p><button className="btn btn-secondary" onClick={() => navigate('/pipelines')}>Back</button></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-ghost" onClick={() => navigate('/pipelines')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
          <div><h1>{pipeline.name}</h1><p>Pipeline configuration and execution history</p></div>
        </div>
        <div className="page-actions">
          {pipeline.status === 'active' && <button className="btn btn-success" onClick={() => setShowExecute(true)}>Execute</button>}
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="card-title" style={{ marginBottom: 20 }}>Pipeline Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{pipeline.name}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`status-badge status-${pipeline.status}`}><span className="status-dot" />{pipeline.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Steps</div><div className="detail-value">{pipeline.steps.length} steps</div></div>
          <div className="detail-item"><div className="detail-label">Executions</div><div className="detail-value">{pipeline.execution_count}</div></div>
          <div className="detail-item"><div className="detail-label">Last Executed</div><div className="detail-value">{pipeline.last_executed_at ? new Date(pipeline.last_executed_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(pipeline.created_at).toLocaleString()}</div></div>
        </div>
        {pipeline.description && <div style={{ marginTop: 20 }}><div className="detail-label">Description</div><p style={{ color: 'var(--text-secondary)' }}>{pipeline.description}</p></div>}
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="card-title" style={{ marginBottom: 20 }}>Pipeline Steps</h3>
        <div className="steps-list">
          {pipeline.steps.map((step, i) => (
            <div key={i} className="step-item">
              <div className="step-number">{step.step_order}</div>
              <div className="step-content">
                <div className="step-type" style={{ textTransform: 'capitalize' }}>{step.step_type}</div>
                <div className="step-status">On failure: {step.on_failure} {step.retry_count > 0 && `(${step.retry_count} retries)`}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {executions.length > 0 && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 20 }}>Recent Executions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {executions.map(exec => (
              <div key={exec.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }} onClick={() => navigate(`/executions/${exec.id}`)}>
                <div><span style={{ fontWeight: 500 }}>{exec.document_filename}</span><span style={{ color: 'var(--text-muted)', marginLeft: 12 }}>{new Date(exec.created_at).toLocaleString()}</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{formatDuration(exec.duration_ms)}</span>
                  <span className={`status-badge status-${exec.status}`}><span className="status-dot" />{exec.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Pipeline</h2><button className="modal-close" onClick={() => setShowEdit(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="input select" value={editForm.status || 'draft'} onChange={e => setEditForm({ ...editForm, status: e.target.value as PipelineStatus })}>{PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Steps (JSON)</label><textarea className="input" style={{ minHeight: 150, fontFamily: 'monospace' }} value={stepsJson} onChange={e => setStepsJson(e.target.value)} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={processing === 'update'}>{processing === 'update' ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showExecute && (
        <div className="modal-overlay" onClick={() => setShowExecute(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Execute Pipeline</h2><button className="modal-close" onClick={() => setShowExecute(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Document</label><select className="input select" value={executeForm.document_id} onChange={e => setExecuteForm({ ...executeForm, document_id: e.target.value })}><option value="">Select document</option>{documents.map(d => <option key={d.id} value={d.id}>{d.filename}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Parameters (JSON)</label><textarea className="input" style={{ fontFamily: 'monospace' }} value={executeForm.parameters} onChange={e => setExecuteForm({ ...executeForm, parameters: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowExecute(false)}>Cancel</button><button className="btn btn-success" onClick={handleExecute} disabled={processing === 'execute'}>{processing === 'execute' ? 'Executing...' : 'Execute'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}