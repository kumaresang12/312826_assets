import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_follow_up_tasks, create_follow_up_task, update_follow_up_task, delete_follow_up_task, complete_follow_up_task, list_leads, list_sales_reps } from '../api-client';
import type { FollowUpTaskResponse, FollowUpTaskCreate, FollowUpTaskUpdate, FollowUpTaskListParams, LeadResponse, SalesRepResponse } from '../types';
import { TASK_TYPE_OPTIONS, TASK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<FollowUpTaskResponse[]>([]);
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRepResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<FollowUpTaskListParams>({
    status: searchParams.get('status') as FollowUpTaskListParams['status'] || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<FollowUpTaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<FollowUpTaskCreate>({ lead_id: '', task_type: 'email', description: '', due_date: '' });
  const [editForm, setEditForm] = useState<FollowUpTaskUpdate>({});
  const [completing, setCompleting] = useState<string | null>(null);
  const loadData = async (params: FollowUpTaskListParams = filters) => {
    setLoading(true);
    setError(null);
    try {
      const [tasksRes, leadsRes, repsRes] = await Promise.all([
        list_follow_up_tasks(params),
        list_leads({ page_size: 100 }),
        list_sales_reps({ is_active: true, page_size: 100 })
      ]);
      setTasks(tasksRes.items);
      setTotal(tasksRes.total);
      setPage(tasksRes.page);
      setTotalPages(tasksRes.total_pages);
      setLeads(leadsRes.items);
      setSalesReps(repsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_follow_up_task(createForm);
      setTasks(prev => [created, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ lead_id: '', task_type: 'email', description: '', due_date: '' });
      setToast('Task created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!selectedTask) return;
    try {
      const updated = await update_follow_up_task(selectedTask.id, editForm);
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setShowEditModal(false);
      setSelectedTask(null);
      setToast('Task updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (task: FollowUpTaskResponse) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_follow_up_task(task.id);
      setTasks(prev => prev.filter(t => t.id !== task.id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleComplete = async (task: FollowUpTaskResponse) => {
    setCompleting(task.id);
    try {
      const updated = await complete_follow_up_task(task.id);
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setToast('Task completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };
  const openEdit = (task: FollowUpTaskResponse) => {
    setSelectedTask(task);
    setEditForm({ task_type: task.task_type, description: task.description, due_date: task.due_date, assigned_to_id: task.assigned_to_id || undefined, status: task.status });
    setShowEditModal(true);
  };
  const taskTypeIcon = (type: string) => ({ email: '📧', call: '📞', meeting: '📅', demo: '🎬' }[type] || '📋');
  const columns: Column<FollowUpTaskResponse>[] = [
    { key: 'lead_name', header: 'Lead', render: (v, row) => <span className="link" onClick={e => { e.stopPropagation(); navigate(`/leads/${row.lead_id}`); }}>{String(v)}</span> },
    { key: 'lead_company', header: 'Company' },
    { key: 'task_type', header: 'Type', render: v => <span>{taskTypeIcon(String(v))} {String(v)}</span> },
    { key: 'description', header: 'Description', render: v => <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill task-pill-${v}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        {row.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={() => handleComplete(row)} disabled={completing === row.id}>{completing === row.id ? '...' : '✓'}</button>}
        <button className="btn btn-sm btn-icon btn-secondary" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn btn-sm btn-icon btn-danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as FollowUpTaskListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.task_type || ''} onChange={e => setFilters(f => ({ ...f, task_type: e.target.value as FollowUpTaskListParams['task_type'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <select className="select" value={filters.assigned_to_id || ''} onChange={e => setFilters(f => ({ ...f, assigned_to_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due From</label>
          <input type="date" className="input" value={filters.due_date_from || ''} onChange={e => setFilters(f => ({ ...f, due_date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due To</label>
          <input type="date" className="input" value={filters.due_date_to || ''} onChange={e => setFilters(f => ({ ...f, due_date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? <div className="loading">Loading tasks...</div> : error ? <div className="empty-state"><p>{error}</p></div> : tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No tasks scheduled</div>
          <p>Create a follow-up task to get started</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreateModal(true)}>+ Add Task</button>
        </div>
      ) : (
        <>
          <DataTable<FollowUpTaskResponse> data={tasks} columns={columns} />
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Task</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Lead</label><select className="form-select" value={createForm.lead_id} onChange={e => setCreateForm(f => ({ ...f, lead_id: e.target.value }))}><option value="">Select lead...</option>{leads.map(l => <option key={l.id} value={l.id}>{l.first_name} {l.last_name} ({l.company_name || 'No company'})</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" value={createForm.task_type} onChange={e => setCreateForm(f => ({ ...f, task_type: e.target.value as FollowUpTaskCreate['task_type'] }))}>{TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Due Date</label><input className="form-input" type="datetime-local" value={createForm.due_date} onChange={e => setCreateForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Assign To</label><select className="form-select" value={createForm.assigned_to_id || ''} onChange={e => setCreateForm(f => ({ ...f, assigned_to_id: e.target.value || undefined }))}><option value="">Unassigned</option>{salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.lead_id || !createForm.description || !createForm.due_date}>Create</button></div>
          </div>
        </div>
      )}
      {showEditModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Task</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Task Type</label><select className="form-select" value={editForm.task_type || ''} onChange={e => setEditForm(f => ({ ...f, task_type: e.target.value as FollowUpTaskUpdate['task_type'] }))}>{TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as FollowUpTaskUpdate['status'] }))}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="datetime-local" value={editForm.due_date?.slice(0, 16) || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Assign To</label><select className="form-select" value={editForm.assigned_to_id || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to_id: e.target.value || undefined }))}><option value="">Unassigned</option>{salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}