import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_tasks, create_task, update_task, delete_task, list_audits, create_audit, update_audit, delete_audit } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ModuleResponse, ModuleUpdate, TaskResponse, TaskCreate, TaskUpdate, AuditResponse, AuditCreate, AuditUpdate, ModuleStatus, TaskPriority, TaskStatus, AuditType, AuditResult } from '../types';
import { MODULE_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, TASK_STATUS_OPTIONS, AUDIT_TYPE_OPTIONS, AUDIT_RESULT_OPTIONS } from '../types';
const statusPillClass = (s: ModuleStatus) => {
  const map: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-green', deprecated: 'pill-red' };
  return map[s] || 'pill-gray';
};
const priorityPillClass = (p: TaskPriority) => {
  const map: Record<TaskPriority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p] || 'pill-gray';
};
const taskStatusPillClass = (s: TaskStatus) => {
  const map: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', blocked: 'pill-red', done: 'pill-green' };
  return map[s] || 'pill-gray';
};
const resultPillClass = (r: AuditResult) => {
  const map: Record<AuditResult, string> = { pending: 'pill-yellow', passed: 'pill-green', failed: 'pill-red' };
  return map[r] || 'pill-gray';
};
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [audits, setAudits] = useState<AuditResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModule, setShowEditModule] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [taskForm, setTaskForm] = useState<TaskCreate>({ module_id: id || '', title: '', priority: 'medium' });
  const [taskEditForm, setTaskEditForm] = useState<TaskUpdate>({});
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [editingAudit, setEditingAudit] = useState<AuditResponse | null>(null);
  const [auditForm, setAuditForm] = useState<AuditCreate>({ module_id: id || '', audit_type: 'security_scan', audit_date: '' });
  const [auditEditForm, setAuditEditForm] = useState<AuditUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [mod, tasksRes, auditsRes] = await Promise.all([
        get_module(id),
        list_tasks({ module_id: id }),
        list_audits({ module_id: id }),
      ]);
      setModule(mod);
      setTasks(tasksRes.items);
      setAudits(auditsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleUpdateModule = async () => {
    if (!id) return;
    try {
      const updated = await update_module(id, editForm);
      setModule(updated);
      setShowEditModule(false);
      setToast('Module updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateTask = async () => {
    try {
      await create_task({ ...taskForm, module_id: id || '' });
      setShowTaskModal(false);
      setTaskForm({ module_id: id || '', title: '', priority: 'medium' });
      setToast('Task created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdateTask = async () => {
    if (!editingTask) return;
    try {
      await update_task(editingTask.id, taskEditForm);
      setEditingTask(null);
      setToast('Task updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure?')) return;
    try { await delete_task(taskId); setToast('Task deleted'); loadData(); } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateAudit = async () => {
    try {
      await create_audit({ ...auditForm, module_id: id || '' });
      setShowAuditModal(false);
      setAuditForm({ module_id: id || '', audit_type: 'security_scan', audit_date: '' });
      setToast('Audit created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdateAudit = async () => {
    if (!editingAudit) return;
    try {
      await update_audit(editingAudit.id, auditEditForm);
      setEditingAudit(null);
      setToast('Audit updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDeleteAudit = async (auditId: string) => {
    if (!window.confirm('Are you sure?')) return;
    try { await delete_audit(auditId); setToast('Audit deleted'); loadData(); } catch (e) { setToast((e as Error).message); }
  };
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass(v as TaskPriority)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${taskStatusPillClass(v as TaskStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => { setEditingTask(row); setTaskEditForm({ title: row.title, description: row.description, priority: row.priority, status: row.status, due_date: row.due_date, assignee: row.assignee }); }}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDeleteTask(row.id)}>🗑️</button>
      </div>
    )},
  ];
  const auditColumns: Column<AuditResponse>[] = [
    { key: 'audit_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'audit_date', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill ${resultPillClass(v as AuditResult)}`}>{String(v)}</span> },
    { key: 'auditor_name', header: 'Auditor', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => { setEditingAudit(row); setAuditEditForm({ audit_type: row.audit_type, audit_date: row.audit_date, result: row.result, findings: row.findings, auditor_name: row.auditor_name }); }}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDeleteAudit(row.id)}>🗑️</button>
      </div>
    )},
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!module) return <div className="error">Module not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{module.name}</h1>
          <span className={`pill ${statusPillClass(module.status)}`}>{module.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowEditModule(true); setEditForm({ name: module.name, wave: module.wave, description: module.description, status: module.status, progress_percent: module.progress_percent, traffic_percent: module.traffic_percent, target_load_time_ms: module.target_load_time_ms }); }}>Edit Module</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">Wave {module.wave}</div></div>
            <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{module.progress_percent}%</div></div>
            <div className="detail-item"><div className="detail-label">Traffic</div><div className="detail-value">{module.traffic_percent}%</div></div>
            <div className="detail-item"><div className="detail-label">Target Load</div><div className="detail-value">{module.target_load_time_ms}ms</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(module.created_at).toLocaleDateString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(module.updated_at).toLocaleDateString()}</div></div>
          </div>
          <div><strong>Description:</strong> {module.description}</div>
        </div>
      </div>
      <div className="section-title">
        <span>Tasks ({tasks.length})</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <DataTable data={tasks} columns={taskColumns} rowClassName={(row) => row.is_overdue ? 'row-overdue' : ''} />
      </div>
      <div className="section-title">
        <span>Audits ({audits.length})</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAuditModal(true)}>+ Add Audit</button>
      </div>
      <div className="card">
        <DataTable data={audits} columns={auditColumns} />
      </div>
      {showEditModule && (
        <div className="modal-overlay" onClick={() => setShowEditModule(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Module</h2><button className="modal-close" onClick={() => setShowEditModule(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name ?? ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Wave</label><select className="form-select" value={editForm.wave ?? 0} onChange={(e) => setEditForm({ ...editForm, wave: Number(e.target.value) })}>{[0,1,2,3,4].map(w => <option key={w} value={w}>Wave {w}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Description</label><textarea className="textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status ?? 'not_started'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Progress %</label><input className="form-input" type="number" min="0" max="100" value={editForm.progress_percent ?? 0} onChange={(e) => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Traffic %</label><input className="form-input" type="number" min="0" max="100" value={editForm.traffic_percent ?? ''} onChange={(e) => setEditForm({ ...editForm, traffic_percent: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Target Load Time (ms)</label><input className="form-input" type="number" min="0" value={editForm.target_load_time_ms ?? ''} onChange={(e) => setEditForm({ ...editForm, target_load_time_ms: e.target.value ? Number(e.target.value) : undefined })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModule(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateModule}>Save</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Task</h2><button className="modal-close" onClick={() => setShowTaskModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={taskForm.description ?? ''} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={taskForm.due_date ?? ''} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assignee</label><input className="form-input" value={taskForm.assignee ?? ''} onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateTask} disabled={!taskForm.title}>Create</button></div>
          </div>
        </div>
      )}
      {editingTask && (
        <div className="modal-overlay" onClick={() => setEditingTask(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Task</h2><button className="modal-close" onClick={() => setEditingTask(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={taskEditForm.title ?? ''} onChange={(e) => setTaskEditForm({ ...taskEditForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={taskEditForm.description ?? ''} onChange={(e) => setTaskEditForm({ ...taskEditForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={taskEditForm.priority ?? 'medium'} onChange={(e) => setTaskEditForm({ ...taskEditForm, priority: e.target.value as TaskPriority })}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={taskEditForm.status ?? 'todo'} onChange={(e) => setTaskEditForm({ ...taskEditForm, status: e.target.value as TaskStatus })}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={taskEditForm.due_date ?? ''} onChange={(e) => setTaskEditForm({ ...taskEditForm, due_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assignee</label><input className="form-input" value={taskEditForm.assignee ?? ''} onChange={(e) => setTaskEditForm({ ...taskEditForm, assignee: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingTask(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateTask}>Save</button></div>
          </div>
        </div>
      )}
      {showAuditModal && (
        <div className="modal-overlay" onClick={() => setShowAuditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Audit</h2><button className="modal-close" onClick={() => setShowAuditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={auditForm.audit_type} onChange={(e) => setAuditForm({ ...auditForm, audit_type: e.target.value as AuditType })}>{AUDIT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_',' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Date</label><input className="form-input" type="date" value={auditForm.audit_date} onChange={(e) => setAuditForm({ ...auditForm, audit_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Result</label><select className="form-select" value={auditForm.result ?? ''} onChange={(e) => setAuditForm({ ...auditForm, result: (e.target.value as AuditResult) || undefined })}><option value="">Select...</option>{AUDIT_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Findings</label><textarea className="textarea" value={auditForm.findings ?? ''} onChange={(e) => setAuditForm({ ...auditForm, findings: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Auditor Name</label><input className="form-input" value={auditForm.auditor_name ?? ''} onChange={(e) => setAuditForm({ ...auditForm, auditor_name: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAuditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateAudit} disabled={!auditForm.audit_date}>Create</button></div>
          </div>
        </div>
      )}
      {editingAudit && (
        <div className="modal-overlay" onClick={() => setEditingAudit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Audit</h2><button className="modal-close" onClick={() => setEditingAudit(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={auditEditForm.audit_type ?? 'security_scan'} onChange={(e) => setAuditEditForm({ ...auditEditForm, audit_type: e.target.value as AuditType })}>{AUDIT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_',' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Date</label><input className="form-input" type="date" value={auditEditForm.audit_date ?? ''} onChange={(e) => setAuditEditForm({ ...auditEditForm, audit_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Result</label><select className="form-select" value={auditEditForm.result ?? 'pending'} onChange={(e) => setAuditEditForm({ ...auditEditForm, result: e.target.value as AuditResult })}>{AUDIT_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Findings</label><textarea className="textarea" value={auditEditForm.findings ?? ''} onChange={(e) => setAuditEditForm({ ...auditEditForm, findings: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Auditor Name</label><input className="form-input" value={auditEditForm.auditor_name ?? ''} onChange={(e) => setAuditEditForm({ ...auditEditForm, auditor_name: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingAudit(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateAudit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}