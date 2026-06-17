import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_tasks, list_applications, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, Priority, ApplicationResponse } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({ sort_by: 'due_date', order: 'asc', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', application_id: '', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [priorityDropdown, setPriorityDropdown] = useState<string | null>(null);
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) { console.error(e); }
  };
  const loadData = async (params: TaskListParams) => {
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
  useEffect(() => { loadApps(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleAssigneeSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, assignee: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as TaskListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', application_id: applications[0]?.id || '', priority: 'medium' });
    setShowModal(true);
  };
  const openEdit = (item: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || '',
      application_id: item.application_id,
      status: item.status,
      priority: item.priority,
      assignee: item.assignee || '',
      due_date: item.due_date || '',
      estimated_hours: item.estimated_hours || undefined,
      actual_hours: item.actual_hours || undefined
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_task(editItem.id, form as TaskUpdate);
        setTasks(t => t.map(x => x.id === updated.id ? updated : x));
        showToast('Task updated', 'success');
      } else {
        await create_task(form);
        loadData(filters);
        showToast('Task created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(item.id);
      setTasks(t => t.filter(x => x.id !== item.id));
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (item: TaskResponse, newStatus: TaskStatus) => {
    try {
      const updated = await update_task(item.id, { status: newStatus });
      setTasks(t => t.map(x => x.id === updated.id ? updated : x));
      setStatusDropdown(null);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handlePriorityChange = async (item: TaskResponse, newPriority: Priority) => {
    try {
      const updated = await update_task(item.id, { priority: newPriority });
      setTasks(t => t.map(x => x.id === updated.id ? updated : x));
      setPriorityDropdown(null);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusClass = (status: TaskStatus) => {
    switch (status) {
      case 'completed': return 'pill-green';
      case 'in_progress': return 'pill-blue';
      case 'blocked': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const getPriorityClass = (priority: Priority) => {
    switch (priority) {
      case 'critical': return 'pill-red';
      case 'high': return 'pill-orange';
      case 'medium': return 'pill-yellow';
      default: return 'pill-gray';
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title', sortable: true },
    { key: 'application_name', header: 'Application', render: (v, row) => (
      <span className="clickable" onClick={(e) => { e.stopPropagation(); navigate(`/applications/${row.application_id}`); }}>{v as string}</span>
    )},
    { key: 'priority', header: 'Priority', sortable: true, render: (v, row) => (
      <div className="pill-wrapper">
        <span className={`pill ${getPriorityClass(v as Priority)}`} onClick={(e) => { e.stopPropagation(); setPriorityDropdown(priorityDropdown === row.id ? null : row.id); }}>
          {v as string}
        </span>
        {priorityDropdown === row.id && (
          <div className="inline-dropdown">
            {PRIORITY_OPTIONS.map(p => (
              <div key={p} className="inline-dropdown-item" onClick={(e) => { e.stopPropagation(); handlePriorityChange(row, p); }}>{p}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'status', header: 'Status', sortable: true, render: (v, row) => (
      <div className="pill-wrapper">
        <span className={`pill ${getStatusClass(v as TaskStatus)}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
          {(v as string).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="inline-dropdown">
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} className="inline-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                {s.replace('_', ' ')}
              </div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', sortable: true, render: (v, row) => (
      <span>
        {v ? new Date(v as string).toLocaleDateString() : '-'}
        {row.is_overdue && <span className="badge badge-overdue" style={{ marginLeft: '8px' }}>Overdue</span>}
      </span>
    )},
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => v !== null && v !== undefined ? v : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={(e) => openEdit(row, e)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button className="action-btn danger" onClick={(e) => handleDelete(row, e)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
          </svg>
        </button>
      </div>
    )}
  ];
  return (
    <div onClick={() => { setStatusDropdown(null); setPriorityDropdown(null); }}>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate} disabled={applications.length === 0}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Task
        </button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search tasks..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.application_id || ''} onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <input type="text" className="filter-input" placeholder="Filter by assignee..." onChange={e => handleAssigneeSearch(e.target.value)} />
      </div>
      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        sortBy={filters.sort_by}
        order={filters.order}
        onSort={handleSort}
        emptyMessage="No tasks found. Click +Add Task to create one."
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages} ({total} total)</span>
          <button disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-input" value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}>
                  <option value="">Select application</option>
                  {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-input" value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" min="0" step="0.5" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" min="0" step="0.5" className="form-input" value={form.actual_hours || ''} onChange={e => setForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.title || !form.application_id}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}