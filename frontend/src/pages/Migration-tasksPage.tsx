import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task, list_team_members } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, TeamMemberResponse, Phase, TaskStatus, Priority } from '../types';
import { PHASE_OPTIONS, TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<TaskStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', blocked: 'pill-red', completed: 'pill-green' };
const priorityColors: Record<Priority, string> = { p0: 'pill-red', p1: 'pill-orange', p2: 'pill-yellow', p3: 'pill-gray' };
const phaseColors: Record<Phase, string> = { foundation: 'pill-purple', critical_path: 'pill-red', core_features: 'pill-blue', advanced_features: 'pill-teal', stabilization: 'pill-green' };
export default function MigrationTasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationTaskListParams>({
    search: '',
    phase: searchParams.get('phase') as Phase | undefined,
    status: searchParams.get('status') as TaskStatus | undefined,
    priority: undefined,
    assignee_id: undefined
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<MigrationTaskResponse | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({
    title: '',
    component_name: '',
    phase: 'foundation',
    priority: 'p1',
    description: '',
    assignee_id: null,
    estimated_hours: undefined,
    due_date: null,
    blockers: null
  });
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => {
    const loadTeam = async () => {
      try {
        const res = await list_team_members({ page_size: 100 });
        setTeamMembers(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadTeam();
  }, []);
  useEffect(() => {
    loadTasks();
  }, [filters.phase, filters.status, filters.priority, filters.assignee_id]);
  const loadTasks = async (searchTerm?: string) => {
    setLoading(true);
    try {
      const params: MigrationTaskListParams = { ...filters };
      if (searchTerm !== undefined) params.search = searchTerm;
      const res = await list_migration_tasks(params);
      setTasks(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    setFilters(f => ({ ...f, search: value }));
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => loadTasks(value), 300));
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ title: '', component_name: '', phase: 'foundation', priority: 'p1', description: '', assignee_id: null, estimated_hours: undefined, due_date: null, blockers: null });
    setShowModal(true);
  };
  const openEditModal = (task: MigrationTaskResponse) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      component_name: task.component_name,
      phase: task.phase,
      priority: task.priority,
      description: task.description || '',
      assignee_id: task.assignee_id,
      estimated_hours: task.estimated_hours || undefined,
      due_date: task.due_date,
      blockers: task.blockers
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingTask) {
        const updateData: MigrationTaskUpdate = { ...form };
        const updated = await update_migration_task(editingTask.id, updateData);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        setToast('Task updated');
      } else {
        const created = await create_migration_task(form);
        setTasks(prev => [...prev, created]);
        setToast('Task created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_migration_task(id);
      setTasks(prev => prev.filter(t => t.id !== id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (task: MigrationTaskResponse, newStatus: TaskStatus) => {
    try {
      const updated = await update_migration_task(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setStatusDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component' },
    { key: 'phase', header: 'Phase', render: (v) => <span className={`pill ${phaseColors[v as Phase]}`}>{String(v).replace(/_/g, ' ')}</span> },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <div className="inline-dropdown">
          <span className={`pill ${statusColors[v as TaskStatus]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>
            {String(v).replace(/_/g, ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {TASK_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace(/_/g, ' ')}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityColors[v as Priority]}`}>{String(v).toUpperCase()}</span> },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '-' },
    {
      key: 'due_date', header: 'Due Date', render: (v, row) => (
        <span>
          {v ? new Date(v as string).toLocaleDateString() : '-'}
          {row.is_overdue && <span className="pill pill-red" style={{ marginLeft: '0.5rem' }}>Overdue</span>}
        </span>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search tasks..." value={filters.search || ''} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.phase || ''} onChange={e => setFilters(f => ({ ...f, phase: e.target.value as Phase || undefined }))}>
          <option value="">All Phases</option>
          {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={e => setFilters(f => ({ ...f, assignee_id: e.target.value || undefined }))}>
          <option value="">All Assignees</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={tasks}
            columns={columns}
            actions={(row) => (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/tasks/${row.id}`)}>View</button>
                <button className="btn btn-sm btn-icon" onClick={() => openEditModal(row)}>✏️</button>
                <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </div>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Component Name <span className="required">*</span></label>
                <input className="form-input" value={form.component_name} onChange={e => setForm(f => ({ ...f, component_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase <span className="required">*</span></label>
                <select className="form-select" value={form.phase} onChange={e => setForm(f => ({ ...f, phase: e.target.value as Phase }))}>
                  {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </div>
              {editingTask && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(form as MigrationTaskUpdate).status || editingTask.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              {editingTask && (
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" value={(form as MigrationTaskUpdate).actual_hours || ''} onChange={e => setForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Blockers</label>
                <textarea className="form-textarea" value={form.blockers || ''} onChange={e => setForm(f => ({ ...f, blockers: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editingTask ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}