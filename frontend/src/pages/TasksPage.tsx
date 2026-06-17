import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task_status, assign_task, list_users, list_patients } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TaskResponse, TaskListParams, TaskCreateRequest, TaskStatusUpdate, UserResponse, PatientResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_STATUS_UPDATE_OPTIONS, PRIORITY_OPTIONS, TASK_TYPE_OPTIONS } from '../types';

export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskResponse | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as TaskListParams['status']) || undefined,
    priority: (searchParams.get('priority') as TaskListParams['priority']) || undefined,
    task_type: (searchParams.get('task_type') as TaskListParams['task_type']) || undefined,
    assigned_user_id: searchParams.get('assigned_user_id') || undefined,
    due_date_from: searchParams.get('due_date_from') || undefined,
    due_date_to: searchParams.get('due_date_to') || undefined,
    my_tasks: searchParams.get('my_tasks') === 'true' || undefined,
    overdue_only: searchParams.get('overdue_only') === 'true' || undefined,
    urgent_only: searchParams.get('urgent_only') === 'true' || undefined,
    page: 1,
    page_size: 25
  });
  const [createForm, setCreateForm] = useState<TaskCreateRequest>({
    title: '', task_type: 'NEW_PRESCRIPTION', priority: 'MEDIUM', patient_id: '', due_date: ''
  });
  const [assignForm, setAssignForm] = useState({ assigned_user_id: '', reason: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const res = await list_users({ page_size: 100 });
        setUsers(res.items);
      } catch (e) { console.error(e); }
    };
    const loadPatients = async () => {
      try {
        const res = await list_patients({ page_size: 100 });
        setPatients(res.items);
      } catch (e) { console.error(e); }
    };
    loadUsers();
    loadPatients();
  }, []);

  const loadTasks = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks(filters);
    const newParams = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null && v !== false) {
        newParams.set(k, String(v));
      }
    });
    setSearchParams(newParams, { replace: true });
  }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };

  const handleFilterChange = (key: keyof TaskListParams, value: string | boolean | undefined) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({ page: 1, page_size: 25 });
  };

  const handleStatusChange = async (task: TaskResponse, newStatus: TaskStatusUpdate) => {
    setUpdating(task.id);
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(ts => ts.map(t => t.id === task.id ? updated : t));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdating(null);
    }
  };

  const handleAssign = async () => {
    if (!selectedTask || !assignForm.assigned_user_id) return;
    setUpdating(selectedTask.id);
    try {
      const updated = await assign_task(selectedTask.id, {
        assigned_user_id: assignForm.assigned_user_id,
        reason: assignForm.reason || undefined
      });
      setTasks(ts => ts.map(t => t.id === selectedTask.id ? updated : t));
      setShowAssignModal(false);
      setAssignForm({ assigned_user_id: '', reason: '' });
      showToast('Task assigned', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdating(null);
    }
  };

  const handleCreate = async () => {
    if (!createForm.title || !createForm.patient_id || !createForm.due_date) {
      showToast('Please fill required fields', 'error');
      return;
    }
    try {
      await create_task(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', task_type: 'NEW_PRESCRIPTION', priority: 'MEDIUM', patient_id: '', due_date: '' });
      loadTasks(filters);
      showToast('Task created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      'NEW': 'pill-new', 'IN_PROGRESS': 'pill-in-progress', 'PENDING_REVIEW': 'pill-pending-review',
      'COMPLETED': 'pill-completed', 'ON_HOLD': 'pill-on-hold', 'OVERDUE': 'pill-overdue', 'CANCELLED': 'pill-cancelled'
    };
    return map[status] || '';
  };

  const getPriorityPillClass = (priority: string) => {
    const map: Record<string, string> = {
      'CRITICAL': 'pill-critical', 'HIGH': 'pill-high', 'MEDIUM': 'pill-medium', 'LOW': 'pill-low'
    };
    return map[priority] || '';
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'task_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select
        className="inline-select"
        value={row.status}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => handleStatusChange(row, e.target.value as TaskStatusUpdate)}
        disabled={updating === row.id}
      >
        {TASK_STATUS_UPDATE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
      </select>
    )},
    { key: 'assigned_user_name', header: 'Assigned To', render: (v, row) => (
      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {v || 'Unassigned'}
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); setSelectedTask(row); setShowAssignModal(true); }}>
          Assign
        </button>
      </span>
    )},
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span className={row.is_overdue ? 'overdue-text' : ''}>
        {new Date(String(v)).toLocaleDateString()}
        {row.is_overdue && ' ⚠️'}
      </span>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Worklist</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Task</button>
      </div>
      <div className="quick-filters">
        <button className={`quick-btn ${filters.my_tasks ? 'active' : ''}`} onClick={() => handleFilterChange('my_tasks', !filters.my_tasks)}>My Tasks</button>
        <button className={`quick-btn ${filters.overdue_only ? 'active' : ''}`} onClick={() => handleFilterChange('overdue_only', !filters.overdue_only)}>Overdue</button>
        <button className={`quick-btn ${filters.urgent_only ? 'active' : ''}`} onClick={() => handleFilterChange('urgent_only', !filters.urgent_only)}>Urgent</button>
        <button className="quick-btn" onClick={clearFilters}>Clear Filters</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input type="text" placeholder="Search tasks..." defaultValue={filters.search} onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value || undefined)}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Priority</span>
          <select value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value || undefined)}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Type</span>
          <select value={filters.task_type || ''} onChange={(e) => handleFilterChange('task_type', e.target.value || undefined)}>
            <option value="">All</option>
            {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Assigned To</span>
          <select value={filters.assigned_user_id || ''} onChange={(e) => handleFilterChange('assigned_user_id', e.target.value || undefined)}>
            <option value="">All</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Due From</span>
          <input type="date" value={filters.due_date_from || ''} onChange={(e) => handleFilterChange('due_date_from', e.target.value || undefined)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Due To</span>
          <input type="date" value={filters.due_date_to || ''} onChange={(e) => handleFilterChange('due_date_to', e.target.value || undefined)} />
        </div>
      </div>
      <div className="card">
        <DataTable<TaskResponse>
          data={tasks}
          columns={columns}
          loading={loading}
          emptyMessage="No tasks found"
          onRowClick={(row) => navigate(`/worklist/${row.id}`)}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">New Task</span>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={createForm.title} onChange={(e) => setCreateForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={createForm.description || ''} onChange={(e) => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Task Type</label>
                <select className="form-input" value={createForm.task_type} onChange={(e) => setCreateForm(f => ({ ...f, task_type: e.target.value as TaskCreateRequest['task_type'] }))}>
                  {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-input" value={createForm.priority || 'MEDIUM'} onChange={(e) => setCreateForm(f => ({ ...f, priority: e.target.value as TaskCreateRequest['priority'] }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Patient</label>
                <select className="form-input" value={createForm.patient_id} onChange={(e) => setCreateForm(f => ({ ...f, patient_id: e.target.value }))}>
                  <option value="">Select patient...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.full_name} ({p.mrn})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-input" value={createForm.assigned_user_id || ''} onChange={(e) => setCreateForm(f => ({ ...f, assigned_user_id: e.target.value || undefined }))}>
                  <option value="">Unassigned</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Due Date</label>
                <input type="datetime-local" className="form-input" value={createForm.due_date} onChange={(e) => setCreateForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={createForm.notes || ''} onChange={(e) => setCreateForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create Task</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Assign Task</span>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Assign To</label>
                <select className="form-input" value={assignForm.assigned_user_id} onChange={(e) => setAssignForm(f => ({ ...f, assigned_user_id: e.target.value }))}>
                  <option value="">Select user...</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <textarea className="form-input" value={assignForm.reason} onChange={(e) => setAssignForm(f => ({ ...f, reason: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={!assignForm.assigned_user_id || updating === selectedTask.id}>
                {updating === selectedTask.id ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}