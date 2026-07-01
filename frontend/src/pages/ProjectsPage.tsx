import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_projects, create_project, update_project, delete_project } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: '',
    status: (searchParams.get('status') as ProjectListParams['status']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', due_date: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await get_projects(filters);
      setProjects(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', status: 'active', due_date: null });
    setModalOpen(true);
  };
  const openEdit = (item: ProjectResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', status: item.status, due_date: item.due_date });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_project(editItem.id, form as ProjectUpdate);
        setProjects((p) => p.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Project updated');
      } else {
        const created = await create_project(form);
        setProjects((p) => [created, ...p]);
        setTotal((t) => t + 1);
        setToast('Project created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: ProjectResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete project "${item.name}"?`)) return;
    try {
      await delete_project(item.id);
      setProjects((p) => p.filter((x) => x.id !== item.id));
      setTotal((t) => t - 1);
      setToast('Project deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'due_date', header: 'Due Date', render: (v) => (v ? new Date(String(v)).toLocaleDateString() : '-') },
    { key: 'task_count', header: 'Tasks' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={(e) => openEdit(row, e)}>✏️</button>
          <button className="btn btn-icon" onClick={(e) => handleDelete(row, e)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search projects..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ProjectListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : projects.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">📁</div>
          <p>No projects found</p>
          <button className="btn btn-primary" onClick={openCreate} style={{ marginTop: '1rem' }}>Create First Project</button>
        </div>
      ) : (
        <>
          <DataTable data={projects} columns={columns} keyField="id" onRowClick={(row) => navigate(`/projects/${row.id}`)} />
          <div className="pagination">
            <div className="pagination-info">Showing {projects.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={projects.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Project' : 'New Project'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status || 'active'} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectCreate['status'] }))}>
                {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="date" value={form.due_date || ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}