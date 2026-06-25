import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task, list_team_members } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, PHASE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const priorityColors: Record<string, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
const phaseColors: Record<string, string> = { phase_1: 'pill-blue', phase_2: 'pill-purple', phase_3: 'pill-teal', phase_4: 'pill-green' };
export default function MigrationTasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [filters, setFilters] = useState<MigrationTaskListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as MigrationTaskListParams['status']) || undefined,
    phase: (searchParams.get('phase') as MigrationTaskListParams['phase']) || undefined,
    priority: (searchParams.get('priority') as MigrationTaskListParams['priority']) || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<MigrationTaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<MigrationTaskCreate>({ name: '', component_name: '', phase: 'phase_1', priority: 'medium', status: 'not_started' });
  const [editForm, setEditForm] = useState<MigrationTaskUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTasks = async (p: number = page) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_migration_tasks({ ...filters, page: p, page_size: 20 });
      setTasks(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTeamMembers = async () => {
    try {
      const data = await list_team_members({ page_size: 100 });
      setTeamMembers(data.items);
    } catch {}
  };
  useEffect(() => { loadTeamMembers(); }, []);
  useEffect(() => { loadTasks(1); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined }));
      setSearchParams(p => { val ? p.set('search', val) : p.delete('search'); return p; });
    }, 300));
  };
  const handleFilterChange = (key: keyof MigrationTaskListParams, val: string) => {
    setFilters(f => ({ ...f, [key]: val || undefined }));
    setSearchParams(p => { val ? p.set(key, val) : p.delete(key); return p; });
  };
  const handleCreate = async () => {
    try {
      await create_migration_task(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', component_name: '', phase: 'phase_1', priority: 'medium', status: 'not_started' });
      setToast('Task created successfully');
      loadTasks(1);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingTask) return;
    try {
      await update_migration_task(editingTask.id, editForm);
      setShowEditModal(false);
      setEditingTask(null);
      setToast('Task updated successfully');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (task: MigrationTaskResponse) => {
    if (!window.confirm(`Delete task "${task.name}"?`)) return;
    try {
      await delete_migration_task(task.id);
      setToast('Task deleted successfully');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (task: MigrationTaskResponse, newStatus: string) => {
    try {
      await update_migration_task(task.id, { status: newStatus as MigrationTaskUpdate['status'] });
      setToast('Status updated');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (task: MigrationTaskResponse) => {
    setEditingTask(task);
    setEditForm({
      name: task.name,
      description: task.description,
      component_name: task.component_name,
      phase: task.phase,
      priority: task.priority,
      status: task.status,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      due_date: task.due_date,
      assignee_id: task.assignee_id,
    });
    setShowEditModal(true);
  };
  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'name', header: 'Name' },
    { key: 'component_name', header: 'Component' },
    { key: 'phase', header: 'Phase', render: v => <span className={`pill ${phaseColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${priorityColors[v as string]}`}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className={`status-select ${statusColors[v as string]}`} value={v as string} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value)}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'assignee_name', header: 'Assignee', render: v => v ? String(v) : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span> },
    { key: 'due_date', header: 'Due Date', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'is_overdue', header: '', render: v => v ? <span className="pill pill-red">Overdue</span> : null },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input type="text" placeholder="Search tasks..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Phase</span>
          <select value={filters.phase || ''} onChange={e => handleFilterChange('phase', e.target.value)}>
            <option value="">All</option>
            {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Priority</span>
          <select value={filters.priority || ''} onChange={e => handleFilterChange('priority', e.target.value)}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Assignee</span>
          <select value={filters.assignee_id || ''} onChange={e => handleFilterChange('assignee_id', e.target.value)}>
            <option value="">All</option>
            {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading tasks...</div> : (
        <div className="card">
          <DataTable data={tasks} columns={columns} onRowClick={row => navigate(`/tasks/${row.id}`)} rowClassName={row => row.is_overdue ? 'overdue' : ''} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadTasks(page - 1)}>← Prev</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadTasks(page + 1)}>Next →</button>
            </div>
          )}
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Task</span>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name *</label>
                <input value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Component Name *</label>
                <input value={createForm.component_name} onChange={e => setCreateForm(f => ({ ...f, component_name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phase *</label>
                  <select value={createForm.phase} onChange={e => setCreateForm(f => ({ ...f, phase: e.target.value as MigrationTaskCreate['phase'] }))}>
                    {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority *</label>
                  <select value={createForm.priority} onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value as MigrationTaskCreate['priority'] }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select value={createForm.status || 'not_started'} onChange={e => setCreateForm(f => ({ ...f, status: e.target.value as MigrationTaskCreate['status'] }))}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assignee</label>
                  <select value={createForm.assignee_id || ''} onChange={e => setCreateForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                    <option value="">Unassigned</option>
                    {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Estimated Hours</label>
                  <input type="number" min="0" step="0.5" value={createForm.estimated_hours ?? ''} onChange={e => setCreateForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input type="date" value={createForm.due_date || ''} onChange={e => setCreateForm(f => ({ ...f, due_date: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || !createForm.component_name}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Task</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Component Name</label>
                <input value={editForm.component_name || ''} onChange={e => setEditForm(f => ({ ...f, component_name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phase</label>
                  <select value={editForm.phase || ''} onChange={e => setEditForm(f => ({ ...f, phase: e.target.value as MigrationTaskUpdate['phase'] }))}>
                    {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as MigrationTaskUpdate['priority'] }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as MigrationTaskUpdate['status'] }))}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assignee</label>
                  <select value={editForm.assignee_id || ''} onChange={e => setEditForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                    <option value="">Unassigned</option>
                    {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Estimated Hours</label>
                  <input type="number" min="0" step="0.5" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group">
                  <label>Actual Hours</label>
                  <input type="number" min="0" step="0.5" value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input type="date" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}