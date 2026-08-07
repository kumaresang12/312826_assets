import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_onboarding, update_onboarding, list_tasks, create_task, complete_task, list_exceptions, create_exception } from '../api-client';
import type { OnboardingResponse, OnboardingUpdate, TaskResponse, TaskCreate, ExceptionResponse, ExceptionCreate } from '../types';
import { ONBOARDING_STATUS_OPTIONS, OWNER_TYPE_OPTIONS, PRIORITY_OPTIONS, CATEGORY_OPTIONS, SEVERITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPill = (status: string) => {
  const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red', skipped: 'pill-yellow' };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
};
const priorityPill = (p: string) => {
  const colors: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${colors[p] || 'pill-gray'}`}>{p}</span>;
};
const severityPill = (s: string) => {
  const colors: Record<string, string> = { P1: 'pill-red', P2: 'pill-orange', P3: 'pill-yellow', P4: 'pill-blue', P5: 'pill-gray' };
  return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
};
const exceptionStatusPill = (status: string) => {
  const colors: Record<string, string> = { open: 'pill-red', investigating: 'pill-orange', resolved: 'pill-green', escalated: 'pill-purple' };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
};
export default function OnboardingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [onboarding, setOnboarding] = useState<OnboardingResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [exceptions, setExceptions] = useState<ExceptionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showExceptionModal, setShowExceptionModal] = useState(false);
  const [editForm, setEditForm] = useState<OnboardingUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ onboarding_id: '', title: '', owner_type: 'HR', due_date: '' });
  const [exceptionForm, setExceptionForm] = useState<ExceptionCreate>({ onboarding_id: '', title: '', category: 'document', severity: 'P3' });
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState<string | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [ob, tasksRes, excRes] = await Promise.all([
          get_onboarding(id),
          list_tasks({ onboarding_id: id }),
          list_exceptions({ onboarding_id: id })
        ]);
        setOnboarding(ob);
        setTasks(tasksRes.items);
        setExceptions(excRes.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!onboarding) return;
    setEditForm({
      department: onboarding.department, job_title: onboarding.job_title, job_family: onboarding.job_family,
      start_date: onboarding.start_date, location: onboarding.location, manager_name: onboarding.manager_name,
      manager_email: onboarding.manager_email, status: onboarding.status, notes: onboarding.notes
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_onboarding(id, editForm);
      setOnboarding(updated);
      setShowEditModal(false);
      showToast('Onboarding updated');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openTaskModal = () => {
    setTaskForm({ onboarding_id: id || '', title: '', owner_type: 'HR', due_date: '', priority: 'medium' });
    setShowTaskModal(true);
  };
  const handleTaskSubmit = async () => {
    setSaving(true);
    try {
      const created = await create_task(taskForm);
      setTasks([...tasks, created]);
      setShowTaskModal(false);
      showToast('Task created');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleCompleteTask = async (taskId: string) => {
    setCompleting(taskId);
    try {
      const updated = await complete_task(taskId);
      setTasks(tasks.map(t => t.id === updated.id ? updated : t));
      showToast('Task completed');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setCompleting(null); }
  };
  const openExceptionModal = () => {
    setExceptionForm({ onboarding_id: id || '', title: '', category: 'document', severity: 'P3' });
    setShowExceptionModal(true);
  };
  const handleExceptionSubmit = async () => {
    setSaving(true);
    try {
      const created = await create_exception(exceptionForm);
      setExceptions([...exceptions, created]);
      setShowExceptionModal(false);
      showToast('Exception created');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error || !onboarding) return <div className="empty-state"><p>{error || 'Not found'}</p></div>;
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Task' },
    { key: 'owner_type', header: 'Owner' },
    { key: 'assignee_name', header: 'Assignee' },
    { key: 'priority', header: 'Priority', render: (v) => priorityPill(String(v)) },
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'due_date', header: 'Due Date' },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="overdue">Yes</span> : 'No' }
  ];
  const exceptionColumns: Column<ExceptionResponse>[] = [
    { key: 'exception_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'category', header: 'Category' },
    { key: 'severity', header: 'Severity', render: (v) => severityPill(String(v)) },
    { key: 'status', header: 'Status', render: (v) => exceptionStatusPill(String(v)) }
  ];
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/onboardings')} style={{ marginBottom: '1rem' }}>← Back</button>
          <h1 className="detail-title">{onboarding.employee_name}</h1>
          <p className="detail-subtitle">{onboarding.onboarding_number} • {onboarding.job_title}</p>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{onboarding.employee_email}</div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{onboarding.department}</div></div>
          <div className="detail-item"><div className="detail-label">Location</div><div className="detail-value">{onboarding.location}</div></div>
          <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{onboarding.start_date}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{statusPill(onboarding.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{onboarding.progress_percent}% ({onboarding.tasks_completed}/{onboarding.tasks_total} tasks)</div></div>
          <div className="detail-item"><div className="detail-label">Manager</div><div className="detail-value">{onboarding.manager_name}</div></div>
          <div className="detail-item"><div className="detail-label">Manager Email</div><div className="detail-value">{onboarding.manager_email}</div></div>
        </div>
        {onboarding.notes && <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{onboarding.notes}</div></div>}
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="section-title">Tasks <button className="btn btn-primary btn-sm" onClick={openTaskModal}>+ Add Task</button></div>
        <DataTable
          data={tasks}
          columns={taskColumns}
          actions={(row) => row.status !== 'completed' ? (
            <button className="btn btn-sm btn-secondary" onClick={() => handleCompleteTask(row.id)} disabled={completing === row.id}>
              {completing === row.id ? '...' : 'Complete'}
            </button>
          ) : null}
        />
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="section-title">Exceptions <button className="btn btn-primary btn-sm" onClick={openExceptionModal}>+ Add Exception</button></div>
        <DataTable data={exceptions} columns={exceptionColumns} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Onboarding</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={editForm.department || ''} onChange={e => setEditForm({ ...editForm, department: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Job Title</label><input className="form-input" value={editForm.job_title || ''} onChange={e => setEditForm({ ...editForm, job_title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-input" value={editForm.start_date || ''} onChange={e => setEditForm({ ...editForm, start_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={editForm.location || ''} onChange={e => setEditForm({ ...editForm, location: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as OnboardingResponse['status'] })}>{ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Task</h2><button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Owner Type</label><select className="form-select" value={taskForm.owner_type} onChange={e => setTaskForm({ ...taskForm, owner_type: e.target.value as TaskCreate['owner_type'] })}>{OWNER_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assignee Name</label><input className="form-input" value={taskForm.assignee_name || ''} onChange={e => setTaskForm({ ...taskForm, assignee_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={taskForm.priority || 'medium'} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value as TaskCreate['priority'] })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Due Date</label><input type="date" className="form-input" value={taskForm.due_date} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={taskForm.is_blocking || false} onChange={e => setTaskForm({ ...taskForm, is_blocking: e.target.checked })} /><label>Is Blocking</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleTaskSubmit} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showExceptionModal && (
        <div className="modal-overlay" onClick={() => setShowExceptionModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Exception</h2><button className="modal-close" onClick={() => setShowExceptionModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={exceptionForm.title} onChange={e => setExceptionForm({ ...exceptionForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={exceptionForm.description || ''} onChange={e => setExceptionForm({ ...exceptionForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Category</label><select className="form-select" value={exceptionForm.category} onChange={e => setExceptionForm({ ...exceptionForm, category: e.target.value as ExceptionCreate['category'] })}>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={exceptionForm.severity} onChange={e => setExceptionForm({ ...exceptionForm, severity: e.target.value as ExceptionCreate['severity'] })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={exceptionForm.assigned_to_name || ''} onChange={e => setExceptionForm({ ...exceptionForm, assigned_to_name: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowExceptionModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleExceptionSubmit} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}