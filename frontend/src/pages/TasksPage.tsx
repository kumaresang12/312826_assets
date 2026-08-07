import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_follow_up_tasks, create_follow_up_task, update_follow_up_task, delete_follow_up_task, complete_follow_up_task, list_leads, list_sales_reps } from '../api-client';
import type { FollowUpTaskResponse, FollowUpTaskListParams, FollowUpTaskCreateRequest, FollowUpTaskUpdateRequest, LeadResponse, SalesRepResponse } from '../types';
import { TASK_TYPE_OPTIONS, TASK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getTaskStatusClass = (s: string) => {
  const map: Record<string, string> = { pending: 'pill-yellow', completed: 'pill-green', skipped: 'pill-gray', overdue: 'pill-red' };
  return map[s] || 'pill-gray';
};
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<FollowUpTaskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRepResponse[]>([]);
  const [filters, setFilters] = useState<FollowUpTaskListParams>({
    lead_id: searchParams.get('lead_id') || undefined,
    assigned_to_id: searchParams.get('assigned_to_id') || undefined,
    status: (searchParams.get('status') as FollowUpTaskListParams['status']) || undefined,
    task_type: (searchParams.get('task_type') as FollowUpTaskListParams['task_type']) || undefined,
    due_from: searchParams.get('due_from') || undefined,
    due_to: searchParams.get('due_to') || undefined,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<FollowUpTaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<FollowUpTaskCreateRequest>({ lead_id: '', task_type: 'email', title: '', due_date: '' });
  const [editForm, setEditForm] = useState<FollowUpTaskUpdateRequest>({});
  const [completeNotes, setCompleteNotes] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [leadsRes, repsRes] = await Promise.all([
          list_leads({ page_size: 100 }),
          list_sales_reps({ is_active: true, page_size: 100 })
        ]);
        setLeads(leadsRes.items);
        setSalesReps(repsRes.items);
      } catch (e) { console.error(e); }
    };
    loadOptions();
  }, []);
  const loadTasks = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_follow_up_tasks({ ...filters, page: p, page_size: 20 });
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadTasks(1); }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleFilterChange = (key: keyof FollowUpTaskListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v) params.set(k, String(v)); });
    setSearchParams(params);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_follow_up_task(createForm);
      setShowCreateModal(false);
      setCreateForm({ lead_id: '', task_type: 'email', title: '', due_date: '' });
      showToast('Task created successfully');
      loadTasks(1);
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleEdit = async () => {
    if (!selectedTask) return;
    setSaving(true);
    try {
      await update_follow_up_task(String(selectedTask.id), editForm);
      setShowEditModal(false);
      showToast('Task updated successfully');
      loadTasks();
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (task: FollowUpTaskResponse) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_follow_up_task(String(task.id));
      showToast('Task deleted');
      loadTasks();
    } catch (e) { showToast((e as Error).message); }
  };
  const handleComplete = async () => {
    if (!selectedTask) return;
    setSaving(true);
    try {
      await complete_follow_up_task(String(selectedTask.id), completeNotes || undefined);
      setShowCompleteModal(false);
      setCompleteNotes('');
      showToast('Task completed');
      loadTasks();
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openEditModal = (task: FollowUpTaskResponse) => {
    setSelectedTask(task);
    setEditForm({
      task_type: task.task_type, title: task.title, description: task.description || undefined,
      due_date: task.due_date, status: task.status, assigned_to_id: task.assigned_to_id || undefined
    });
    setShowEditModal(true);
  };
  const openCompleteModal = (task: FollowUpTaskResponse) => {
    setSelectedTask(task);
    setCompleteNotes('');
    setShowCompleteModal(true);
  };
  const columns: Column<FollowUpTaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'lead_name', header: 'Lead' },
    { key: 'task_type', header: 'Type', render: v => <span className={`task-icon ${v}`}>{v === 'email' ? '✉' : v === 'call' ? '📞' : v === 'meeting' ? '📅' : '📋'}</span> },
    { key: 'due_date', header: 'Due Date', render: v => new Date(String(v)).toLocaleString() },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getTaskStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '—' },
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="pill pill-red">Yes</span> : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.status === 'pending' && <button className="icon-btn success" onClick={() => openCompleteModal(row)} title="Complete">✓</button>}
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑</button>
      </div>
    )}
  ];
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Lead</label>
          <select className="filter-select" value={filters.lead_id || ''} onChange={e => handleFilterChange('lead_id', e.target.value)}>
            <option value="">All</option>
            {leads.map(l => <option key={l.id} value={l.id}>{l.first_name} {l.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <select className="filter-select" value={filters.assigned_to_id || ''} onChange={e => handleFilterChange('assigned_to_id', e.target.value)}>
            <option value="">All</option>
            {salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.task_type || ''} onChange={e => handleFilterChange('task_type', e.target.value)}>
            <option value="">All</option>
            {TASK_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due From</label>
          <input type="date" className="filter-input" value={filters.due_from || ''} onChange={e => handleFilterChange('due_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due To</label>
          <input type="date" className="filter-input" value={filters.due_to || ''} onChange={e => handleFilterChange('due_to', e.target.value)} />
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner" /></div> : tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">✓</div>
          <div className="empty-state-text">No tasks found</div>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Add Task</button>
        </div>
      ) : (
        <>
          <DataTable data={tasks} columns={columns} />
          <div className="pagination">
            <span className="pagination-info">Showing {tasks.length} of {total} tasks</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => loadTasks(page - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => loadTasks(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Task</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Lead</label>
                <select className="form-select" value={createForm.lead_id} onChange={e => setCreateForm({ ...createForm, lead_id: e.target.value })}>
                  <option value="">Select lead...</option>
                  {leads.map(l => <option key={l.id} value={l.id}>{l.first_name} {l.last_name} - {l.company_name || 'N/A'}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={createForm.title} onChange={e => setCreateForm({ ...createForm, title: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-select" value={createForm.task_type} onChange={e => setCreateForm({ ...createForm, task_type: e.target.value as FollowUpTaskCreateRequest['task_type'] })}>
                    {TASK_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Due Date</label>
                  <input type="datetime-local" className="form-input" value={createForm.due_date?.slice(0, 16) || ''} onChange={e => setCreateForm({ ...createForm, due_date: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={createForm.assigned_to_id || ''} onChange={e => setCreateForm({ ...createForm, assigned_to_id: e.target.value || undefined })}>
                  <option value="">Unassigned</option>
                  {salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.lead_id || !createForm.title || !createForm.due_date}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={editForm.task_type || ''} onChange={e => setEditForm({ ...editForm, task_type: e.target.value as FollowUpTaskUpdateRequest['task_type'] })}>
                    {TASK_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as FollowUpTaskUpdateRequest['status'] })}>
                    {TASK_STATUS_OPTIONS.filter(s => s !== 'overdue').map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="datetime-local" className="form-input" value={editForm.due_date?.slice(0, 16) || ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value ? new Date(e.target.value).toISOString() : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={editForm.assigned_to_id || ''} onChange={e => setEditForm({ ...editForm, assigned_to_id: e.target.value || undefined })}>
                  <option value="">Unassigned</option>
                  {salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showCompleteModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowCompleteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Complete Task</h2>
              <button className="modal-close" onClick={() => setShowCompleteModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Mark task "<strong>{selectedTask.title}</strong>" as completed?</p>
              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <textarea className="form-textarea" value={completeNotes} onChange={e => setCompleteNotes(e.target.value)} placeholder="Add completion notes..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCompleteModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleComplete} disabled={saving}>{saving ? 'Completing...' : 'Complete'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}