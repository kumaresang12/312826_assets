import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_employee, update_employee, approve_gate, list_tasks, list_documents, create_task, create_document } from '../api-client';
import type { EmployeeResponse, EmployeeUpdate, TaskResponse, DocumentResponse, TaskCreate, DocumentCreate, OnboardingStatus, Department, TaskCategory, TaskPriority, DocumentType, AssignedRole } from '../types';
import { ONBOARDING_STATUS_OPTIONS, DEPARTMENT_OPTIONS, JOB_LEVEL_OPTIONS, WORK_LOCATION_OPTIONS, TASK_CATEGORY_OPTIONS, TASK_PRIORITY_OPTIONS, DOCUMENT_TYPE_OPTIONS, ASSIGNED_ROLE_OPTIONS } from '../types';

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [approvingGate, setApprovingGate] = useState<number | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<EmployeeUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ employee_id: '', title: '', category: 'document', due_date: '' });
  const [docForm, setDocForm] = useState<DocumentCreate>({ employee_id: '', document_type: 'i9_section1', file_name: '' });

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [emp, tasksData, docsData] = await Promise.all([
        get_employee(id),
        list_tasks({ employee_id: id, page_size: 50 }),
        list_documents({ employee_id: id, page_size: 50 })
      ]);
      setEmployee(emp);
      setTasks(tasksData.items);
      setDocuments(docsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleApproveGate = async (gateNumber: number) => {
    if (!id) return;
    setApprovingGate(gateNumber);
    try {
      const updated = await approve_gate(id, gateNumber);
      setEmployee(updated);
      setToast(`Gate ${gateNumber} approved`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setApprovingGate(null);
    }
  };

  const openEditModal = () => {
    if (!employee) return;
    setEditForm({
      first_name: employee.first_name, last_name: employee.last_name, phone: employee.phone || '',
      department: employee.department, job_title: employee.job_title, job_level: employee.job_level,
      start_date: employee.start_date, manager_name: employee.manager_name, manager_email: employee.manager_email || '',
      work_location: employee.work_location, onboarding_status: employee.onboarding_status
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_employee(id, editForm);
      setEmployee(updated);
      setShowEditModal(false);
      setToast('Employee updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openTaskModal = () => {
    setTaskForm({ employee_id: id || '', title: '', category: 'document', due_date: '', description: '', priority: 'medium', assigned_to: '', assigned_role: undefined });
    setShowTaskModal(true);
  };

  const handleTaskSubmit = async () => {
    setSaving(true);
    try {
      await create_task(taskForm);
      const tasksData = await list_tasks({ employee_id: id, page_size: 50 });
      setTasks(tasksData.items);
      setShowTaskModal(false);
      setToast('Task created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openDocModal = () => {
    setDocForm({ employee_id: id || '', document_type: 'i9_section1', file_name: '', file_url: '', notes: '' });
    setShowDocModal(true);
  };

  const handleDocSubmit = async () => {
    setSaving(true);
    try {
      await create_document(docForm);
      const docsData = await list_documents({ employee_id: id, page_size: 50 });
      setDocuments(docsData.items);
      setShowDocModal(false);
      setToast('Document created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!employee) return <div className="error">Employee not found</div>;

  const gates = [
    { num: 1, cleared: employee.gate1_cleared, clearedAt: employee.gate1_cleared_at },
    { num: 2, cleared: employee.gate2_cleared, clearedAt: employee.gate2_cleared_at },
    { num: 3, cleared: employee.gate3_cleared, clearedAt: employee.gate3_cleared_at },
    { num: 4, cleared: employee.gate4_cleared, clearedAt: employee.gate4_cleared_at }
  ];

  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Employees</button>
      <div className="page-header">
        <h1 className="page-title">{employee.first_name} {employee.last_name}</h1>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Employee</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Employee Number</div><div className="detail-value">{employee.employee_number}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{employee.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{employee.phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value"><span className={`pill pill-${employee.department}`}>{employee.department}</span></div></div>
          <div className="detail-item"><div className="detail-label">Job Title</div><div className="detail-value">{employee.job_title}</div></div>
          <div className="detail-item"><div className="detail-label">Job Level</div><div className="detail-value">{employee.job_level}</div></div>
          <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{employee.start_date}</div></div>
          <div className="detail-item"><div className="detail-label">Days Until Start</div><div className="detail-value">{employee.days_until_start}</div></div>
          <div className="detail-item"><div className="detail-label">Manager</div><div className="detail-value">{employee.manager_name}</div></div>
          <div className="detail-item"><div className="detail-label">Work Location</div><div className="detail-value">{employee.work_location}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${employee.onboarding_status}`}>{employee.onboarding_status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Completion</div><div className="detail-value"><div className="progress-bar"><div className="progress-fill" style={{ width: `${employee.completion_percentage}%` }}></div></div><div className="progress-text">{employee.completion_percentage}%</div></div></div>
        </div>
      </div>
      <div className="section">
        <h2 className="section-title">Gate Checkpoints</h2>
        <div className="gates-grid">
          {gates.map(gate => (
            <div key={gate.num} className={`gate-card ${gate.cleared ? 'cleared' : ''}`}>
              <div className="gate-number">Gate {gate.num}</div>
              <div className="gate-status">{gate.cleared ? '✅' : '⭕'}</div>
              {gate.clearedAt && <div className="gate-date">{new Date(gate.clearedAt).toLocaleDateString()}</div>}
              {!gate.cleared && (
                <button className="btn btn-success btn-sm" style={{ marginTop: '0.5rem' }} onClick={() => handleApproveGate(gate.num)} disabled={approvingGate === gate.num}>
                  {approvingGate === gate.num ? 'Approving...' : 'Approve'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Tasks ({tasks.length})</h2>
          <button className="btn btn-primary btn-sm" onClick={openTaskModal}>+ Add Task</button>
        </div>
        <div className="card">
          {tasks.length === 0 ? <div className="empty-state">No tasks yet.</div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Task</th><th>Category</th><th>Priority</th><th>Status</th><th>Due Date</th></tr></thead>
                <tbody>
                  {tasks.map(t => (
                    <tr key={t.id} className="clickable-row" onClick={() => navigate(`/tasks/${t.id}`)}>
                      <td>{t.title}</td>
                      <td><span className="pill">{t.category}</span></td>
                      <td><span className={`pill pill-${t.priority}`}>{t.priority}</span></td>
                      <td><span className={`pill pill-${t.status}`}>{t.status.replace('_', ' ')}</span></td>
                      <td>{t.due_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Documents ({documents.length})</h2>
          <button className="btn btn-primary btn-sm" onClick={openDocModal}>+ Add Document</button>
        </div>
        <div className="card">
          {documents.length === 0 ? <div className="empty-state">No documents yet.</div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Type</th><th>File Name</th><th>Status</th><th>Created</th></tr></thead>
                <tbody>
                  {documents.map(d => (
                    <tr key={d.id} className="clickable-row" onClick={() => navigate(`/documents/${d.id}`)}>
                      <td>{d.document_type.replace(/_/g, ' ')}</td>
                      <td>{d.file_name}</td>
                      <td><span className={`pill pill-${d.status}`}>{d.status}</span></td>
                      <td>{new Date(d.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Employee</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input type="text" className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input type="text" className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Phone</label><input type="text" className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Department</label><select className="form-select" value={editForm.department || ''} onChange={(e) => setEditForm(f => ({ ...f, department: e.target.value as Department }))}>{DEPARTMENT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Job Level</label><select className="form-select" value={editForm.job_level || ''} onChange={(e) => setEditForm(f => ({ ...f, job_level: e.target.value as typeof JOB_LEVEL_OPTIONS[number] }))}>{JOB_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Job Title</label><input type="text" className="form-input" value={editForm.job_title || ''} onChange={(e) => setEditForm(f => ({ ...f, job_title: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-input" value={editForm.start_date || ''} onChange={(e) => setEditForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Work Location</label><select className="form-select" value={editForm.work_location || ''} onChange={(e) => setEditForm(f => ({ ...f, work_location: e.target.value as typeof WORK_LOCATION_OPTIONS[number] }))}>{WORK_LOCATION_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Manager Name</label><input type="text" className="form-input" value={editForm.manager_name || ''} onChange={(e) => setEditForm(f => ({ ...f, manager_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Manager Email</label><input type="email" className="form-input" value={editForm.manager_email || ''} onChange={(e) => setEditForm(f => ({ ...f, manager_email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Onboarding Status</label><select className="form-select" value={editForm.onboarding_status || ''} onChange={(e) => setEditForm(f => ({ ...f, onboarding_status: e.target.value as OnboardingStatus }))}>{ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Task</h3><button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input type="text" className="form-input" value={taskForm.title} onChange={(e) => setTaskForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={(e) => setTaskForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Category <span className="required">*</span></label><select className="form-select" value={taskForm.category} onChange={(e) => setTaskForm(f => ({ ...f, category: e.target.value as TaskCategory }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={taskForm.priority || 'medium'} onChange={(e) => setTaskForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Due Date <span className="required">*</span></label><input type="date" className="form-input" value={taskForm.due_date} onChange={(e) => setTaskForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Assigned To</label><input type="text" className="form-input" value={taskForm.assigned_to || ''} onChange={(e) => setTaskForm(f => ({ ...f, assigned_to: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Assigned Role</label><select className="form-select" value={taskForm.assigned_role || ''} onChange={(e) => setTaskForm(f => ({ ...f, assigned_role: e.target.value as AssignedRole || undefined }))}><option value="">Select Role</option>{ASSIGNED_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleTaskSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Document</h3><button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Document Type <span className="required">*</span></label><select className="form-select" value={docForm.document_type} onChange={(e) => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>{DOCUMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">File Name <span className="required">*</span></label><input type="text" className="form-input" value={docForm.file_name} onChange={(e) => setDocForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File URL</label><input type="text" className="form-input" value={docForm.file_url || ''} onChange={(e) => setDocForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={docForm.notes || ''} onChange={(e) => setDocForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleDocSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}