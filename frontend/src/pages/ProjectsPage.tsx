import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project, list_users, list_teams } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectCreateRequest, UserResponse, TeamResponse } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreateRequest>({ name: '', description: '', status: 'active', owner_id: null, team_id: null, start_date: null, target_date: null });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await list_projects({ search: search || undefined, status: statusFilter as ProjectCreateRequest['status'] || undefined });
      setProjects(data.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadOptions = async () => {
    try {
      const [usersData, teamsData] = await Promise.all([
        list_users({ page_size: 100 }),
        list_teams({ page_size: 100 })
      ]);
      setUsers(usersData.items);
      setTeams(teamsData.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadProjects();
    loadOptions();
  }, [statusFilter]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => { loadProjects(); }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [search]);
  const handleCreate = async () => {
    try {
      await create_project(form);
      setShowModal(false);
      setForm({ name: '', description: '', status: 'active', owner_id: null, team_id: null, start_date: null, target_date: null });
      setToast('Project created');
      loadProjects();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editProject) return;
    try {
      await update_project(editProject.id, form);
      setEditProject(null);
      setShowModal(false);
      setToast('Project updated');
      loadProjects();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (proj: ProjectResponse) => {
    if (!window.confirm(`Delete project ${proj.name}?`)) return;
    try {
      await delete_project(proj.id);
      setToast('Project deleted');
      loadProjects();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (proj: ProjectResponse) => {
    setEditProject(proj);
    setForm({ name: proj.name, description: proj.description, status: proj.status, owner_id: proj.owner_id, team_id: proj.team_id, start_date: proj.start_date, target_date: proj.target_date });
    setShowModal(true);
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'owner_name', header: 'Owner', render: (v) => v || '—' },
    { key: 'team_name', header: 'Team', render: (v) => v || '—' },
    { key: 'task_count', header: 'Tasks' },
    { key: 'target_date', header: 'Target', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage projects</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditProject(null); setForm({ name: '', description: '', status: 'active', owner_id: null, team_id: null, start_date: null, target_date: null }); setShowModal(true); }}>
          + Create Project
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group search-input">
          <span className="search-icon">🔍</span>
          <input type="text" className="input" placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={projects} columns={columns} loading={loading} onRowClick={(row) => navigate(`/projects/${row.id}`)} emptyMessage="No projects found" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editProject ? 'Edit Project' : 'Create Project'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="input form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="input form-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectCreateRequest['status'] })}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Owner</label>
                  <select className="input form-input" value={form.owner_id || ''} onChange={(e) => setForm({ ...form, owner_id: e.target.value || null })}>
                    <option value="">Select owner...</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Team</label>
                  <select className="input form-input" value={form.team_id || ''} onChange={(e) => setForm({ ...form, team_id: e.target.value || null })}>
                    <option value="">Select team...</option>
                    {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Date</label>
                  <input type="date" className="input form-input" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editProject ? handleUpdate : handleCreate}>
                {editProject ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}