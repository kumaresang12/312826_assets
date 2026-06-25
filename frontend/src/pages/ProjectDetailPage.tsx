import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';
import type { ProjectResponse, ProjectUpdate, ProjectStatus } from '../types';
import WavesPage from './WavesPage';
const statusPillClass = (s: ProjectStatus) => {
  switch (s) {
    case 'planning': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'on_hold': return 'pill pill-yellow';
    default: return 'pill pill-gray';
  }
};
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ProjectUpdate>({
    name: '',
    description: '',
    status: 'planning',
    repository_url: '',
    target_completion_date: '',
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_project(id);
        setProject(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!project) return;
    setEditForm({
      name: project.name,
      description: project.description || '',
      status: project.status,
      repository_url: project.repository_url || '',
      target_completion_date: project.target_completion_date || '',
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!project || !id) return;
    setSubmitting(true);
    try {
      const updated = await update_project(id, {
        ...editForm,
        description: editForm.description || undefined,
        repository_url: editForm.repository_url || undefined,
        target_completion_date: editForm.target_completion_date || undefined,
      });
      setProject(updated);
      setShowEditModal(false);
      setToast('Project updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading project...
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  if (!project) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>
            ← Back
          </button>
          <h1 className="detail-title">{project.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditModal}>Edit Project</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={statusPillClass(project.status)}>{project.status.replace('_', ' ')}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Java Version</div>
            <div className="detail-value">{project.java_version}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Python</div>
            <div className="detail-value">{project.target_python_version}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated LOC</div>
            <div className="detail-value">{project.estimated_lines_of_code.toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Completion</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ width: 150 }}>
                <div className="progress-fill" style={{ width: `${project.completion_percentage}%` }}></div>
              </div>
              <div className="progress-text">{project.completion_percentage}%</div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Date</div>
            <div className="detail-value">{project.target_completion_date || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Repository</div>
            <div className="detail-value">
              {project.repository_url ? (
                <a href={project.repository_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>
                  {project.repository_url}
                </a>
              ) : '—'}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(project.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        {project.description && (
          <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{project.description}</div>
          </div>
        )}
      </div>
      <div className="card">
        <WavesPage projectId={project.id} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ProjectStatus })}
                >
                  {PROJECT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.repository_url}
                  onChange={(e) => setEditForm({ ...editForm, repository_url: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.target_completion_date}
                  onChange={(e) => setEditForm({ ...editForm, target_completion_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting || !editForm.name}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}