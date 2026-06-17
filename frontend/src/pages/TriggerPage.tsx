import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, trigger_pipeline, list_builds, list_environments } from '../api-client';
import type { PipelineResponse, PipelineUpdate, BuildResponse, EnvironmentResponse } from '../types';
function formatDate(date: string | null): string {
  if (!date) return '-';
  return new Date(date).toLocaleString();
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function getStatusClass(status: string): string {
  const map: Record<string, string> = { active: 'pill-active', inactive: 'pill-inactive', failed: 'pill-failed', running: 'pill-running', pending: 'pill-pending', success: 'pill-success', cancelled: 'pill-cancelled' };
  return map[status] || 'pill-gray';
}
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [builds, setBuilds] = useState<BuildResponse[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [form, setForm] = useState<PipelineUpdate>({});
  const [triggerForm, setTriggerForm] = useState({ branch: '', parameters: '{}' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [p, b, e] = await Promise.all([get_pipeline(id), list_builds({ pipeline_id: id, page_size: 10 }), list_environments({ page_size: 100 })]);
        setPipeline(p);
        setBuilds(b.items);
        setEnvironments(e.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!pipeline) return;
    setForm({ name: pipeline.name, description: pipeline.description || '', repository_url: pipeline.repository_url, branch: pipeline.branch, build_command: pipeline.build_command, test_command: pipeline.test_command, environment_id: pipeline.environment_id, auto_deploy: pipeline.auto_deploy });
    setShowEditModal(true);
  };
  const openTriggerModal = () => {
    if (!pipeline) return;
    setTriggerForm({ branch: pipeline.branch, parameters: '{}' });
    setShowTriggerModal(true);
  };
  const handleUpdate = async () => {
    if (!pipeline) return;
    setSaving(true);
    try {
      const updated = await update_pipeline(pipeline.id, form);
      setPipeline(updated);
      setShowEditModal(false);
      showToast('Pipeline updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleTrigger = async () => {
    if (!pipeline) return;
    setSaving(true);
    try {
      let params: Record<string, string> = {};
      try { params = JSON.parse(triggerForm.parameters); } catch { params = {}; }
      await trigger_pipeline(pipeline.id, { branch: triggerForm.branch || undefined, parameters: Object.keys(params).length > 0 ? params : undefined });
      showToast('Build triggered', 'success');
      setShowTriggerModal(false);
      const b = await list_builds({ pipeline_id: pipeline.id, page_size: 10 });
      setBuilds(b.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!pipeline) return <div className="empty-state"><div className="empty-state-text">Pipeline not found</div></div>;
  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">{pipeline.name}</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={openTriggerModal}>▶ Trigger Build</button>
          <button className="btn btn-secondary" onClick={openEditModal}>✏️ Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusClass(pipeline.status)}`}>{pipeline.status}</span></div></div>
        <div className="detail-item"><div className="detail-label">Environment</div><div className="detail-value">{pipeline.environment_name}</div></div>
        <div className="detail-item"><div className="detail-label">Repository</div><div className="detail-value">{pipeline.repository_url}</div></div>
        <div className="detail-item"><div className="detail-label">Branch</div><div className="detail-value">{pipeline.branch}</div></div>
        <div className="detail-item"><div className="detail-label">Build Command</div><div className="detail-value">{pipeline.build_command}</div></div>
        <div className="detail-item"><div className="detail-label">Test Command</div><div className="detail-value">{pipeline.test_command}</div></div>
        <div className="detail-item"><div className="detail-label">Auto Deploy</div><div className="detail-value">{pipeline.auto_deploy ? 'Yes' : 'No'}</div></div>
        <div className="detail-item"><div className="detail-label">Success Rate</div><div className="detail-value">{pipeline.success_rate.toFixed(1)}%</div></div>
        <div className="detail-item"><div className="detail-label">Total Builds</div><div className="detail-value">{pipeline.total_builds}</div></div>
        <div className="detail-item"><div className="detail-label">Last Run</div><div className="detail-value">{formatDate(pipeline.last_run_at)}</div></div>
        <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(pipeline.created_at)}</div></div>
        <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(pipeline.updated_at)}</div></div>
      </div>
      {pipeline.description && <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem' }}><strong>Description:</strong> {pipeline.description}</div>}
      <h2 className="section-title">Recent Builds</h2>
      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Build</th><th>Branch</th><th>Status</th><th>Duration</th><th>Created</th></tr></thead>
            <tbody>
              {builds.map(b => (
                <tr key={b.id} className="clickable" onClick={() => navigate(`/builds/${b.id}`)}>
                  <td>{b.build_number}</td>
                  <td>{b.branch}</td>
                  <td><span className={`pill ${getStatusClass(b.status)}`}>{b.status}</span></td>
                  <td>{formatDuration(b.duration_seconds)}</td>
                  <td>{formatDate(b.created_at)}</td>
                </tr>
              ))}
              {builds.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>No builds yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Pipeline</h2><button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Repository URL</label><input className="form-input" value={form.repository_url || ''} onChange={e => setForm({ ...form, repository_url: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Branch</label><input className="form-input" value={form.branch || ''} onChange={e => setForm({ ...form, branch: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Build Command</label><input className="form-input" value={form.build_command || ''} onChange={e => setForm({ ...form, build_command: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Test Command</label><input className="form-input" value={form.test_command || ''} onChange={e => setForm({ ...form, test_command: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Environment</label><select className="form-select" value={form.environment_id || ''} onChange={e => setForm({ ...form, environment_id: e.target.value })}>{environments.map(env => <option key={env.id} value={env.id}>{env.name}</option>)}</select></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.auto_deploy || false} onChange={e => setForm({ ...form, auto_deploy: e.target.checked })} /><span>Auto Deploy</span></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showTriggerModal && (
        <div className="modal-overlay" onClick={() => setShowTriggerModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Trigger Build</h2><button className="btn-icon" onClick={() => setShowTriggerModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Branch</label><input className="form-input" value={triggerForm.branch} placeholder={pipeline.branch} onChange={e => setTriggerForm({ ...triggerForm, branch: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Parameters (JSON)</label><textarea className="form-textarea" value={triggerForm.parameters} onChange={e => setTriggerForm({ ...triggerForm, parameters: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTriggerModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleTrigger} disabled={saving}>{saving ? 'Triggering...' : 'Trigger'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}