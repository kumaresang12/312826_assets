import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
const statusColors: Record<ProjectStatus, string> = {
  planning: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  completed: 'pill-green',
  on_hold: 'pill-orange'
};
function formatDate(d: string | null): string {
  if (!d) return '-';
  const date = new Date(d);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHrs < 1) return 'Just now';
  if (diffHrs < 24) return `${diffHrs} hours ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString();
}
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', source_repository: '', target_repository: '', status: 'planning' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async (p: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects(p);
      setProjects(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', source_repository: '', target_repository: '', status: 'planning' });
    setShowModal(true);
  };
  const openEdit = (p: ProjectResponse) => {
    setEditItem(p);
    setForm({
      name: p.name,
      description: p.description,
      source_repository: p.source_repository,
      target_repository: p.target_repository,
      target_date: p.target_date || undefined,
      status: p.status
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_project(editItem.id, form as ProjectUpdate);
        setProjects(ps => ps.map(p => p.id === updated.id ? updated : p));
        showToast('Project updated', 'success');
      } else {
        const created = await create_project(form);
        setProjects(ps => [created, ...ps]);
        showToast('Project created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (p: ProjectResponse) => {
    if (!window.confirm(`Delete project "${p.name}"? This will also delete all tasks and test runs.`)) return;
    try {
      await delete_project(p.id);
      setProjects(ps => ps.filter(x => x.id !== p.id));
      showToast('Project deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill ${statusColors[v as ProjectStatus]}`}>{String(v).replace('_', ' ')}</span>
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (v) => (
        <div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
          <div className="progress-text">{v}%</div>
        </div>
      )
    },
    { key: 'total_tasks', header: 'Tasks' },
    { key: 'target_date', header: 'Target Date', render: (v) => formatDate(v as string | null) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input
            className="input"
            placeholder="Search projects..."
            value={searchInput}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProjectStatus || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <h3>No projects found</h3>
            <p>Create your first migration project to get started.</p>
            <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
          </div>
        ) : (
          <>
            <DataTable
              data={projects}
              columns={columns}
              getId={r => r.id}
              onRowClick={r => navigate(`/projects/${r.id}`)}
              actions={r => (
                <>
                  <button className="icon-btn" title="Edit" onClick={() => openEdit(r)}>✏️</button>
                  <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(r)}>🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {projects.length} of {total}</span>
              <button
                className="btn btn-sm btn-secondary"
                disabled={filters.page === 1}
                onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
              >Previous</button>
              <button
                className="btn btn-sm btn-secondary"
                disabled={projects.length < (filters.page_size || 20)}
                onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
              >Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Repository <span className="required">*</span></label>
                <input className="form-input" value={form.source_repository} onChange={e => setForm(f => ({ ...f, source_repository: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Repository <span className="required">*</span></label>
                <input className="form-input" value={form.target_repository} onChange={e => setForm(f => ({ ...f, target_repository: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={form.target_date || ''} onChange={e => setForm(f => ({ ...f, target_date: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'planning'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.name || !form.source_repository || !form.target_repository} onClick={handleSubmit}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}