import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Project, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
const statusPillClass: Record<ProjectStatus, string> = {
  active: 'pill-green',
  completed: 'pill-blue',
  on_hold: 'pill-yellow',
  archived: 'pill-gray',
};
function formatDate(d: string | null): string {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', status: 'active', description: null, due_date: null });
  const [filters, setFilters] = useState<ProjectListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ProjectStatus) || undefined,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const pageSize = 20;
  const loadData = async (p: number, f: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects({ ...f, page: p, page_size: pageSize });
      setProjects(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(page, filters);
  }, [page, filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: val }));
      setSearchParams((prev) => { val ? prev.set('search', val) : prev.delete('search'); return prev; });
      setPage(1);
    }, 300);
    setDebounce(t);
  };
  const handleStatusFilter = (val: string) => {
    const s = val as ProjectStatus | '';
    setFilters((prev) => ({ ...prev, status: s || undefined }));
    setSearchParams((prev) => { s ? prev.set('status', s) : prev.delete('status'); return prev; });
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', status: 'active', description: null, due_date: null });
    setModalOpen(true);
  };
  const openEdit = (p: Project) => {
    setEditItem(p);
    setForm({ name: p.name, status: p.status, description: p.description, due_date: p.due_date });
    setModalOpen(true);
  };
  const handleSave = async () => {
    try {
      if (editItem) {
        const updated = await update_project(editItem.id, form as ProjectUpdate);
        setProjects((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        showToast('Project updated', 'success');
      } else {
        const created = await create_project(form);
        setProjects((prev) => [created, ...prev]);
        showToast('Project created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (p: Project) => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await delete_project(p.id);
      setProjects((prev) => prev.filter((x) => x.id !== p.id));
      showToast('Project deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as ProjectStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'task_count', header: 'Tasks', render: (_, row) => `${row.completed_task_count ?? 0} / ${row.task_count ?? 0}` },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(v as string | null) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row)}>🗑️</button>
        </div>
      ),
    },
  ];
  const totalPages = Math.ceil(total / pageSize);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={projects} columns={columns} loading={loading} emptyMessage="No projects yet. Create a project to organize your tasks." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((p) => (
              <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Project' : 'New Project'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status *</label>
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}