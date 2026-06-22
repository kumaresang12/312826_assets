import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, create_deployment, list_waves } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, DeploymentCreate, WaveResponse } from '../types';
import { DATABASE_TYPE_OPTIONS, COMPLEXITY_OPTIONS, DEPLOYMENT_STRATEGY_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';

function getStatusPill(status: string): string {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', failed: 'pill-red', rollback: 'pill-orange' };
  return map[status] || 'pill-gray';
}
function getComplexityPill(c: string): string {
  const map: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', very_high: 'pill-red' };
  return map[c] || 'pill-gray';
}

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showDeploy, setShowDeploy] = useState(false);
  const [form, setForm] = useState<ApplicationUpdate>({});
  const [deployForm, setDeployForm] = useState<DeploymentCreate>({ application_id: '', deployment_type: 'rolling', notes: '' });
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [appData, waveData] = await Promise.all([get_application(id), list_waves({ page_size: 100 })]);
        setApp(appData);
        setWaves(waveData.items);
        setForm({ name: appData.name, description: appData.description || '', database_type: appData.database_type, data_size_gb: appData.data_size_gb, complexity: appData.complexity, wave_id: appData.wave_id, status: appData.status, deployment_strategy: appData.deployment_strategy, zero_downtime_required: appData.zero_downtime_required });
        setDeployForm({ application_id: appData.id, deployment_type: appData.deployment_strategy, notes: '' });
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_application(id, form);
      setApp(updated);
      setShowEdit(false);
      setToast('Application updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDeploy = async () => {
    try {
      const dep = await create_deployment(deployForm);
      setShowDeploy(false);
      setToast('Deployment started');
      navigate(`/deployments/${dep.id}`);
    } catch (e) { setToast((e as Error).message); }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!app) return <div className="card">Application not found</div>;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{app.code} - {app.name}</h1>
          <span className={`pill ${getStatusPill(app.status)}`}>{app.status.replace('_', ' ')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={() => setShowDeploy(true)}>Deploy</button>
          <button className="btn btn-secondary" onClick={() => setShowEdit(true)}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Code</div><div className="detail-value">{app.code}</div></div>
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{app.name}</div></div>
          <div className="detail-item"><div className="detail-label">Database Type</div><div className="detail-value">{app.database_type.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Data Size</div><div className="detail-value">{app.data_size_gb.toFixed(2)} GB</div></div>
          <div className="detail-item"><div className="detail-label">Complexity</div><div className="detail-value"><span className={`pill ${getComplexityPill(app.complexity)}`}>{app.complexity.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{app.wave_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Deployment Strategy</div><div className="detail-value">{app.deployment_strategy.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Zero Downtime</div><div className="detail-value">{app.zero_downtime_required ? 'Yes' : 'No'}</div></div>
          <div className="detail-item"><div className="detail-label">Last Deployment</div><div className="detail-value">{app.last_deployment_at ? new Date(app.last_deployment_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(app.created_at).toLocaleString()}</div></div>
        </div>
        {app.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <p style={{ marginTop: '0.5rem' }}>{app.description}</p>
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Application</h3><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Database Type</label><select className="form-select" value={form.database_type || ''} onChange={e => setForm(f => ({ ...f, database_type: e.target.value as typeof form.database_type }))}>{DATABASE_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Data Size (GB)</label><input className="form-input" type="number" value={form.data_size_gb || 0} onChange={e => setForm(f => ({ ...f, data_size_gb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={form.complexity || ''} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as typeof form.complexity }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof form.status }))}>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={form.wave_id || ''} onChange={e => setForm(f => ({ ...f, wave_id: e.target.value || null }))}><option value="">No Wave</option>{waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Deployment Strategy</label><select className="form-select" value={form.deployment_strategy || ''} onChange={e => setForm(f => ({ ...f, deployment_strategy: e.target.value as typeof form.deployment_strategy }))}>{DEPLOYMENT_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.zero_downtime_required || false} onChange={e => setForm(f => ({ ...f, zero_downtime_required: e.target.checked }))} />Zero Downtime Required</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {showDeploy && (
        <div className="modal-overlay" onClick={() => setShowDeploy(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Deploy {app.name}</h3><button className="modal-close" onClick={() => setShowDeploy(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Deployment Type</label><select className="form-select" value={deployForm.deployment_type} onChange={e => setDeployForm(f => ({ ...f, deployment_type: e.target.value as typeof deployForm.deployment_type }))}>{DEPLOYMENT_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={deployForm.notes || ''} onChange={e => setDeployForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDeploy(false)}>Cancel</button><button className="btn btn-primary" onClick={handleDeploy}>Start Deployment</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}