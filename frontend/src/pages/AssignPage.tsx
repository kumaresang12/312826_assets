import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_lead, update_lead, assign_lead, override_lead_priority, list_tasks, create_task, list_sales_reps } from '../api-client';
import type { Lead, LeadUpdate, Task, TaskCreate, SalesRep, LeadPriority } from '../types';
import { LEAD_PRIORITY_OPTIONS, TASK_TYPE_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lead, setLead] = useState<Lead | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editForm, setEditForm] = useState<LeadUpdate>({});
  const [assignRepId, setAssignRepId] = useState('');
  const [overrideForm, setOverrideForm] = useState<{ priority: LeadPriority; reason: string }>({ priority: 'Hot', reason: '' });
  const [taskForm, setTaskForm] = useState<TaskCreate>({ lead_id: '', task_type: 'Phone Call', title: '', description: '', priority: 'Normal', due_at: '' });
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [leadData, tasksData, repsData] = await Promise.all([
        get_lead(id),
        list_tasks({ lead_id: id, page_size: 100 }),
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
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleEdit = () => {
    if (!lead) return;
    setEditForm({
      first_name: lead.first_name, last_name: lead.last_name, email: lead.email,
      phone: lead.phone, company: lead.company, job_title: lead.job_title,
      territory: lead.territory, lead_score: lead.lead_score,
      expected_revenue: lead.expected_revenue, source: lead.source, notes: lead.notes
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;
    setSaving(true);
    try {
      const updated = await update_lead(lead.id, editForm);
      setLead(updated);
      setShowEditModal(false);
      setToast('Lead updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleAssign = () => {
    setAssignRepId(lead?.assigned_rep_id || '');
    setShowAssignModal(true);
  };
  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || !assignRepId) return;
    setSaving(true);
    try {
      const updated = await assign_lead(lead.id, { assigned_rep_id: assignRepId });
      setLead(updated);
      setShowAssignModal(false);
      setToast('Lead assigned');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleOverride = () => {
    setOverrideForm({ priority: lead?.priority || 'Hot', reason: '' });
    setShowOverrideModal(true);
  };
  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;
    setSaving(true);
    try {
      const updated = await override_lead_priority(lead.id, overrideForm);
      setLead(updated);
      setShowOverrideModal(false);
      setToast('Priority overridden');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleAddTask = () => {
    setTaskForm({ lead_id: id || '', task_type: 'Phone Call', title: '', description: '', priority: 'Normal', due_at: new Date(Date.now() + 86400000).toISOString().slice(0, 16) });
    setShowTaskModal(true);
  };
  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_task({ ...taskForm, due_at: new Date(taskForm.due_at).toISOString() });
      setTasks(t => [created, ...t]);
      setShowTaskModal(false);
      setToast('Task created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const formatCurrency = (val: number | null) => {
    if (val === null || val === undefined) return '-';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  };
  const getPriorityClass = (priority: string) => {
    const map: Record<string, string> = { 'Hot': 'pill-hot', 'Warm': 'pill-warm', 'Cold': 'pill-cold', 'Unqualified': 'pill-unqualified' };
    return map[priority] || 'pill-unqualified';
  };
  const getTierClass = (tier: string) => {
    const map: Record<string, string> = { 'Senior': 'pill-senior', 'Standard': 'pill-standard', 'Queue': 'pill-queue', 'Unassigned': 'pill-unassigned' };
    return map[tier] || 'pill-unassigned';
  };
  const getStatusClass = (status: string) => {
    const map: Record<string, string> = { 'Pending': 'pill-pending', 'In Progress': 'pill-inprogress', 'Completed': 'pill-completed', 'Overdue': 'pill-overdue', 'Escalated': 'pill-escalated' };
    return map[status] || 'pill-pending';
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!lead) return <div className="empty-state"><p>Lead not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 12 }}>← Back</button>
          <h1 className="detail-title">{lead.first_name} {lead.last_name}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>{lead.company}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={handleEdit}>Edit</button>
          <button className="btn btn-secondary" onClick={handleAssign}>Assign Rep</button>
          <button className="btn btn-primary" onClick={handleOverride}>Override Priority</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{lead.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{lead.phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Job Title</div><div className="detail-value">{lead.job_title || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Territory</div><div className="detail-value">{lead.territory}</div></div>
          <div className="detail-item"><div className="detail-label">Lead Score</div><div className="detail-value">{lead.lead_score}</div></div>
          <div className="detail-item"><div className="detail-label">Expected Revenue</div><div className="detail-value">{formatCurrency(lead.expected_revenue)}</div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill ${getPriorityClass(lead.priority)}`}>{lead.priority}</span>{lead.priority_override && <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--text-secondary)' }}>(Override)</span>}</div></div>
          <div className="detail-item"><div className="detail-label">Assignment Tier</div><div className="detail-value"><span className={`pill ${getTierClass(lead.assignment_tier)}`}>{lead.assignment_tier}</span></div></div>
          <div className="detail-item"><div className="detail-label">Assigned Rep</div><div className="detail-value">{lead.assigned_rep_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Source</div><div className="detail-value">{lead.source || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(lead.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(lead.updated_at).toLocaleString()}</div></div>
        </div>
        {lead.notes && <div className="detail-item" style={{ marginTop: 16 }}><div className="detail-label">Notes</div><div className="detail-value">{lead.notes}</div></div>}
        {lead.override_reason && <div className="detail-item" style={{ marginTop: 16 }}><div className="detail-label">Override Reason</div><div className="detail-value">{lead.override_reason}</div></div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 className="section-title" style={{ margin: 0 }}>Tasks ({tasks.length})</h3>
        <button className="btn btn-primary btn-sm" onClick={handleAddTask}>+ Add Task</button>
      </div>
      <div className="card">
        {tasks.length === 0 ? (
          <div className="empty-state"><p>No tasks for this lead</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Title</th><th>Type</th><th>Status</th><th>Priority</th><th>Due</th><th>Assigned To</th></tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task.id} className="clickable-row" onClick={() => navigate('/tasks')}>
                    <td>{task.title}</td>
                    <td>{task.task_type}</td>
                    <td><span className={`pill ${getStatusClass(task.status)}`}>{task.status}</span></td>
                    <td><span className={`pill ${getPriorityClass(task.priority)}`}>{task.priority}</span></td>
                    <td>{new Date(task.due_at).toLocaleDateString()}</td>
                    <td>{task.assigned_rep_name || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Lead</h2>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group"><label className="form-label required">First Name</label><input type="text" className="form-input" required value={editForm.first_name || ''} onChange={(e) => setEditForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label required">Last Name</label><input type="text" className="form-input" required value={editForm.last_name || ''} onChange={(e) => setEditForm(f => ({ ...f, last_name: e.target.value }))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" disabled value={editForm.email || ''} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input type="tel" className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label required">Company</label><input type="text" className="form-input" required value={editForm.company || ''} onChange={(e) => setEditForm(f => ({ ...f, company: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Job Title</label><input type="text" className="form-input" value={editForm.job_title || ''} onChange={(e) => setEditForm(f => ({ ...f, job_title: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label required">Territory</label><input type="text" className="form-input" required value={editForm.territory || ''} onChange={(e) => setEditForm(f => ({ ...f, territory: e.target.value }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group"><label className="form-label required">Lead Score</label><input type="number" className="form-input" required min={0} max={100} value={editForm.lead_score ?? ''} onChange={(e) => setEditForm(f => ({ ...f, lead_score: Number(e.target.value) }))} /></div>
                  <div className="form-group"><label className="form-label">Expected Revenue</label><input type="number" className="form-input" min={0} value={editForm.expected_revenue ?? ''} onChange={(e) => setEditForm(f => ({ ...f, expected_revenue: e.target.value ? Number(e.target.value) : null }))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Source</label><input type="text" className="form-input" value={editForm.source || ''} onChange={(e) => setEditForm(f => ({ ...f, source: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Sales Rep</h2>
              <button className="icon-btn" onClick={() => setShowAssignModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Sales Rep</label>
                  <select className="form-select" required value={assignRepId} onChange={(e) => setAssignRepId(e.target.value)}>
                    <option value="">Select a rep...</option>
                    {salesReps.map(r => <option key={r.id} value={r.id}>{r.first_name} {r.last_name} ({r.tier} - {r.territory})</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving || !assignRepId}>{saving ? 'Assigning...' : 'Assign'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showOverrideModal && (
        <div className="modal-overlay" onClick={() => setShowOverrideModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Override Priority</h2>
              <button className="icon-btn" onClick={() => setShowOverrideModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <form onSubmit={handleOverrideSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">New Priority</label>
                  <select className="form-select" required value={overrideForm.priority} onChange={(e) => setOverrideForm(f => ({ ...f, priority: e.target.value as LeadPriority }))}>
                    {LEAD_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Reason</label>
                  <textarea className="form-textarea" required value={overrideForm.reason} onChange={(e) => setOverrideForm(f => ({ ...f, reason: e.target.value }))} placeholder="Explain why the priority is being overridden..." />
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowOverrideModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving || !overrideForm.reason}>{saving ? 'Saving...' : 'Override'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Task</h2>
              <button className="icon-btn" onClick={() => setShowTaskModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <form onSubmit={handleTaskSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Title</label><input type="text" className="form-input" required value={taskForm.title} onChange={(e) => setTaskForm(f => ({ ...f, title: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" required value={taskForm.task_type} onChange={(e) => setTaskForm(f => ({ ...f, task_type: e.target.value as TaskCreate['task_type'] }))}>{TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={taskForm.priority || 'Normal'} onChange={(e) => setTaskForm(f => ({ ...f, priority: e.target.value as TaskCreate['priority'] }))}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Due Date/Time</label><input type="datetime-local" className="form-input" required value={taskForm.due_at} onChange={(e) => setTaskForm(f => ({ ...f, due_at: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Assigned Rep</label><select className="form-select" value={taskForm.assigned_rep_id || ''} onChange={(e) => setTaskForm(f => ({ ...f, assigned_rep_id: e.target.value || null }))}><option value="">Unassigned</option>{salesReps.map(r => <option key={r.id} value={r.id}>{r.first_name} {r.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={(e) => setTaskForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}