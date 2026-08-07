import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_lead, update_lead, list_follow_up_tasks, create_follow_up_task, complete_follow_up_task, list_sales_reps } from '../api-client';
import type { LeadResponse, LeadUpdateRequest, FollowUpTaskResponse, FollowUpTaskCreateRequest, SalesRepResponse } from '../types';
import { LEAD_STATUS_OPTIONS, PRIORITY_OPTIONS, PRODUCT_CATEGORY_OPTIONS, BUDGET_RANGE_OPTIONS, PURCHASE_TIMELINE_OPTIONS, TASK_TYPE_OPTIONS } from '../types';
const getStatusClass = (s: string) => {
  const map: Record<string, string> = { new: 'pill-gray', assigned: 'pill-blue', contacted: 'pill-yellow', qualified: 'pill-green', disqualified: 'pill-red', converted: 'pill-purple' };
  return map[s] || 'pill-gray';
};
const getPriorityClass = (p: string) => {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
  return map[p] || 'pill-gray';
};
const getTaskStatusClass = (s: string) => {
  const map: Record<string, string> = { pending: 'pill-yellow', completed: 'pill-green', skipped: 'pill-gray', overdue: 'pill-red' };
  return map[s] || 'pill-gray';
};
export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lead, setLead] = useState<LeadResponse | null>(null);
  const [tasks, setTasks] = useState<FollowUpTaskResponse[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRepResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editForm, setEditForm] = useState<LeadUpdateRequest>({});
  const [taskForm, setTaskForm] = useState<FollowUpTaskCreateRequest>({ lead_id: '', task_type: 'email', title: '', due_date: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [leadRes, tasksRes, repsRes] = await Promise.all([
          get_lead(id),
          list_follow_up_tasks({ lead_id: id, page_size: 50 }),
          list_sales_reps({ is_active: true, page_size: 100 })
        ]);
        setLead(leadRes);
        setTasks(tasksRes.items);
        setSalesReps(repsRes.items);
        setTaskForm(prev => ({ ...prev, lead_id: id }));
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openEditModal = () => {
    if (!lead) return;
    setEditForm({
      email: lead.email, first_name: lead.first_name, last_name: lead.last_name,
      company_name: lead.company_name || undefined, company_size: lead.company_size || undefined,
      phone: lead.phone || undefined, product_category: lead.product_category,
      budget_range: lead.budget_range || undefined, purchase_timeline: lead.purchase_timeline || undefined,
      status: lead.status, priority: lead.priority, marketing_consent: lead.marketing_consent,
      notes: lead.notes || undefined
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!lead) return;
    setSaving(true);
    try {
      const updated = await update_lead(lead.id, editForm);
      setLead(updated);
      setShowEditModal(false);
      showToast('Lead updated successfully');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleCreateTask = async () => {
    setSaving(true);
    try {
      const newTask = await create_follow_up_task(taskForm);
      setTasks([newTask, ...tasks]);
      setShowTaskModal(false);
      setTaskForm({ lead_id: id || '', task_type: 'email', title: '', due_date: '' });
      showToast('Task created successfully');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleCompleteTask = async (task: FollowUpTaskResponse) => {
    try {
      const updated = await complete_follow_up_task(task.id);
      setTasks(tasks.map(t => t.id === task.id ? updated : t));
      showToast('Task completed');
    } catch (e) { showToast((e as Error).message); }
  };
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!lead) return <div className="card">Lead not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{lead.first_name} {lead.last_name}</h1>
          <span className={`pill ${getStatusClass(lead.status)}`}>{lead.status}</span>
          <span className={`pill ${getPriorityClass(lead.priority)}`}>{lead.priority}</span>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Lead</button>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Contact Information</div>
          <div className="detail-row"><span className="detail-label">Lead #</span><span className="detail-value">{lead.lead_number}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{lead.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{lead.phone || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Company</span><span className="detail-value">{lead.company_name || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Company Size</span><span className="detail-value">{lead.company_size || '—'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Lead Details</div>
          <div className="detail-row"><span className="detail-label">Product Category</span><span className="detail-value">{lead.product_category.replace(/_/g, ' ')}</span></div>
          <div className="detail-row"><span className="detail-label">Budget Range</span><span className="detail-value">{lead.budget_range?.replace(/_/g, ' ') || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Timeline</span><span className="detail-value">{lead.purchase_timeline?.replace(/_/g, ' ') || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Source</span><span className="detail-value">{lead.source.replace(/_/g, ' ')}</span></div>
          <div className="detail-row"><span className="detail-label">Marketing Consent</span><span className="detail-value">{lead.marketing_consent ? 'Yes' : 'No'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Assignment</div>
          <div className="detail-row"><span className="detail-label">Assigned To</span><span className="detail-value">{lead.assigned_to_name || 'Unassigned'}</span></div>
          <div className="detail-row"><span className="detail-label">Assigned At</span><span className="detail-value">{lead.assigned_at ? new Date(lead.assigned_at).toLocaleString() : '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(lead.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(lead.updated_at).toLocaleString()}</span></div>
        </div>
        {lead.notes && (
          <div className="detail-section" style={{ gridColumn: 'span 2' }}>
            <div className="detail-section-title">Notes</div>
            <p style={{ whiteSpace: 'pre-wrap' }}>{lead.notes}</p>
          </div>
        )}
      </div>
      <div style={{ marginTop: '2rem' }}>
        <div className="section-header">
          <h2 className="section-title">Follow-up Tasks</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
        </div>
        {tasks.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-text">No tasks yet</div>
            <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>Create Task</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr><th>Title</th><th>Type</th><th>Due Date</th><th>Status</th><th>Assigned To</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task.id}>
                    <td>{task.title}</td>
                    <td><span className={`task-icon ${task.task_type}`}>{task.task_type === 'email' ? '✉' : task.task_type === 'call' ? '📞' : task.task_type === 'meeting' ? '📅' : '📋'}</span></td>
                    <td>{new Date(task.due_date).toLocaleString()}{task.is_overdue && <span className="pill pill-red" style={{ marginLeft: '0.5rem' }}>Overdue</span>}</td>
                    <td><span className={`pill ${getTaskStatusClass(task.status)}`}>{task.status}</span></td>
                    <td>{task.assigned_to_name || '—'}</td>
                    <td>{task.status === 'pending' && <button className="btn btn-sm btn-secondary" onClick={() => handleCompleteTask(task)}>Complete</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Lead</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as LeadUpdateRequest['status'] })}>
                    {LEAD_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as LeadUpdateRequest['priority'] })}>
                    {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Product Category</label>
                <select className="form-select" value={editForm.product_category || ''} onChange={e => setEditForm({ ...editForm, product_category: e.target.value as LeadUpdateRequest['product_category'] })}>
                  {PRODUCT_CATEGORY_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Budget Range</label>
                  <select className="form-select" value={editForm.budget_range || ''} onChange={e => setEditForm({ ...editForm, budget_range: e.target.value as LeadUpdateRequest['budget_range'] || undefined })}>
                    <option value="">Select...</option>
                    {BUDGET_RANGE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Timeline</label>
                  <select className="form-select" value={editForm.purchase_timeline || ''} onChange={e => setEditForm({ ...editForm, purchase_timeline: e.target.value as LeadUpdateRequest['purchase_timeline'] || undefined })}>
                    <option value="">Select...</option>
                    {PURCHASE_TIMELINE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Task</h2>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-select" value={taskForm.task_type} onChange={e => setTaskForm({ ...taskForm, task_type: e.target.value as FollowUpTaskCreateRequest['task_type'] })}>
                    {TASK_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Due Date</label>
                  <input type="datetime-local" className="form-input" value={taskForm.due_date?.slice(0, 16) || ''} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={taskForm.assigned_to_id || ''} onChange={e => setTaskForm({ ...taskForm, assigned_to_id: e.target.value || undefined })}>
                  <option value="">Unassigned</option>
                  {salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateTask} disabled={saving || !taskForm.title || !taskForm.due_date}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}