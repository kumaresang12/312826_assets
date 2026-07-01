import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';

const statusPillClass = (s: ProjectStatus) => {
  switch (s) {
    case 'planning': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'testing': return 'pill pill-orange';
    case 'completed': return 'pill pill-green';
    default: return 'pill pill-gray';
  }
};

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: '',
    status: (searchParams.get('status') as ProjectStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editProject, setEditProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', description: '', status: 'planning' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadProjects = async (params: ProjectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_projects(params);
      setProjects(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditProject(null);
    setForm({ name: '', description: '', status: 'planning' });
    setModalOpen(true);
  };

  const openEdit = (p: ProjectResponse) => {
    setEditProject(p);
    setForm({ name: p.name, description: p.description, cpp_source_path: p.cpp_source_path || '', laravel_target_path: p.laravel_target_path || '', status: p.status });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editProject) {
        const data: ProjectUpdate = { ...form };
        await update_project(editProject.id, data);
        setToast('Project updated');
      } else {
        await create_project(form);
        setToast('Project created');
      }
      setModalOpen(false);
      loadProjects(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      setToast('Project deleted');
      loadProjects(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={statusPillClass(v as ProjectStatus)}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress_percentage', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'entity_count', header: 'Entities' },
    { key: 'test_pass_rate', header: 'Pass Rate', render: (v) => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProjectStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <p>No projects found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create First Project</button>
          </div>
        ) : (
          <>
            <DataTable
              data={projects}
              columns={columns}
              onRowClick={p => navigate(`/projects/${p.id}`)}
              getRowId={p => p.id}
              actions={p => (
                <div className="actions">
                  <button className="btn btn-icon" onClick={() => openEdit(p)} title="Edit">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button className="btn btn-icon" onClick={() => handleDelete(p.id)} title="Delete">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {projects.length} of {total}</span>
              <div className="pagination-buttons">
                <button
                  className="btn btn-secondary"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                >Previous</button>
                <button
                  className="btn btn-secondary"
                  disabled={projects.length < (filters.page_size || 20)}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                >Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editProject ? 'Edit Project' : 'New Project'}</h3>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">C++ Source Path</label>
                <input className="form-input" value={form.cpp_source_path || ''} onChange={e => setForm(f => ({ ...f, cpp_source_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Laravel Target Path</label>
                <input className="form-input" value={form.laravel_target_path || ''} onChange={e => setForm(f => ({ ...f, laravel_target_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.description}>
                {saving ? 'Saving...' : editProject ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}