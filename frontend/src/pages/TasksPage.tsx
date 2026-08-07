import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_tasks, create_task, update_task, complete_task, list_applications } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskCompletion, TaskListParams, ApplicationResponse } from '../types';
import { TASK_TYPE_OPTIONS, ASSIGNED_ROLE_OPTIONS, TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const taskStatusPillClass = (s: string) => {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', escalated: 'pill-red' };
  return map[s] || 'pill-gray';
};
const priorityPillClass = (p: string) => {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
  return map[p] || 'pill-gray';
};
export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskResponse | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    assigned_role: '',
    status: '',
    task_type: '',
  });
  const [createForm, setCreateForm] = useState<TaskCreate>({
    application_id: '',
    task_type: 'document_validation',
    assigned_role: 'operations',
    title: '',
    priority: 'medium',
  });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [completeForm, setCompleteForm] = useState<TaskCompletion>({ outcome: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (f: TaskListParams, p: number) => {
    setLoading(true);
    try {
      const [tasksData, appsData] = await Promise.all([
        list_tasks({ ...f, page: p, page_size: 20 }),
        list_applications({ page_size: 100 }),
      ]);
      setTasks(tasksData.items);
      setTotal(tasksData.total);
      setApps(appsData.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters, page); }, [filters, page]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_task(createForm);
      setShowCreateModal(false);
      setCreateForm({ application_id: '', task_type: 'document_validation', assigned_role: 'operations', title: '', priority: 'medium' });
      setToast('Task created');
      loadData(filters, page);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEdit = (task: TaskResponse) => {
    setSelectedTask(task);
    setEditForm({
      status: task.status,
      priority: task.priority,
      due_date: task.due_date || undefined,
      notes: task.notes || '',
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      await update_task(selectedTask.id, editForm);
      setShowEditModal(false);
      setToast('Task updated');
      loadData(filters, page);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const openComplete = (task: TaskResponse) => {
    setSelectedTask(task);
    setCompleteForm({ outcome: '' });
    setShowCompleteModal(true);
  };
  const handleComplete = async () => {
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      await complete_task(selectedTask.id, completeForm);
      setShowCompleteModal(false);
      setToast('Task completed');
      loadData(filters, page);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'task_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'application_id', header: 'Application', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'assigned_role', header: 'Role', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${taskStatusPillClass(v as string)}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass(v as string)}`}>{v as string}</span> },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => loadData(filters, page)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Task</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Assigned Role</label>
          <select className="filter-select" value={filters.assigned_role || ''} onChange={(e) => setFilters({ ...filters, assigned_role: e.target.value })}>
            <option value="">All</option>
            {ASSIGNED_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Task Type</label>
          <select className="filter-select" value={filters.task_type || ''} onChange={(e) => setFilters({ ...filters, task_type: e.target.value })}>
            <option value="">All</option>
            {TASK_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? <div className="loading">Loading...</div> : (
            <DataTable<TaskResponse>
              data={tasks}
              columns={columns}
              onRowClick={(r) => navigate(`/applications/${r.application_id}`)}
              actions={(r) => (
                <div className="actions-row">
                  {r.status !== 'completed' && <button className="btn btn-sm btn-primary" onClick={() => openComplete(r)}>Complete</button>}
                  <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(r)}>Edit</button>
                </div>
              )}
            />
          )}
        </div>
      </div>
      <div className="pagination">
        <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
        <span className="pagination-info">Page {page} of {Math.ceil(total / 20) || 1}</span>
        <button className="btn btn-secondary btn-sm" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Next</button>
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Task</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-select" value={createForm.application_id} onChange={(e) => setCreateForm({ ...createForm, application_id: e.target.value })}>
                  <option value="">Select application...</option>
                  {apps.map((a) => <option key={a.id} value={a.id}>{a.application_number} - {a.applicant_first_name} {a.applicant_last_name}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" value={createForm.task_type} onChange={(e) => setCreateForm({ ...createForm, task_type: e.target.value as TaskCreate['task_type'] })}>{TASK_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Assigned Role</label><select className="form-select" value={createForm.assigned_role} onChange={(e) => setCreateForm({ ...createForm, assigned_role: e.target.value as TaskCreate['assigned_role'] })}>{ASSIGNED_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as TaskCreate['priority'] })}>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="datetime-local" value={createForm.due_date || ''} onChange={(e) => setCreateForm({ ...createForm, due_date: e.target.value || null })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting || !createForm.application_id || !createForm.title} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEditModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Task</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TaskUpdate['status'] })}>{TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as TaskUpdate['priority'] })}>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="datetime-local" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showCompleteModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowCompleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Complete Task</h2><button className="modal-close" onClick={() => setShowCompleteModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Outcome</label><input className="form-input" value={completeForm.outcome} onChange={(e) => setCompleteForm({ ...completeForm, outcome: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={completeForm.notes || ''} onChange={(e) => setCompleteForm({ ...completeForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCompleteModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting || !completeForm.outcome} onClick={handleComplete}>{submitting ? 'Completing...' : 'Complete'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('created') || toast.includes('updated') || toast.includes('completed') ? 'success' : 'error'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}