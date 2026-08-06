import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_projects, create_project, update_project, delete_project, list_employees } from '../api-client';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, EmployeeResponse } from '../types';
export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [approvers, setApprovers] = useState<EmployeeResponse[]>([]);
  const [form, setForm] = useState<ProjectCreate>({
    code: '', name: '', primary_approver_id: '', is_active: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { loadApprovers(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  async function loadData() {
    setLoading(true);
    try {
      const res = await list_projects({ ...filters, page, page_size: 20 });
      setProjects(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  async function loadApprovers() {
    try {
      const res = await list_employees({ is_active: true, page_size: 100 });
      setApprovers(res.items.filter(e => e.is_approver));
    } catch (e) { console.error(e); }
  }
  function handleSearch(value: string) {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  }
  function openCreate() {
    setEditingProject(null);
    setForm({ code: '', name: '', primary_approver_id: '', is_active: true });
    setShowModal(true);
  }
  function openEdit(project: ProjectResponse) {
    setEditingProject(project);
    setForm({
      code: project.code,
      name: project.name,
      client_name: project.client_name,
      primary_approver_id: project.primary_approver_id,
      backup_approver_id: project.backup_approver_id,
      budget: project.budget,
      is_active: project.is_active
    });
    setShowModal(true);
  }
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingProject) {
        const updateData: ProjectUpdate = {
          name: form.name,
          client_name: form.client_name,
          primary_approver_id: form.primary_approver_id,
          backup_approver_id: form.backup_approver_id,
          budget: form.budget,
          is_active: form.is_active
        };
        const updated = await update_project(editingProject.id, updateData);
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
        setToast('Project updated');
      } else {
        const created = await create_project(form);
        setProjects(prev => [created, ...prev]);
        setToast('Project created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  }
  async function handleDelete(id: string) {
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      setToast('Project deleted');
    } catch (e) { setToast((e as Error).message); }
  }
  const columns: Column<ProjectResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'client_name', header: 'Client', render: v => v || '-' },
    { key: 'primary_approver_name', header: 'Primary Approver' },
    { key: 'budget', header: 'Budget', render: v => v !== null ? `$${Number(v).toFixed(2)}` : '-' },
    { key: 'total_expenses', header: 'Total Expenses', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];
  if (loading && projects.length === 0) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" placeholder="Search projects..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Status</label>
            <select value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' }))}>
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
        {projects.length === 0 ? (
          <div className="empty-state">
            <p>No projects found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create First Project</button>
          </div>
        ) : (
          <>
            <DataTable data={projects} columns={columns} actions={(row) => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProject ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Code *</label>
                  <input type="text" required maxLength={20} value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} disabled={!!editingProject} />
                </div>
                <div className="form-group">
                  <label>Name *</label>
                  <input type="text" required maxLength={200} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Client Name</label>
                  <input type="text" maxLength={200} value={form.client_name || ''} onChange={e => setForm(f => ({ ...f, client_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label>Primary Approver *</label>
                  <select required value={form.primary_approver_id} onChange={e => setForm(f => ({ ...f, primary_approver_id: e.target.value }))}>
                    <option value="">Select approver</option>
                    {approvers.map(a => <option key={a.id} value={a.id}>{a.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Backup Approver</label>
                  <select value={form.backup_approver_id || ''} onChange={e => setForm(f => ({ ...f, backup_approver_id: e.target.value || null }))}>
                    <option value="">None</option>
                    {approvers.filter(a => a.id !== form.primary_approver_id).map(a => <option key={a.id} value={a.id}>{a.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Budget</label>
                  <input type="number" min="0" step="0.01" value={form.budget ?? ''} onChange={e => setForm(f => ({ ...f, budget: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingProject ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}