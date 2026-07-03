import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import type { Project, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({ search: '', status: (searchParams.get('status') as ProjectStatus) || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', color: '#3B82F6' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects({ ...params, page, page_size: 20 });
      setProjects(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value })); setPage(1); }, 300));
  };
  const handleStatusChange = (value: string) => {
    setFilters(f => ({ ...f, status: value === 'all' ? undefined : value as ProjectStatus }));
    setPage(1);
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', description: '', status: 'active', color: '#3B82F6' }); setShowModal(true); };
  const openEdit = (item: Project) => { setEditItem(item); setForm({ name: item.name, description: item.description, status: item.status, color: item.color }); setShowModal(true); };
  const handleSubmit = async () => {
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_project(editItem.id, form as ProjectUpdate);
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
        setToast('Project updated!');
      } else {
        await create_project(form);
        setToast('Project created!');
        loadData(filters);
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      setToast('Project deleted!');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ProjectStatus) => {
    const classes: Record<ProjectStatus, string> = { active: 'pill-green', archived: 'pill-gray', on_hold: 'pill-yellow' };
    return <span className={`pill ${classes[status]}`}>{status}</span>;
  };
  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name', render: (_, row) => (<span><span className="color-indicator" style={{ background: row.color }} />{row.name}</span>) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ProjectStatus) },
    { key: 'task_count', header: 'Tasks', render: (v) => String(v) },
    { key: 'completed_task_count', header: 'Completed', render: (v) => String(v) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={e => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="action-btn delete" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search projects..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || 'all'} onChange={e => handleStatusChange(e.target.value)}>
          <option value="all">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><div className="empty-state-text">{error}</div></div> : projects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No projects found</div>
          <div className="empty-state-text">Create your first project to get started.</div>
          <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
        </div>
      ) : (
        <>
          <DataTable<Project> data={projects} columns={columns} onRowClick={row => navigate(`/projects/${row.id}`)} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input type="color" className="form-input" style={{ height: 40 }} value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}