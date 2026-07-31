import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_components, create_component, update_component, delete_component } from '../api-client';
import { APP_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS, COMPLEXITY_OPTIONS, COMPONENT_STATUS_OPTIONS } from '../types';
import type { ApplicationResponse, ApplicationUpdate, ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, AppType, ApplicationStatus, Complexity, ComponentStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCompModal, setShowCompModal] = useState(false);
  const [editComp, setEditComp] = useState<ComponentResponse | null>(null);
  const [appForm, setAppForm] = useState<ApplicationUpdate>({});
  const [compForm, setCompForm] = useState<ComponentCreate>({ name: '', application_id: '', complexity: 'low' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appData, compData] = await Promise.all([
        get_application(id),
        list_components({ application_id: id }),
      ]);
      setApp(appData);
      setComponents(compData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditApp = () => {
    if (!app) return;
    setAppForm({
      name: app.name,
      description: app.description,
      app_type: app.app_type,
      status: app.status,
      angular_version: app.angular_version,
      total_components: app.total_components,
      progress_percentage: app.progress_percentage,
      target_completion_date: app.target_completion_date,
      tech_lead: app.tech_lead,
    });
    setShowEditModal(true);
  };
  const handleUpdateApp = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_application(id, appForm);
      setToast('Application updated');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openCreateComp = () => {
    setEditComp(null);
    setCompForm({ name: '', application_id: id || '', complexity: 'low' });
    setShowCompModal(true);
  };
  const openEditComp = (comp: ComponentResponse) => {
    setEditComp(comp);
    setCompForm({
      name: comp.name,
      description: comp.description,
      application_id: comp.application_id,
      angular_path: comp.angular_path,
      react_path: comp.react_path,
      complexity: comp.complexity,
      phase: comp.phase,
      estimated_hours: comp.estimated_hours,
      assigned_to: comp.assigned_to,
    });
    setShowCompModal(true);
  };
  const handleSubmitComp = async () => {
    setSubmitting(true);
    try {
      if (editComp) {
        const updateData: ComponentUpdate = { ...compForm };
        await update_component(editComp.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(compForm);
        setToast('Component created');
      }
      setShowCompModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteComp = async (comp: ComponentResponse) => {
    if (!window.confirm(`Delete "${comp.name}"?`)) return;
    try {
      await delete_component(comp.id);
      setToast('Component deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const classes: Record<ApplicationStatus, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', on_hold: 'pill-orange',
    };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getCompStatusPill = (status: ComponentStatus) => {
    const classes: Record<ComponentStatus, string> = {
      pending: 'pill-gray', in_progress: 'pill-blue', code_review: 'pill-purple', testing: 'pill-yellow', completed: 'pill-green',
    };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getComplexityPill = (c: Complexity) => {
    const classes: Record<Complexity, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${classes[c]}`}>{c}</span>;
  };
  const compColumns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'complexity', header: 'Complexity', render: (_, row) => getComplexityPill(row.complexity) },
    { key: 'status', header: 'Status', render: (_, row) => getCompStatusPill(row.status) },
    { key: 'phase', header: 'Phase' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${v}%` },
    { key: 'assigned_to', header: 'Assigned To' },
    { key: 'estimated_hours', header: 'Est. Hours' },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!app) return <div className="error-message">Application not found</div>;
  return (
    <div>
      <div className="detail-header">
        <button className="btn btn-secondary" onClick={() => navigate('/applications')}>← Back</button>
        <h1 className="page-title">{app.name}</h1>
        <button className="btn btn-primary" onClick={openEditApp}>Edit</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><label>App Type</label><p>{app.app_type.replace('_', ' ')}</p></div>
          <div className="detail-item"><label>Status</label><p>{getStatusPill(app.status)}</p></div>
          <div className="detail-item"><label>Angular Version</label><p>{app.angular_version || '-'}</p></div>
          <div className="detail-item"><label>Tech Lead</label><p>{app.tech_lead || '-'}</p></div>
          <div className="detail-item"><label>Total Components</label><p>{app.total_components}</p></div>
          <div className="detail-item"><label>Migrated Components</label><p>{app.migrated_components}</p></div>
          <div className="detail-item"><label>Target Date</label><p>{app.target_completion_date ? new Date(app.target_completion_date).toLocaleDateString() : '-'}</p></div>
          <div className="detail-item"><label>Progress</label><p>
            <div className="progress-bar" style={{ width: '150px' }}>
              <div className="progress-fill" style={{ width: `${app.progress_percentage}%` }} />
            </div>
            <div className="progress-text">{app.progress_percentage}%</div>
          </p></div>
        </div>
        {app.description && <div style={{ padding: '0 1.5rem 1.5rem' }}><label style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Description</label><p>{app.description}</p></div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="section-title" style={{ margin: 0 }}>Components</h2>
        <button className="btn btn-primary" onClick={openCreateComp}>+ Add Component</button>
      </div>
      <div className="card">
        <DataTable
          data={components}
          columns={compColumns}
          emptyMessage="No components found for this application."
          actions={(row) => (
            <>
              <button className="btn-icon" onClick={() => openEditComp(row)} title="Edit">✏️</button>
              <button className="btn-icon" onClick={() => handleDeleteComp(row)} title="Delete">🗑️</button>
            </>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={appForm.name || ''} onChange={(e) => setAppForm({ ...appForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={appForm.description || ''} onChange={(e) => setAppForm({ ...appForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">App Type</label>
                <select className="form-select" value={appForm.app_type || ''} onChange={(e) => setAppForm({ ...appForm, app_type: e.target.value as AppType })}>
                  {APP_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={appForm.status || ''} onChange={(e) => setAppForm({ ...appForm, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Version</label>
                <input className="form-input" value={appForm.angular_version || ''} onChange={(e) => setAppForm({ ...appForm, angular_version: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input className="form-input" value={appForm.tech_lead || ''} onChange={(e) => setAppForm({ ...appForm, tech_lead: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input className="form-input" type="date" value={appForm.target_completion_date || ''} onChange={(e) => setAppForm({ ...appForm, target_completion_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateApp} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showCompModal && (
        <div className="modal-overlay" onClick={() => setShowCompModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editComp ? 'Edit Component' : 'Add Component'}</h2>
              <button className="btn-icon" onClick={() => setShowCompModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={compForm.name} onChange={(e) => setCompForm({ ...compForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={compForm.description || ''} onChange={(e) => setCompForm({ ...compForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={compForm.complexity} onChange={(e) => setCompForm({ ...compForm, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              {editComp && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(compForm as ComponentUpdate).status || ''} onChange={(e) => setCompForm({ ...compForm, status: e.target.value as ComponentStatus } as ComponentCreate)}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={compForm.phase ?? ''} onChange={(e) => setCompForm({ ...compForm, phase: e.target.value ? Number(e.target.value) : undefined })}>
                  <option value="">Select phase</option>
                  {[0, 1, 2, 3, 4].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={compForm.angular_path || ''} onChange={(e) => setCompForm({ ...compForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={compForm.react_path || ''} onChange={(e) => setCompForm({ ...compForm, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={compForm.estimated_hours ?? ''} onChange={(e) => setCompForm({ ...compForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={compForm.assigned_to || ''} onChange={(e) => setCompForm({ ...compForm, assigned_to: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCompModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmitComp} disabled={submitting || !compForm.name}>{submitting ? 'Saving...' : editComp ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}