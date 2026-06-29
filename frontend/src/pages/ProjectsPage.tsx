import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS, SOURCE_LANGUAGE_OPTIONS, TARGET_LANGUAGE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<ProjectStatus, string> = {
  planning: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  deployed: 'pill-purple',
  completed: 'pill-green',
};
export default function ProjectsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: '',
    status: (searchParams.get('status') as ProjectStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', source_language: 'python', target_language: 'php' });
  const [editForm, setEditForm] = useState<ProjectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();
  const loadData = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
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
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_project(form);
      setShowCreate(false);
      setForm({ name: '', source_language: 'python', target_language: 'php' });
      loadData(filters);
      setToast('Project created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_project(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Project updated');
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
      loadData(filters);
      setToast('Project deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ProjectResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      repository_url: item.repository_url,
      due_date: item.due_date,
      assigned_to: item.assigned_to,
      status: item.status,
      completion_percentage: item.completion_percentage,
    });
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'project_number', header: 'Project #' },
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${statusPillClass[val as ProjectStatus]}`}>{String(val).replace('_', ' ')}</span>,
    },
    { key: 'assigned_to', header: 'Assigned To' },
    {
      key: 'completion_percentage',
      header: 'Progress',
      render: (val) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar" style={{ width: 60 }}>
            <div className="progress-fill" style={{ width: `${val}%` }} />
          </div>
          <span>{val}%</span>
        </div>
      ),
    },
    { key: 'due_date', header: 'Due Date', render: (val) => (val ? new Date(val as string).toLocaleDateString() : '-') },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Project</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as ProjectStatus | undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" />Loading...</div>
        ) : (
          <DataTable
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/projects/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {!loading && total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Project</span>
              <button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Language <span className="required">*</span></label>
                <select className="form-select" value={form.source_language} onChange={(e) => setForm({ ...form, source_language: e.target.value as 'python' })}>
                  {SOURCE_LANGUAGE_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Language <span className="required">*</span></label>
                <select className="form-select" value={form.target_language} onChange={(e) => setForm({ ...form, target_language: e.target.value as 'php' })}>
                  {TARGET_LANGUAGE_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={form.repository_url || ''} onChange={(e) => setForm({ ...form, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Project</span>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={editForm.repository_url || ''} onChange={(e) => setEditForm({ ...editForm, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Completion %</label>
                <input type="number" min={0} max={100} className="form-input" value={editForm.completion_percentage ?? 0} onChange={(e) => setEditForm({ ...editForm, completion_percentage: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}