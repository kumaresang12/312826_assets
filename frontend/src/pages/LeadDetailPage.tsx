import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_lead, update_lead, reassign_lead, list_follow_up_tasks, create_follow_up_task, complete_follow_up_task, list_sales_reps } from '../api-client';
import type { LeadResponse, LeadUpdate, FollowUpTaskResponse, FollowUpTaskCreate, SalesRepResponse, ReassignRequest } from '../types';
import { LEAD_STATUS_OPTIONS, PRODUCT_CATEGORY_OPTIONS, BUDGET_RANGE_OPTIONS, PURCHASE_TIMELINE_OPTIONS, TASK_TYPE_OPTIONS } from '../types';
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
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editForm, setEditForm] = useState<LeadUpdate>({});
  const [reassignForm, setReassignForm] = useState<ReassignRequest>({ sales_rep_id: '' });
  const [taskForm, setTaskForm] = useState<FollowUpTaskCreate>({ lead_id: '', task_type: 'email', description: '', due_date: '' });
  const [completing, setCompleting] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [leadData, tasksData, repsData] = await Promise.all([
        get_lead(id),
        list_follow_up_tasks({ lead_id: id, page_size: 100 }),
        list_sales_reps({ is_active: true, page_size: 100 })
      ]);
      setLead(leadData);
      setTasks(tasksData.items);
      setSalesReps(repsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleEdit = async () => {
    if (!lead) return;
    try {
      const updated = await update_lead(lead.id, editForm);
      setLead(updated);
      setShowEditModal(false);
      setToast('Lead updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleReassign = async () => {
    if (!lead || !reassignForm.sales_rep_id) return;
    try {
      const updated = await reassign_lead(lead.id, reassignForm);
      setLead(updated);
      setShowReassignModal(false);
      setReassignForm({ sales_rep_id: '' });
      setToast('Lead reassigned');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateTask = async () => {
    if (!id) return;
    try {
      const created = await create_follow_up_task({ ...taskForm, lead_id: id });
      setTasks(prev => [created, ...prev]);
      setShowTaskModal(false);
      setTaskForm({ lead_id: '', task_type: 'email', description: '', due_date: '' });
      setToast('Task created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCompleteTask = async (taskId: string) => {
    setCompleting(taskId);
    try {
      const updated = await complete_follow_up_task(taskId);
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setToast('Task completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };
  const openEdit = () => {
    if (!lead) return;
    setEditForm({ first_name: lead.first_name, last_name: lead.last_name, phone: lead.phone, company_name: lead.company_name, company_size: lead.company_size, job_title: lead.job_title, product_category: lead.product_category, status: lead.status, budget_range: lead.budget_range, purchase_timeline: lead.purchase_timeline, notes: lead.notes, marketing_consent: lead.marketing_consent });
    setShowEditModal(true);
  };
  if (loading) return <div className="loading">Loading lead...</div>;
  if (error || !lead) return <div className="empty-state"><p>{error || 'Lead not found'}</p><button className="btn btn-secondary" onClick={() => navigate('/leads')}>Back to Leads</button></div>;
  const taskTypeIcon = (type: string) => ({ email: '📧', call: '📞', meeting: '📅', demo: '🎬' }[type] || '📋');
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{lead.lead_number}: {lead.first_name} {lead.last_name}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openEdit}>✏️ Edit</button>
          <button className="btn btn-secondary" onClick={() => { setReassignForm({ sales_rep_id: '' }); setShowReassignModal(true); }}>🔄 Reassign</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{lead.email}</span></div>
          <div className="detail-item"><span className="detail-label">Phone</span><span className="detail-value">{lead.phone || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Company</span><span className="detail-value">{lead.company_name || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Company Size</span><span className="detail-value">{lead.company_size || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Job Title</span><span className="detail-value">{lead.job_title || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Status</span><span className={`pill pill-${lead.status}`}>{lead.status}</span></div>
          <div className="detail-item"><span className="detail-label">Priority</span><span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority}</span></div>
          <div className="detail-item"><span className="detail-label">Product Category</span><span className="detail-value">{lead.product_category.replace(/_/g, ' ')}</span></div>
          <div className="detail-item"><span className="detail-label">Lead Source</span><span className="detail-value">{lead.lead_source || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Budget Range</span><span className="detail-value">{lead.budget_range?.replace(/_/g, ' ') || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Purchase Timeline</span><span className="detail-value">{lead.purchase_timeline?.replace(/_/g, ' ') || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Assigned To</span><span className="detail-value">{lead.assigned_to_name || 'Unassigned'}</span></div>
          <div className="detail-item"><span className="detail-label">SLA Deadline</span><span className={`detail-value ${lead.is_sla_breached ? 'sla-breached' : ''}`}>{lead.sla_deadline ? new Date(lead.sla_deadline).toLocaleString() : '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Marketing Consent</span><span className="detail-value">{lead.marketing_consent ? 'Yes' : 'No'}</span></div>
          <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{new Date(lead.created_at).toLocaleString()}</span></div>
          <div className="detail-item"><span className="detail-label">Updated</span><span className="detail-value">{new Date(lead.updated_at).toLocaleString()}</span></div>
        </div>
        {lead.notes && <div style={{ marginTop: '1rem' }}><span className="detail-label">Notes</span><p style={{ marginTop: '0.25rem' }}>{lead.notes}</p></div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
        <h3 className="section-title" style={{ margin: 0 }}>Follow-up Tasks ({tasks.length})</h3>
        <button className="btn btn-primary btn-sm" onClick={() => { setTaskForm({ lead_id: id!, task_type: 'email', description: '', due_date: '' }); setShowTaskModal(true); }}>+ Add Task</button>
      </div>
      {tasks.length === 0 ? <div className="empty-state" style={{ padding: '2rem' }}>No tasks scheduled</div> : (
        <div className="table-container" style={{ marginTop: '1rem' }}>
          <table>
            <thead><tr><th>Type</th><th>Description</th><th>Status</th><th>Due Date</th><th>Assigned</th><th>Action</th></tr></thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id}>
                  <td>{taskTypeIcon(task.task_type)} {task.task_type}</td>
                  <td>{task.description}</td>
                  <td><span className={`pill task-pill-${task.status}`}>{task.status}</span></td>
                  <td>{new Date(task.due_date).toLocaleDateString()}</td>
                  <td>{task.assigned_to_name || '-'}</td>
                  <td>{task.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={() => handleCompleteTask(task.id)} disabled={completing === task.id}>{completing === task.id ? '...' : '✓ Complete'}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Lead</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Company</label><input className="form-input" value={editForm.company_name || ''} onChange={e => setEditForm(f => ({ ...f, company_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as LeadUpdate['status'] }))}>{LEAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Product Category</label><select className="form-select" value={editForm.product_category || ''} onChange={e => setEditForm(f => ({ ...f, product_category: e.target.value as LeadUpdate['product_category'] }))}>{PRODUCT_CATEGORY_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Budget Range</label><select className="form-select" value={editForm.budget_range || ''} onChange={e => setEditForm(f => ({ ...f, budget_range: e.target.value as LeadUpdate['budget_range'] || undefined }))}><option value="">Select...</option>{BUDGET_RANGE_OPTIONS.map(b => <option key={b} value={b}>{b.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Purchase Timeline</label><select className="form-select" value={editForm.purchase_timeline || ''} onChange={e => setEditForm(f => ({ ...f, purchase_timeline: e.target.value as LeadUpdate['purchase_timeline'] || undefined }))}><option value="">Select...</option>{PURCHASE_TIMELINE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {showReassignModal && (
        <div className="modal-overlay" onClick={() => setShowReassignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Reassign Lead</h2><button className="modal-close" onClick={() => setShowReassignModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">New Sales Rep</label><select className="form-select" value={reassignForm.sales_rep_id} onChange={e => setReassignForm(f => ({ ...f, sales_rep_id: e.target.value }))}><option value="">Select...</option>{salesReps.map(r => <option key={r.id} value={r.id}>{r.name} ({r.team})</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={reassignForm.reason || ''} onChange={e => setReassignForm(f => ({ ...f, reason: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowReassignModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleReassign} disabled={!reassignForm.sales_rep_id}>Reassign</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Task</h2><button className="modal-close" onClick={() => setShowTaskModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" value={taskForm.task_type} onChange={e => setTaskForm(f => ({ ...f, task_type: e.target.value as FollowUpTaskCreate['task_type'] }))}>{TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Due Date</label><input className="form-input" type="datetime-local" value={taskForm.due_date} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Assign To</label><select className="form-select" value={taskForm.assigned_to_id || ''} onChange={e => setTaskForm(f => ({ ...f, assigned_to_id: e.target.value || undefined }))}><option value="">Unassigned</option>{salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateTask} disabled={!taskForm.description || !taskForm.due_date}>Create Task</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}