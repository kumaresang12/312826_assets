import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_workflow, update_workflow, activate_workflow, pause_workflow } from '../api-client';
import { WorkflowResponse, WorkflowUpdate } from '../types';
export default function WorkflowDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wf, setWF] = useState<WorkflowResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<WorkflowUpdate>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  useEffect(() => { if (id) loadWF(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadWF = async () => { setLoading(true); try { const data = await get_workflow(id!); setWF(data); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setLoading(false); } };
  const handleUpdate = async () => { if (!wf) return; try { await update_workflow(wf.id, form); setShowModal(false); setToast({ message: 'Updated', type: 'success' }); loadWF(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  const handleActivate = async () => { if (!wf) return; setActionLoading(true); try { await activate_workflow(wf.id); setToast({ message: 'Activated', type: 'success' }); loadWF(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setActionLoading(false); } };
  const handlePause = async () => { if (!wf) return; setActionLoading(true); try { await pause_workflow(wf.id); setToast({ message: 'Paused', type: 'success' }); loadWF(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setActionLoading(false); } };
  const openEdit = () => { if (!wf) return; setForm({ name: wf.name, description: wf.description || '', definition: wf.definition, trigger_config: wf.trigger_config }); setShowModal(true); };
  if (loading) return <div className="card"><div className="skeleton skeleton-row" /></div>;
  if (!wf) return <div className="empty-state"><div className="empty-state-title">Workflow not found</div></div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <div>
          <h1 className="page-title">{wf.name}</h1>
          <p className="page-subtitle">{wf.description || 'No description'}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {(wf.status === 'draft' || wf.status === 'paused') && <button className="btn btn-primary" onClick={handleActivate} disabled={actionLoading}>{actionLoading ? '...' : '▶️ Activate'}</button>}
          {wf.status === 'active' && <button className="btn btn-secondary" onClick={handlePause} disabled={actionLoading}>{actionLoading ? '...' : '⏸️ Pause'}</button>}
          <button className="btn btn-secondary" onClick={openEdit}>✏️ Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">ID</span><span className="detail-value">{wf.id}</span></div>
          <div className="detail-item"><span className="detail-label">Status</span><span className={`status-badge status-${wf.status}`}>{wf.status}</span></div>
          <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{new Date(wf.created_at).toLocaleString()}</span></div>
          <div className="detail-item"><span className="detail-label">Updated</span><span className="detail-value">{new Date(wf.updated_at).toLocaleString()}</span></div>
        </div>
        <div style={{ marginTop: '16px' }}>
          <span className="detail-label">Definition</span>
          <pre style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: '6px', overflow: 'auto', fontSize: '12px' }}>{JSON.stringify(wf.definition, null, 2)}</pre>
        </div>
        {wf.trigger_config && (
          <div style={{ marginTop: '16px' }}>
            <span className="detail-label">Trigger Config</span>
            <pre style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: '6px', overflow: 'auto', fontSize: '12px' }}>{JSON.stringify(wf.trigger_config, null, 2)}</pre>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Workflow</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Definition (JSON) *</label><textarea className="form-input" style={{ minHeight: '120px', fontFamily: 'monospace' }} value={typeof form.definition === 'object' ? JSON.stringify(form.definition, null, 2) : ''} onChange={e => { try { setForm({ ...form, definition: JSON.parse(e.target.value) }); } catch {} }} /></div>
            <div className="form-group"><label className="form-label">Trigger Config (JSON)</label><textarea className="form-input" style={{ minHeight: '80px', fontFamily: 'monospace' }} value={form.trigger_config ? JSON.stringify(form.trigger_config, null, 2) : ''} onChange={e => { try { setForm({ ...form, trigger_config: e.target.value ? JSON.parse(e.target.value) : undefined }); } catch {} }} /></div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}