import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_application_milestones, create_milestone, update_milestone, delete_milestone } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, MilestoneResponse, MilestoneCreate, MilestoneUpdate } from '../types';
import { APPLICATION_STATUS_OPTIONS, APPLICATION_PRIORITY_OPTIONS, MILESTONE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [milestones, setMilestones] = useState<MilestoneResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [editMilestone, setEditMilestone] = useState<MilestoneResponse | null>(null);
  const [milestoneForm, setMilestoneForm] = useState<MilestoneCreate>({ name: '', due_date: '' });
  const [editMilestoneForm, setEditMilestoneForm] = useState<MilestoneUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [appData, milestonesData] = await Promise.all([
        get_application(id),
        list_application_milestones(id)
      ]);
      setApp(appData);
      setMilestones(milestonesData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEditApp = () => {
    if (!app) return;
    setEditForm({
      name: app.name,
      description: app.description || '',
      priority: app.priority,
      status: app.status,
      java_version: app.java_version || '',
      target_python_version: app.target_python_version,
      estimated_loc: app.estimated_loc || undefined,
      team_size: app.team_size || undefined,
      target_date: app.target_date,
      owner_name: app.owner_name || '',
      owner_email: app.owner_email || '',
      migration_progress: app.migration_progress
    });
    setShowEditModal(true);
  };
  const handleUpdateApp = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_application(id, editForm);
      setApp(updated);
      setShowEditModal(false);
      setToast('Application updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateMilestone = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await create_milestone(id, milestoneForm);
      setShowMilestoneModal(false);
      setMilestoneForm({ name: '', due_date: '' });
      setToast('Milestone created');
      const res = await list_application_milestones(id);
      setMilestones(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openEditMilestone = (m: MilestoneResponse) => {
    setEditMilestone(m);
    setEditMilestoneForm({
      name: m.name,
      description: m.description || '',
      due_date: m.due_date,
      status: m.status
    });
  };
  const handleUpdateMilestone = async () => {
    if (!editMilestone || !id) return;
    setSubmitting(true);
    try {
      await update_milestone(editMilestone.id, editMilestoneForm);
      setEditMilestone(null);
      setToast('Milestone updated');
      const res = await list_application_milestones(id);
      setMilestones(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteMilestone = async (m: MilestoneResponse) => {
    if (!window.confirm('Delete this milestone?') || !id) return;
    try {
      await delete_milestone(m.id);
      setToast('Milestone deleted');
      const res = await list_application_milestones(id);
      setMilestones(res.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error || !app) {
    return (
      <div>
        <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
        <div className="card"><p style={{ color: 'var(--status-rolled-back)' }}>Error: {error || 'Application not found'}</p></div>
      </div>
    );
  }
  const milestoneColumns: Column<MilestoneResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'due_date', header: 'Due Date' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span> }
  ];
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/applications')}>← Back to Applications</button>
      <div className="page-header">
        <h1 className="page-title">{app.name}</h1>
        <button className="btn btn-primary" onClick={openEditApp}>Edit Application</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill pill-${app.priority}`}>{app.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${app.status.replace('_', '-')}`}>{app.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Migration Progress</div>
            <div className="detail-value">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar" style={{ width: '100px' }}>
                  <div className="progress-fill" style={{ width: `${app.migration_progress}%` }}></div>
                </div>
                <span>{app.migration_progress}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Date</div>
            <div className="detail-value">{app.target_date}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Java Version</div>
            <div className="detail-value">{app.java_version || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Python Version</div>
            <div className="detail-value">{app.target_python_version}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated LOC</div>
            <div className="detail-value">{app.estimated_loc?.toLocaleString() || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Team Size</div>
            <div className="detail-value">{app.team_size || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Owner</div>
            <div className="detail-value">{app.owner_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Owner Email</div>
            <div className="detail-value">{app.owner_email || '-'}</div>
          </div>
        </div>
        {app.description && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{app.description}</div>
          </div>
        )}
      </div>
      <div className="section-header">
        <h2 className="section-title">Milestones</h2>
        <button className="btn btn-primary" onClick={() => setShowMilestoneModal(true)}>+ Add Milestone</button>
      </div>
      <div className="card">
        <DataTable
          data={milestones}
          columns={milestoneColumns}
          actions={(row) => (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => openEditMilestone(row)}>✏️</button>
              <button className="btn btn-danger btn-sm" onClick={() => handleDeleteMilestone(row)}>🗑️</button>
            </>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm(f => ({ ...f, priority: e.target.value as ApplicationUpdate['priority'] }))}>
                    {APPLICATION_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm(f => ({ ...f, status: e.target.value as ApplicationUpdate['status'] }))}>
                    {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Progress: {editForm.migration_progress}%</label>
                <input type="range" min="0" max="100" value={editForm.migration_progress || 0} onChange={(e) => setEditForm(f => ({ ...f, migration_progress: Number(e.target.value) }))} style={{ width: '100%' }} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Target Date</label>
                  <input type="date" className="form-input" value={editForm.target_date || ''} onChange={(e) => setEditForm(f => ({ ...f, target_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Team Size</label>
                  <input type="number" className="form-input" value={editForm.team_size || ''} onChange={(e) => setEditForm(f => ({ ...f, team_size: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateApp} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showMilestoneModal && (
        <div className="modal-overlay" onClick={() => setShowMilestoneModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Milestone</h2>
              <button className="modal-close" onClick={() => setShowMilestoneModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={milestoneForm.name} onChange={(e) => setMilestoneForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={milestoneForm.description || ''} onChange={(e) => setMilestoneForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Due Date</label>
                <input type="date" className="form-input" value={milestoneForm.due_date} onChange={(e) => setMilestoneForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowMilestoneModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateMilestone} disabled={submitting || !milestoneForm.name || !milestoneForm.due_date}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editMilestone && (
        <div className="modal-overlay" onClick={() => setEditMilestone(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Milestone</h2>
              <button className="modal-close" onClick={() => setEditMilestone(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editMilestoneForm.name || ''} onChange={(e) => setEditMilestoneForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editMilestoneForm.description || ''} onChange={(e) => setEditMilestoneForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={editMilestoneForm.due_date || ''} onChange={(e) => setEditMilestoneForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editMilestoneForm.status || ''} onChange={(e) => setEditMilestoneForm(f => ({ ...f, status: e.target.value as MilestoneUpdate['status'] }))}>
                    {MILESTONE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditMilestone(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateMilestone} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}