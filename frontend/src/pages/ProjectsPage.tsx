import { useState, useEffect } from 'react';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', due_date: '' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const data = await list_projects(params);
      setProjects(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleStatusFilter = (value: string) => {
    setFilters(f => ({ ...f, status: value as ProjectListParams['status'] || undefined, page: 1 }));
  };

  const openCreate = () => {
    setEditProject(null);
    setForm({ name: '', description: '', status: 'active', due_date: '' });
    setShowModal(true);
  };

  const openEdit = (project: ProjectResponse) => {
    setEditProject(project);
    setForm({
      name: project.name,
      description: project.description || '',
      status: project.status,
      due_date: project.due_date || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) { setToast('Name is required'); return; }
    setSaving(true);
    try {
      const payload: ProjectCreate | ProjectUpdate = {
        name: form.name,
        description: form.description || null,
        status: form.status,
        due_date: form.due_date || null
      };
      if (editProject) {
        const updated = await update_project(editProject.id, payload);
        setProjects(p => p.map(x => x.id === updated.id ? updated : x));
        setToast('Project updated');
      } else {
        const created = await create_project(payload as ProjectCreate);
        setProjects(p => [created, ...p]);
        setToast('Project created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await delete_project(id);
      setProjects(p => p.filter(x => x.id !== id));
      setToast('Project deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'task_count', header: 'Tasks' },
    { key: 'completed_task_count', header: 'Completed' },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search projects..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" onChange={e => handleStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : error ? (
        <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
      ) : (
        <div className="card">
          <DataTable
            data={projects}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages}</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editProject ? 'Edit Project' : 'New Project'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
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
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}