import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project, create_step, update_step, delete_step } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ProjectDetailResponse, StepResponse, ProjectUpdateRequest, StepCreateRequest, StepUpdateRequest, ProjectStatus, StepStatus } from '../types';
import { PROJECT_STATUS_OPTIONS, STEP_STATUS_OPTIONS } from '../types';
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showStepModal, setShowStepModal] = useState(false);
  const [editingStep, setEditingStep] = useState<StepResponse | null>(null);
  const [projectForm, setProjectForm] = useState<ProjectUpdateRequest>({ name: '', description: '', status: 'Active' });
  const [stepForm, setStepForm] = useState<StepCreateRequest>({ name: '', description: '', status: 'Not Started' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadProject = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const res = await get_project(id);
      setProject(res);
    } catch (e) {
      setError((e as Error).message || 'Failed to load project');
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    loadProject();
  }, [loadProject]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditProjectModal = () => {
    if (!project) return;
    setProjectForm({ name: project.name, description: project.description || '', status: project.status });
    setShowProjectModal(true);
  };
  const handleUpdateProject = async () => {
    if (!id || !projectForm.name?.trim()) {
      setToast('Name is required');
      return;
    }
    setSaving(true);
    try {
      await update_project(id, projectForm);
      setToast('Project updated');
      setShowProjectModal(false);
      loadProject();
    } catch (e) {
      setToast((e as Error).message || 'Failed to update project');
    } finally {
      setSaving(false);
    }
  };
  const openCreateStepModal = () => {
    setEditingStep(null);
    setStepForm({ name: '', description: '', status: 'Not Started' });
    setShowStepModal(true);
  };
  const openEditStepModal = (step: StepResponse) => {
    setEditingStep(step);
    setStepForm({ name: step.name, description: step.description || '', status: step.status });
    setShowStepModal(true);
  };
  const handleSaveStep = async () => {
    if (!stepForm.name?.trim()) {
      setToast('Step name is required');
      return;
    }
    setSaving(true);
    try {
      if (editingStep) {
        const body: StepUpdateRequest = { name: stepForm.name, description: stepForm.description, status: stepForm.status };
        await update_step(editingStep.id, body);
        setToast('Step updated');
      } else if (id) {
        await create_step(id, stepForm);
        setToast('Step created');
      }
      setShowStepModal(false);
      loadProject();
    } catch (e) {
      setToast((e as Error).message || 'Failed to save step');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteStep = async (stepId: string) => {
    if (!window.confirm('Are you sure you want to delete this step?')) return;
    try {
      await delete_step(stepId);
      setToast('Step deleted');
      loadProject();
    } catch (e) {
      setToast((e as Error).message || 'Failed to delete step');
    }
  };
  const getStatusPill = (status: ProjectStatus) => {
    switch (status) {
      case 'Active': return 'pill-green';
      case 'On Hold': return 'pill-yellow';
      case 'Completed': return 'pill-blue';
      case 'Archived': return 'pill-gray';
      default: return 'pill-gray';
    }
  };
  const getStepStatusPill = (status: StepStatus) => {
    switch (status) {
      case 'Not Started': return 'pill-gray';
      case 'In Progress': return 'pill-blue';
      case 'Completed': return 'pill-green';
      case 'Blocked': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    );
  }
  if (error || !project) {
    return (
      <div className="error-state">
        <p className="error-state-text">{error || 'Project not found'}</p>
        <button className="btn btn-primary" onClick={() => navigate('/projects')}>Back to Projects</button>
      </div>
    );
  }
  const stepColumns: Column<StepResponse>[] = [
    { key: 'name', header: 'Step Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${getStepStatusPill(value as StepStatus)}`}>{value as string}</span>
    },
    { key: 'task_count', header: 'Tasks' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => openEditStepModal(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button className="btn btn-icon" onClick={() => handleDeleteStep(row.id)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3,6 5,6 21,6"/>
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          Back
        </button>
      </div>
      <div className="card detail-card">
        <div className="page-header">
          <h1 className="page-title">{project.name}</h1>
          <button className="btn btn-secondary" onClick={openEditProjectModal}>Edit Project</button>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <label>Client</label>
            <span>{project.client_name}</span>
          </div>
          <div className="detail-item">
            <label>Status</label>
            <span className={`pill ${getStatusPill(project.status)}`}>{project.status}</span>
          </div>
          <div className="detail-item">
            <label>Created</label>
            <span>{formatDate(project.created_at)}</span>
          </div>
          <div className="detail-item">
            <label>Updated</label>
            <span>{formatDate(project.updated_at)}</span>
          </div>
        </div>
        {project.description && (
          <div className="detail-item" style={{ marginBottom: 'var(--spacing-lg)' }}>
            <label>Description</label>
            <span>{project.description}</span>
          </div>
        )}
        <div className="section-header">
          <h2 className="section-title">Steps</h2>
          <button className="btn btn-primary" onClick={openCreateStepModal}>+ Add Step</button>
        </div>
        <DataTable<StepResponse>
          data={project.steps}
          columns={stepColumns}
          emptyMessage="No steps yet. Add your first step."
        />
      </div>
      {showProjectModal && (
        <div className="modal-overlay" onClick={() => setShowProjectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Project</h3>
              <button className="modal-close" onClick={() => setShowProjectModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={projectForm.name || ''}
                  onChange={(e) => setProjectForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={projectForm.description || ''}
                  onChange={(e) => setProjectForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={projectForm.status || 'Active'}
                  onChange={(e) => setProjectForm(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
                >
                  {PROJECT_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowProjectModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateProject} disabled={saving}>
                {saving ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showStepModal && (
        <div className="modal-overlay" onClick={() => setShowStepModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingStep ? 'Edit Step' : 'Create Step'}</h3>
              <button className="modal-close" onClick={() => setShowStepModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={stepForm.name || ''}
                  onChange={(e) => setStepForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={stepForm.description || ''}
                  onChange={(e) => setStepForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={stepForm.status || 'Not Started'}
                  onChange={(e) => setStepForm(prev => ({ ...prev, status: e.target.value as StepStatus }))}
                >
                  {STEP_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStepModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveStep} disabled={saving}>
                {saving ? 'Saving...' : editingStep ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}