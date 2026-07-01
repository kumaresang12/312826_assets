import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project, list_entities, create_entity, update_entity, delete_entity } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectUpdate, EntityResponse, EntityCreate, EntityUpdate, MigrationStatus, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';

const statusPillClass = (s: ProjectStatus) => {
  switch (s) {
    case 'planning': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'testing': return 'pill pill-orange';
    case 'completed': return 'pill pill-green';
    default: return 'pill pill-gray';
  }
};

const migrationPillClass = (s: MigrationStatus) => {
  switch (s) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'migrated': return 'pill pill-yellow';
    case 'verified': return 'pill pill-green';
    default: return 'pill pill-gray';
  }
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [entities, setEntities] = useState<EntityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [entityModalOpen, setEntityModalOpen] = useState(false);
  const [editEntity, setEditEntity] = useState<EntityResponse | null>(null);
  const [projectForm, setProjectForm] = useState<ProjectUpdate>({});
  const [entityForm, setEntityForm] = useState<EntityCreate>({ project_id: '', cpp_class_name: '', laravel_model_name: '', table_name: '', migration_status: 'pending' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [proj, ents] = await Promise.all([get_project(id), list_entities({ project_id: id, page_size: 100 })]);
      setProject(proj);
      setEntities(ents.items);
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

  const openProjectEdit = () => {
    if (!project) return;
    setProjectForm({
      name: project.name,
      description: project.description,
      cpp_source_path: project.cpp_source_path || '',
      laravel_target_path: project.laravel_target_path || '',
      status: project.status,
      progress_percentage: project.progress_percentage,
    });
    setProjectModalOpen(true);
  };

  const handleProjectSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_project(id, projectForm);
      setToast('Project updated');
      setProjectModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openEntityCreate = () => {
    setEditEntity(null);
    setEntityForm({ project_id: id || '', cpp_class_name: '', laravel_model_name: '', table_name: '', migration_status: 'pending' });
    setEntityModalOpen(true);
  };

  const openEntityEdit = (e: EntityResponse) => {
    setEditEntity(e);
    setEntityForm({
      project_id: e.project_id,
      cpp_class_name: e.cpp_class_name,
      laravel_model_name: e.laravel_model_name,
      table_name: e.table_name,
      cpp_code_snippet: e.cpp_code_snippet || '',
      laravel_code_snippet: e.laravel_code_snippet || '',
      migration_status: e.migration_status,
      notes: e.notes || '',
    });
    setEntityModalOpen(true);
  };

  const handleEntitySubmit = async () => {
    setSaving(true);
    try {
      if (editEntity) {
        const data: EntityUpdate = {
          cpp_class_name: entityForm.cpp_class_name,
          laravel_model_name: entityForm.laravel_model_name,
          table_name: entityForm.table_name,
          cpp_code_snippet: entityForm.cpp_code_snippet,
          laravel_code_snippet: entityForm.laravel_code_snippet,
          migration_status: entityForm.migration_status,
          notes: entityForm.notes,
        };
        await update_entity(editEntity.id, data);
        setToast('Entity updated');
      } else {
        await create_entity(entityForm);
        setToast('Entity created');
      }
      setEntityModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEntityDelete = async (entityId: string) => {
    if (!window.confirm('Delete this entity?')) return;
    try {
      await delete_entity(entityId);
      setToast('Entity deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const entityColumns: Column<EntityResponse>[] = [
    { key: 'cpp_class_name', header: 'C++ Class' },
    { key: 'laravel_model_name', header: 'Laravel Model' },
    { key: 'table_name', header: 'Table' },
    { key: 'migration_status', header: 'Status', render: (v) => <span className={migrationPillClass(v as MigrationStatus)}>{String(v).replace('_', ' ')}</span> },
    { key: 'test_count', header: 'Tests' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!project) return <div className="empty-state"><p>Project not found.</p></div>;

  return (
    <div>
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate('/projects')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
          Back to Projects
        </button>
      </div>
      <div className="page-header">
        <h1 className="page-title">{project.name}</h1>
        <button className="btn btn-secondary" onClick={openProjectEdit}>Edit Project</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={statusPillClass(project.status)}>{project.status.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Progress</div>
              <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar"><div className="progress-fill" style={{ width: `${project.progress_percentage}%` }} /></div>
                {project.progress_percentage}%
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{project.description}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Test Pass Rate</div>
              <div className="detail-value">{project.test_pass_rate !== null ? `${project.test_pass_rate.toFixed(1)}%` : 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">C++ Source Path</div>
              <div className="detail-value">{project.cpp_source_path || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Laravel Target Path</div>
              <div className="detail-value">{project.laravel_target_path || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(project.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(project.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="page-header">
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Entities ({entities.length})</h2>
        <button className="btn btn-primary" onClick={openEntityCreate}>+ Add Entity</button>
      </div>
      <div className="card">
        {entities.length === 0 ? (
          <div className="empty-state">
            <p>No entities for this project.</p>
            <button className="btn btn-primary" onClick={openEntityCreate}>Add First Entity</button>
          </div>
        ) : (
          <DataTable
            data={entities}
            columns={entityColumns}
            getRowId={e => e.id}
            actions={e => (
              <div className="actions">
                <button className="btn btn-icon" onClick={() => openEntityEdit(e)} title="Edit">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button className="btn btn-icon" onClick={() => handleEntityDelete(e.id)} title="Delete">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            )}
          />
        )}
      </div>
      {projectModalOpen && (
        <div className="modal-overlay" onClick={() => setProjectModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Project</h3>
              <button className="btn btn-icon" onClick={() => setProjectModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={projectForm.name || ''} onChange={e => setProjectForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={projectForm.description || ''} onChange={e => setProjectForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">C++ Source Path</label>
                <input className="form-input" value={projectForm.cpp_source_path || ''} onChange={e => setProjectForm(f => ({ ...f, cpp_source_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Laravel Target Path</label>
                <input className="form-input" value={projectForm.laravel_target_path || ''} onChange={e => setProjectForm(f => ({ ...f, laravel_target_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={projectForm.status} onChange={e => setProjectForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={projectForm.progress_percentage ?? 0} onChange={e => setProjectForm(f => ({ ...f, progress_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setProjectModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleProjectSubmit} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {entityModalOpen && (
        <div className="modal-overlay" onClick={() => setEntityModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editEntity ? 'Edit Entity' : 'Add Entity'}</h3>
              <button className="btn btn-icon" onClick={() => setEntityModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">C++ Class Name</label>
                <input className="form-input" value={entityForm.cpp_class_name} onChange={e => setEntityForm(f => ({ ...f, cpp_class_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Laravel Model Name</label>
                <input className="form-input" value={entityForm.laravel_model_name} onChange={e => setEntityForm(f => ({ ...f, laravel_model_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Table Name</label>
                <input className="form-input" value={entityForm.table_name} onChange={e => setEntityForm(f => ({ ...f, table_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">C++ Code Snippet</label>
                <textarea className="form-textarea code" value={entityForm.cpp_code_snippet || ''} onChange={e => setEntityForm(f => ({ ...f, cpp_code_snippet: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Laravel Code Snippet</label>
                <textarea className="form-textarea code" value={entityForm.laravel_code_snippet || ''} onChange={e => setEntityForm(f => ({ ...f, laravel_code_snippet: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Migration Status</label>
                <select className="form-select" value={entityForm.migration_status} onChange={e => setEntityForm(f => ({ ...f, migration_status: e.target.value as MigrationStatus }))}>
                  {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={entityForm.notes || ''} onChange={e => setEntityForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEntityModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEntitySubmit} disabled={saving || !entityForm.cpp_class_name || !entityForm.laravel_model_name || !entityForm.table_name}>
                {saving ? 'Saving...' : editEntity ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}