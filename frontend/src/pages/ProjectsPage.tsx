import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';
import type { ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListParams, ProjectStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreateRequest & ProjectUpdateRequest>({ name: '', description: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects({ ...params, page });
      setProjects(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
      setPage(1);
    }, 300);
    setDebounce(t);
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', description: '' });
    setShowModal(true);
  };

  const openEditModal = (project: ProjectResponse, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditItem(project);
    setForm({ name: project.name, description: project.description || '', status: project.status });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.name) { setToast('Name is required'); return; }
    try {
      if (editItem) {
        await update_project(editItem.id, form);
        setToast('Project updated');
      } else {
        await create_project(form);
        setToast('Project created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      setProjects(projects.filter(p => p.id !== id));
      setToast('Project deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (s: ProjectStatus) => {
    const map: Record<ProjectStatus, string> = { active: 'pill-green', completed: 'pill-blue', archived: 'pill-gray' };
    return <span className={`pill ${map[s]}`}>{s}</span>;
  };

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description', render: v => String(v || '-').slice(0, 50) },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as ProjectStatus) },
    { key: 'agent_count', header: 'Agents' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={e => openEditModal(row, e)}>✏️</button>
          <button className="action-btn danger" onClick={e => handleDelete(row.id, e)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Search projects..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => { setFilters({ ...filters, status: e.target.value as ProjectStatus || undefined }); setPage(1); }}>
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div>Loading projects...</div>
        ) : (
          <DataTable<ProjectResponse> data={projects} columns={columns} onRowClick={row => navigate(`/projects/${row.id}`)} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            {editItem && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || editItem.status} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}