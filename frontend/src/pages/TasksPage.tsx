import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_migration_tasks, list_projects, create_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, ProjectResponse, TaskStatus, Priority } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
const statusColors: Record<TaskStatus, string> = {
  pending: 'pill-gray', in_progress: 'pill-blue', code_review: 'pill-purple', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red'
};
const priorityColors: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
const resultColors: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', error: 'pill-orange', skipped: 'pill-gray' };
function formatDate(d: string): string {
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
export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MigrationTaskListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTaskResponse | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({ project_id: '', name: '', source_file_path: '', target_file_path: '', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadProjects = async () => {
      try {
        const res = await list_projects({ page_size: 100 });
        setProjects(res.items);
      } catch (e) { console.error(e); }
    };
    loadProjects();
  }, []);
  const loadData = async (p: MigrationTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(p);
      setTasks(res.items);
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
    setForm({ project_id: projects[0]?.id || '', name: '', source_file_path: '', target_file_path: '', priority: 'medium' });
    setShowModal(true);
  };
  const openEdit = (t: MigrationTaskResponse) => {
    setEditItem(t);
    setForm({
      project_id: t.project_id,
      name: t.name,
      description: t.description,
      source_file_path: t.source_file_path,
      target_file_path: t.target_file_path,
      priority: t.priority,
      status: t.status,
      assignee: t.assignee || undefined,
      notes: t.notes || undefined
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const { project_id, ...updateData } = form;
        const updated = await update_migration_task(editItem.id, updateData as MigrationTaskUpdate);
        setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
        showToast('Task updated', 'success');
      } else {
        const created = await create_migration_task(form);
        setTasks(ts => [created, ...ts]);
        showToast('Task created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (t: MigrationTaskResponse) => {
    if (!window.confirm(`Delete task "${t.name}"?`)) return;
    try {
      await delete_migration_task(t.id);
      setTasks(ts => ts.filter(x => x.id !== t.id));
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'project_name', header: 'Project' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as TaskStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${priorityColors[v as Priority]}`}>{v as string}</span> },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'last_test_result', header: 'Last Test', render: v => v ? <span className={`pill ${resultColors[v as string]}`}>{v as string}</span> : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input className="input" placeholder="Search tasks..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Project</span>
          <select className="select" value={filters.project_id || ''} onChange={e => setFilters(f => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Priority</span>
          <select className="select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <h3>No tasks found</h3>
            <p>Create your first migration task to get started.</p>
            <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
          </div>
        ) : (
          <>
            <DataTable
              data={tasks}
              columns={columns}
              getId={r => r.id}
              onRowClick={r => navigate(`/tasks/${r.id}`)}
              actions={r => (
                <>
                  <button className="icon-btn" title="Edit" onClick={() => openEdit(r)}>✏️</button>
                  <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(r)}>🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {tasks.length} of {total}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={tasks.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Project <span className="required">*</span></label>
                  <select className="form-select" value={form.project_id} onChange={e => setForm(f => ({ ...f, project_id: e.target.value }))}>
                    <option value="">Select project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Source File Path <span className="required">*</span></label>
                <input className="form-input" value={form.source_file_path} onChange={e => setForm(f => ({ ...f, source_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target File Path <span className="required">*</span></label>
                <input className="form-input" value={form.target_file_path} onChange={e => setForm(f => ({ ...f, target_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.name || !form.source_file_path || !form.target_file_path || (!editItem && !form.project_id)} onClick={handleSubmit}>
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