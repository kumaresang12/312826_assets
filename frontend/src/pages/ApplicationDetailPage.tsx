import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_waves, list_deployments, list_validations, create_deployment, create_validation } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, WaveResponse, DeploymentResponse, ValidationResponse, DeploymentCreate, ValidationCreate } from '../types';
import { APPLICATION_STATUS_OPTIONS, COMPLEXITY_OPTIONS, DEPLOYMENT_TYPE_OPTIONS, TARGET_ENVIRONMENT_OPTIONS, VALIDATION_TYPE_OPTIONS } from '../types';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [deployModal, setDeployModal] = useState(false);
  const [validationModal, setValidationModal] = useState(false);
  const [form, setForm] = useState<ApplicationUpdate>({});
  const [deployForm, setDeployForm] = useState<DeploymentCreate>({ application_id: '', deployment_type: 'rolling', target_environment: 'staging' });
  const [validationForm, setValidationForm] = useState<ValidationCreate>({ application_id: '', validation_type: 'data_consistency' });
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [appData, wavesData, deploymentsData, validationsData] = await Promise.all([
          get_application(id),
          list_waves({ page_size: 100 }),
          list_deployments({ application_id: id, page_size: 10 }),
          list_validations({ application_id: id, page_size: 10 })
        ]);
        setApp(appData);
        setWaves(wavesData.items);
        setDeployments(deploymentsData.items);
        setValidations(validationsData.items);
        setDeployForm(f => ({ ...f, application_id: id }));
        setValidationForm(f => ({ ...f, application_id: id }));
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!app) return;
    setForm({
      name: app.name, description: app.description || '', data_volume_gb: app.data_volume_gb,
      complexity: app.complexity, wave_id: app.wave_id, deployment_strategy: app.deployment_strategy,
      requires_zero_downtime: app.requires_zero_downtime, status: app.status
    });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_application(id, form);
      setApp(updated);
      setEditModal(false);
      setToast('Application updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateDeployment = async () => {
    try {
      await create_deployment(deployForm);
      setDeployModal(false);
      const res = await list_deployments({ application_id: id, page_size: 10 });
      setDeployments(res.items);
      setToast('Deployment created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateValidation = async () => {
    try {
      await create_validation(validationForm);
      setValidationModal(false);
      const res = await list_validations({ application_id: id, page_size: 10 });
      setValidations(res.items);
      setToast('Validation created');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', validated: 'pill-teal', failed: 'pill-red' };
    return colors[status] || 'pill-gray';
  };
  const getDeployStatusPill = (status: string) => {
    const colors: Record<string, string> = { queued: 'pill-gray', running: 'pill-blue', succeeded: 'pill-green', failed: 'pill-red', rolled_back: 'pill-orange' };
    return colors[status] || 'pill-gray';
  };
  const getValidationStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', running: 'pill-blue', passed: 'pill-green', failed: 'pill-red' };
    return colors[status] || 'pill-gray';
  };
  if (loading) return <div className="loading">Loading application...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!app) return <div className="error">Application not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/applications')}>← Back to Applications</button>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{app.app_code} - {app.name}</h3>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(app.status)}`}>{app.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Database Type</div><div className="detail-value"><span className={`badge badge-${app.database_type}`}>{app.database_type.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Data Volume</div><div className="detail-value">{app.data_volume_gb.toFixed(2)} GB</div></div>
          <div className="detail-item"><div className="detail-label">Complexity</div><div className="detail-value">{app.complexity.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{app.wave_name || '—'}</div></div>
          <div className="detail-item"><div className="detail-label">Deployment Strategy</div><div className="detail-value">{app.deployment_strategy.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Zero Downtime Required</div><div className="detail-value">{app.requires_zero_downtime ? 'Yes' : 'No'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(app.created_at).toLocaleDateString()}</div></div>
        </div>
        {app.description && <div style={{ marginTop: '20px' }}><div className="detail-label">Description</div><p>{app.description}</p></div>}
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Deployments</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setDeployModal(true)}>+ New Deployment</button>
        </div>
        {deployments.length === 0 ? (
          <div className="empty-state"><p>No deployments yet</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead><tr><th>Type</th><th>Environment</th><th>Version</th><th>Status</th><th>Started</th></tr></thead>
              <tbody>
                {deployments.map(d => (
                  <tr key={d.id}>
                    <td>{d.deployment_type.replace('_', ' ')}</td>
                    <td>{d.target_environment}</td>
                    <td>{d.version || '—'}</td>
                    <td><span className={`pill ${getDeployStatusPill(d.status)}`}>{d.status.replace('_', ' ')}</span></td>
                    <td>{d.started_at ? new Date(d.started_at).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Validations</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setValidationModal(true)}>+ New Validation</button>
        </div>
        {validations.length === 0 ? (
          <div className="empty-state"><p>No validations yet</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead><tr><th>Type</th><th>Status</th><th>Executed</th></tr></thead>
              <tbody>
                {validations.map(v => (
                  <tr key={v.id}>
                    <td>{v.validation_type.replace('_', ' ')}</td>
                    <td><span className={`pill ${getValidationStatusPill(v.status)}`}>{v.status}</span></td>
                    <td>{v.executed_at ? new Date(v.executed_at).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Application</h3><button className="modal-close" onClick={() => setEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Data Volume (GB)</label><input type="number" className="form-input" value={form.data_volume_gb || 0} onChange={e => setForm(f => ({ ...f, data_volume_gb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={form.complexity || ''} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as ApplicationUpdate['complexity'] }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={form.wave_id || ''} onChange={e => setForm(f => ({ ...f, wave_id: e.target.value || null }))}><option value="">No Wave</option>{waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Deployment Strategy</label><select className="form-select" value={form.deployment_strategy || ''} onChange={e => setForm(f => ({ ...f, deployment_strategy: e.target.value as ApplicationUpdate['deployment_strategy'] }))}>{DEPLOYMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.requires_zero_downtime || false} onChange={e => setForm(f => ({ ...f, requires_zero_downtime: e.target.checked }))} />Requires Zero Downtime</label></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationUpdate['status'] }))}>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {deployModal && (
        <div className="modal-overlay" onClick={() => setDeployModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>New Deployment</h3><button className="modal-close" onClick={() => setDeployModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Deployment Type</label><select className="form-select" value={deployForm.deployment_type} onChange={e => setDeployForm(f => ({ ...f, deployment_type: e.target.value as DeploymentCreate['deployment_type'] }))}>{DEPLOYMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Target Environment</label><select className="form-select" value={deployForm.target_environment} onChange={e => setDeployForm(f => ({ ...f, target_environment: e.target.value as DeploymentCreate['target_environment'] }))}>{TARGET_ENVIRONMENT_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Version</label><input className="form-input" value={deployForm.version || ''} onChange={e => setDeployForm(f => ({ ...f, version: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={deployForm.notes || ''} onChange={e => setDeployForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setDeployModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDeployment}>Create</button></div>
          </div>
        </div>
      )}
      {validationModal && (
        <div className="modal-overlay" onClick={() => setValidationModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>New Validation</h3><button className="modal-close" onClick={() => setValidationModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Validation Type</label><select className="form-select" value={validationForm.validation_type} onChange={e => setValidationForm(f => ({ ...f, validation_type: e.target.value as ValidationCreate['validation_type'] }))}>{VALIDATION_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={validationForm.notes || ''} onChange={e => setValidationForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setValidationModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateValidation}>Create</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}