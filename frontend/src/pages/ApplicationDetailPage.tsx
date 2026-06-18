import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, create_deployment, list_waves } from '../api-client';
import type { Application, ApplicationUpdate, DeploymentCreate, Wave, Criticality, ApplicationStatus, Environment, DeploymentStrategy } from '../types';
import { CRITICALITY_OPTIONS, APPLICATION_STATUS_OPTIONS, ENVIRONMENT_OPTIONS, DEPLOYMENT_STRATEGY_OPTIONS } from '../types';

function getCriticalityPill(c: string) {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${map[c] || 'pill-gray'}`}>{c}</span>;
}

function getStatusPill(s: string) {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', failed: 'pill-red', rolled_back: 'pill-yellow' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
}

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<Application | null>(null);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showDeploy, setShowDeploy] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [deployForm, setDeployForm] = useState<DeploymentCreate>({ application_id: '', environment: 'dev', image_tag: '', deployment_strategy: 'rolling' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_application(id);
        setApp(data);
        setDeployForm(f => ({ ...f, application_id: id }));
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    const loadWaves = async () => {
      try {
        const res = await list_waves({ page_size: 100 });
        setWaves(res.items);
      } catch (e) { /* ignore */ }
    };
    loadWaves();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!app) return;
    setEditForm({
      name: app.name,
      description: app.description || '',
      criticality: app.criticality,
      status: app.status,
      source_environment: app.source_environment || '',
      repository_url: app.repository_url || '',
      wave_id: app.wave_id,
      team_owner: app.team_owner || '',
      tech_stack: app.tech_stack || '',
      ecr_repository: app.ecr_repository || '',
      helm_chart_path: app.helm_chart_path || '',
    });
    setShowEdit(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_application(id, editForm);
      setApp(updated);
      setShowEdit(false);
      setToast('Application updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeploy = async () => {
    setSubmitting(true);
    try {
      await create_deployment(deployForm);
      setShowDeploy(false);
      setDeployForm({ application_id: id || '', environment: 'dev', image_tag: '', deployment_strategy: 'rolling' });
      setToast('Deployment triggered');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!app) return <div className="card">Application not found</div>;

  return (
    <div>
      <div className="detail-header">
        <div>
          <h2>{app.name}</h2>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            {getCriticalityPill(app.criticality)}
            {getStatusPill(app.status)}
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={() => setShowDeploy(true)}>Deploy</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="label">Description</div>
            <div className="value">{app.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">Wave</div>
            <div className="value">{app.wave_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">Team Owner</div>
            <div className="value">{app.team_owner || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">Tech Stack</div>
            <div className="value">{app.tech_stack || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">Source Environment</div>
            <div className="value">{app.source_environment || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">Repository URL</div>
            <div className="value">{app.repository_url || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">ECR Repository</div>
            <div className="value">{app.ecr_repository || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">Helm Chart Path</div>
            <div className="value">{app.helm_chart_path || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">Created</div>
            <div className="value">{new Date(app.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="label">Updated</div>
            <div className="value">{new Date(app.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Application</h3>
              <button onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input type="text" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Criticality</label>
                <select value={editForm.criticality || ''} onChange={e => setEditForm(f => ({ ...f, criticality: e.target.value as Criticality }))}>
                  {CRITICALITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Wave</label>
                <select value={editForm.wave_id || ''} onChange={e => setEditForm(f => ({ ...f, wave_id: e.target.value || null }))}>
                  <option value="">None</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Team Owner</label>
                <input type="text" value={editForm.team_owner || ''} onChange={e => setEditForm(f => ({ ...f, team_owner: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Tech Stack</label>
                <input type="text" value={editForm.tech_stack || ''} onChange={e => setEditForm(f => ({ ...f, tech_stack: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>ECR Repository</label>
                <input type="text" value={editForm.ecr_repository || ''} onChange={e => setEditForm(f => ({ ...f, ecr_repository: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Helm Chart Path</label>
                <input type="text" value={editForm.helm_chart_path || ''} onChange={e => setEditForm(f => ({ ...f, helm_chart_path: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showDeploy && (
        <div className="modal-overlay" onClick={() => setShowDeploy(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>New Deployment</h3>
              <button onClick={() => setShowDeploy(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="required">Environment</label>
                <select value={deployForm.environment} onChange={e => setDeployForm(f => ({ ...f, environment: e.target.value as Environment }))}>
                  {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="required">Image Tag</label>
                <input type="text" value={deployForm.image_tag} onChange={e => setDeployForm(f => ({ ...f, image_tag: e.target.value }))} placeholder="e.g., v1.2.3" />
              </div>
              <div className="form-group">
                <label>Commit SHA</label>
                <input type="text" value={deployForm.commit_sha || ''} onChange={e => setDeployForm(f => ({ ...f, commit_sha: e.target.value }))} placeholder="e.g., abc1234" />
              </div>
              <div className="form-group">
                <label>Deployment Strategy</label>
                <select value={deployForm.deployment_strategy || 'rolling'} onChange={e => setDeployForm(f => ({ ...f, deployment_strategy: e.target.value as DeploymentStrategy }))}>
                  {DEPLOYMENT_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDeploy(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDeploy} disabled={submitting || !deployForm.image_tag}>{submitting ? 'Deploying...' : 'Deploy'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}