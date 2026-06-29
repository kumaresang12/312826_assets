import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project, list_components, create_component, update_component, delete_component } from '../api-client';
import type { ProjectResponse, ProjectUpdate, ComponentResponse, ComponentCreate, ComponentUpdate, ProjectStatus, ComponentStatus, ComponentType, Complexity } from '../types';
import { PROJECT_STATUS_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<ProjectStatus, string> = {
  planning: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  completed: 'pill-green',
  on_hold: 'pill-orange',
};
const compStatusColors: Record<ComponentStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  migrated: 'pill-teal',
  tested: 'pill-yellow',
  verified: 'pill-green',
};
const typeColors: Record<ComponentType, string> = {
  page: 'pill-purple',
  component: 'pill-blue',
  service: 'pill-green',
  directive: 'pill-orange',
  pipe: 'pill-pink',
};
const complexityColors: Record<Complexity, string> = {
  low: 'pill-green',
  medium: 'pill-yellow',
  high: 'pill-red',
};
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCompModal, setShowCompModal] = useState(false);
  const [editingComp, setEditingComp] = useState<ComponentResponse | null>(null);
  const [editForm, setEditForm] = useState<ProjectUpdate>({});
  const [compForm, setCompForm] = useState<ComponentCreate>({ project_id: id || '', name: '', component_type: 'component', angular_path: '' });
  const [editCompForm, setEditCompForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [projData, compData] = await Promise.all([
        get_project(id),
        list_components({ project_id: id }),
      ]);
      setProject(projData);
      setComponents(compData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    loadData();
  }, [loadData]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleUpdateProject = async () => {
    if (!project) return;
    setSaving(true);
    try {
      const updated = await update_project(project.id, editForm);
      setProject(updated);
      setShowEditModal(false);
      setToast('Project updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCreateComp = async () => {
    setSaving(true);
    try {
      const created = await create_component({ ...compForm, project_id: id || '' });
      setComponents((prev) => [created, ...prev]);
      setShowCompModal(false);
      setCompForm({ project_id: id || '', name: '', component_type: 'component', angular_path: '' });
      setToast('Component created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdateComp = async () => {
    if (!editingComp) return;
    setSaving(true);
    try {
      const updated = await update_component(editingComp.id, editCompForm);
      setComponents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditingComp(null);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteComp = async (compId: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(compId);
      setComponents((prev) => prev.filter((c) => c.id !== compId));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getProgressClass = (percent: number) => {
    if (percent < 34) return 'progress-low';
    if (percent < 67) return 'progress-medium';
    return 'progress-high';
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: (val) => <span className={`pill ${typeColors[val as ComponentType]}`}>{val}</span> },
    { key: 'status', header: 'Status', render: (val) => <span className={`pill ${compStatusColors[val as ComponentStatus]}`}>{(val as string).replace('_', ' ')}</span> },
    { key: 'complexity', header: 'Complexity', render: (val) => val ? <span className={`pill ${complexityColors[val as Complexity]}`}>{val}</span> : '-' },
    { key: 'assigned_to', header: 'Assigned To', render: (val) => val || '-' },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!project) return <div className="error-message">Project not found</div>;
  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Projects</button>
      <div className="page-header">
        <h1 className="page-title">{project.name}</h1>
        <button className="btn btn-primary" onClick={() => { setEditForm({ name: project.name, description: project.description || '', status: project.status, target_date: project.target_date || '', repository_url: project.repository_url || '', notes: project.notes || '' }); setShowEditModal(true); }}>Edit Project</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusColors[project.status]}`}>{project.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Migration</div>
            <div className="detail-value">{project.angular_version} → {project.vue_version}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ width: '150px', marginBottom: '0.25rem' }}>
                <div className={`progress-fill ${getProgressClass(project.progress_percent)}`} style={{ width: `${project.progress_percent}%` }} />
              </div>
              {project.progress_percent}%
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Components</div>
            <div className="detail-value">{project.migrated_components} / {project.total_components} migrated</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Date</div>
            <div className="detail-value">{project.target_date ? new Date(project.target_date).toLocaleDateString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Repository</div>
            <div className="detail-value">{project.repository_url ? <a href={project.repository_url} target="_blank" rel="noopener noreferrer">{project.repository_url}</a> : '-'}</div>
          </div>
        </div>
        {project.description && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{project.description}</div>
          </div>
        )}
        {project.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{project.notes}</div>
          </div>
        )}
      </div>
      <div className="page-header">
        <h2 className="section-title">Components</h2>
        <button className="btn btn-primary" onClick={() => setShowCompModal(true)}>+ Add Component</button>
      </div>
      <div className="card">
        <DataTable
          data={components}
          columns={columns}
          actions={(row) => (
            <>
              <button className="btn btn-icon" onClick={() => { setEditingComp(row); setEditCompForm({ name: row.name, vue_path: row.vue_path || '', status: row.status, complexity: row.complexity || undefined, dependencies: row.dependencies || '', notes: row.notes || '', assigned_to: row.assigned_to || '' }); }}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDeleteComp(row.id)}>🗑️</button>
            </>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Project</h3>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={editForm.target_date || ''} onChange={(e) => setEditForm({ ...editForm, target_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={editForm.repository_url || ''} onChange={(e) => setEditForm({ ...editForm, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateProject} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showCompModal && (
        <div className="modal-overlay" onClick={() => setShowCompModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Component</h3>
              <button className="btn btn-icon" onClick={() => setShowCompModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={compForm.name} onChange={(e) => setCompForm({ ...compForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-select" value={compForm.component_type} onChange={(e) => setCompForm({ ...compForm, component_type: e.target.value as ComponentType })}>
                  {COMPONENT_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={compForm.angular_path} onChange={(e) => setCompForm({ ...compForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Vue Path</label>
                <input className="form-input" value={compForm.vue_path || ''} onChange={(e) => setCompForm({ ...compForm, vue_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={compForm.complexity || ''} onChange={(e) => setCompForm({ ...compForm, complexity: e.target.value as Complexity || undefined })}>
                  <option value="">Select complexity</option>
                  {COMPLEXITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input className="form-input" value={compForm.dependencies || ''} onChange={(e) => setCompForm({ ...compForm, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={compForm.notes || ''} onChange={(e) => setCompForm({ ...compForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCompModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateComp} disabled={saving || !compForm.name || !compForm.angular_path}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingComp && (
        <div className="modal-overlay" onClick={() => setEditingComp(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="btn btn-icon" onClick={() => setEditingComp(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editCompForm.name || ''} onChange={(e) => setEditCompForm({ ...editCompForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Vue Path</label>
                <input className="form-input" value={editCompForm.vue_path || ''} onChange={(e) => setEditCompForm({ ...editCompForm, vue_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editCompForm.status || ''} onChange={(e) => setEditCompForm({ ...editCompForm, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editCompForm.complexity || ''} onChange={(e) => setEditCompForm({ ...editCompForm, complexity: e.target.value as Complexity || undefined })}>
                  <option value="">Select complexity</option>
                  {COMPLEXITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input className="form-input" value={editCompForm.dependencies || ''} onChange={(e) => setEditCompForm({ ...editCompForm, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editCompForm.assigned_to || ''} onChange={(e) => setEditCompForm({ ...editCompForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editCompForm.notes || ''} onChange={(e) => setEditCompForm({ ...editCompForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingComp(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateComp} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}