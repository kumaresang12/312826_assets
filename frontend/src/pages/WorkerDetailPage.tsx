import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { get_worker, get_worker_progress, update_worker, list_documents, list_equipment_requests, list_orientation_tasks, create_document, create_equipment_request, create_orientation_task, update_document, delete_document, update_equipment_request, update_orientation_task } from '../api-client';
import type { Worker, WorkerProgress, WorkerUpdate, Document, DocumentCreate, EquipmentRequest, EquipmentRequestCreate, OrientationTask, OrientationTaskCreate } from '../types';
import { WORKER_TYPE_OPTIONS, WORKER_STATUS_OPTIONS, DOCUMENT_STATUS_OPTIONS, EQUIPMENT_STATUS_OPTIONS, ORIENTATION_STATUS_OPTIONS } from '../types';
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'Not Started': case 'Pending': case 'Scheduled': return 'pill-gray';
    case 'In Progress': case 'Uploaded': case 'Ordered': return 'pill-blue';
    case 'At Risk': case 'Missed': return 'pill-orange';
    case 'Blocked': case 'Rejected': case 'Cancelled': return 'pill-red';
    case 'Complete': case 'Verified': case 'Delivered': case 'Completed': return 'pill-green';
    case 'Expired': return 'pill-dark-red';
    case 'Shipped': return 'pill-purple';
    default: return 'pill-gray';
  }
}
export default function WorkerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [progress, setProgress] = useState<WorkerProgress | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [equipment, setEquipment] = useState<EquipmentRequest[]>([]);
  const [tasks, setTasks] = useState<OrientationTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [workerForm, setWorkerForm] = useState<WorkerUpdate>({});
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState<DocumentCreate>({ worker_id: '', document_name: '', due_date: '' });
  const [equipModalOpen, setEquipModalOpen] = useState(false);
  const [equipForm, setEquipForm] = useState<EquipmentRequestCreate>({ worker_id: '', item_name: '', requested_date: '' });
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState<OrientationTaskCreate>({ worker_id: '', task_name: '', scheduled_date: '', scheduled_time: '' });
  const [editDocModalOpen, setEditDocModalOpen] = useState(false);
  const [editDoc, setEditDoc] = useState<Document | null>(null);
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [w, p, d, e, t] = await Promise.all([
        get_worker(id),
        get_worker_progress(id),
        list_documents({ worker_id: id, page_size: 100 }),
        list_equipment_requests({ worker_id: id, page_size: 100 }),
        list_orientation_tasks({ worker_id: id, page_size: 100 })
      ]);
      setWorker(w);
      setProgress(p);
      setDocuments(d.items);
      setEquipment(e.items);
      setTasks(t.items);
    } catch (e) {
      setToast((e as Error).message);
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
  const openEditWorkerModal = () => {
    if (!worker) return;
    setWorkerForm({
      name: worker.name,
      email: worker.email,
      worker_type: worker.worker_type,
      start_date: worker.start_date,
      manager_name: worker.manager_name,
      manager_email: worker.manager_email,
      department: worker.department,
      status: worker.status
    });
    setEditModalOpen(true);
  };
  const handleSaveWorker = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_worker(id, workerForm);
      setToast('Worker updated');
      setEditModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openDocModal = () => {
    setDocForm({ worker_id: id!, document_name: '', due_date: '', description: '', expiry_date: undefined, notes: '' });
    setDocModalOpen(true);
  };
  const handleCreateDoc = async () => {
    setSaving(true);
    try {
      await create_document(docForm);
      setToast('Document added');
      setDocModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openEditDocModal = (doc: Document) => {
    setEditDoc(doc);
    setEditDocModalOpen(true);
  };
  const handleUpdateDoc = async (status: string) => {
    if (!editDoc) return;
    setSaving(true);
    try {
      await update_document(editDoc.id, { status: status as Document['status'] });
      setToast('Document updated');
      setEditDocModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteDoc = async (doc: Document) => {
    if (!window.confirm(`Delete ${doc.document_name}?`)) return;
    try {
      await delete_document(doc.id);
      setToast('Document deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEquipModal = () => {
    setEquipForm({ worker_id: id!, item_name: '', requested_date: '', item_description: '', notes: '' });
    setEquipModalOpen(true);
  };
  const handleCreateEquip = async () => {
    setSaving(true);
    try {
      await create_equipment_request(equipForm);
      setToast('Equipment request added');
      setEquipModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEquipStatusChange = async (eq: EquipmentRequest, status: string) => {
    try {
      await update_equipment_request(eq.id, { status: status as EquipmentRequest['status'] });
      setToast('Status updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openTaskModal = () => {
    setTaskForm({ worker_id: id!, task_name: '', scheduled_date: '', scheduled_time: '', description: '', location: '', notes: '' });
    setTaskModalOpen(true);
  };
  const handleCreateTask = async () => {
    setSaving(true);
    try {
      await create_orientation_task(taskForm);
      setToast('Task added');
      setTaskModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleTaskStatusChange = async (task: OrientationTask, status: string) => {
    try {
      await update_orientation_task(task.id, { status: status as OrientationTask['status'] });
      setToast('Status updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading worker details...</div>;
  if (!worker || !progress) return <div className="card">Worker not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/workers')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="page-title">{worker.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEditWorkerModal}>Edit Worker</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-info">
          <div className="detail-field"><div className="detail-label">Email</div><div className="detail-value">{worker.email}</div></div>
          <div className="detail-field"><div className="detail-label">Type</div><div className="detail-value">{worker.worker_type}</div></div>
          <div className="detail-field"><div className="detail-label">Department</div><div className="detail-value">{worker.department || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Start Date</div><div className="detail-value">{worker.start_date}</div></div>
          <div className="detail-field"><div className="detail-label">Manager</div><div className="detail-value">{worker.manager_name}</div></div>
          <div className="detail-field"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPillClass(worker.status)}`}>{worker.status}</span></div></div>
        </div>
        <div style={{ marginTop: '1rem' }}>
          <div className="detail-label">Overall Progress</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
            <div className="progress-bar" style={{ flex: 1 }}><div className="progress-fill" style={{ width: `${progress.overall_progress_percent}%` }} /></div>
            <span style={{ fontWeight: 600 }}>{progress.overall_progress_percent}%</span>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="section-header">
          <h2 className="section-title">Documents ({progress.documents_completed}/{progress.documents_total})</h2>
          <button className="btn btn-primary btn-sm" onClick={openDocModal}>+ Add Document</button>
        </div>
        {documents.length === 0 ? <div className="empty-state">No documents</div> : (
          <table className="data-table">
            <thead><tr><th>Name</th><th>Due Date</th><th>Expiry</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc.id}>
                  <td>
                    {doc.document_name}
                    {doc.is_overdue && <span className="badge badge-overdue">⚠ Overdue</span>}
                    {doc.is_expiring_soon && <span className="badge badge-expiring">⏰ Expiring</span>}
                  </td>
                  <td>{doc.due_date}</td>
                  <td>{doc.expiry_date || '-'}</td>
                  <td><span className={`pill ${getStatusPillClass(doc.status)}`}>{doc.status}</span></td>
                  <td className="actions-cell">
                    <button className="btn btn-icon btn-sm" onClick={() => openEditDocModal(doc)}>✏️</button>
                    <button className="btn btn-icon btn-sm" onClick={() => handleDeleteDoc(doc)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="section-header">
          <h2 className="section-title">Equipment ({progress.equipment_delivered}/{progress.equipment_total})</h2>
          <button className="btn btn-primary btn-sm" onClick={openEquipModal}>+ Add Equipment</button>
        </div>
        {equipment.length === 0 ? <div className="empty-state">No equipment requests</div> : (
          <table className="data-table">
            <thead><tr><th>Item</th><th>Requested</th><th>Ordered</th><th>Delivered</th><th>Status</th></tr></thead>
            <tbody>
              {equipment.map(eq => (
                <tr key={eq.id}>
                  <td>{eq.item_name}</td>
                  <td>{eq.requested_date}</td>
                  <td>{eq.ordered_date || '-'}</td>
                  <td>{eq.delivered_date || '-'}</td>
                  <td>
                    <select className="inline-select" value={eq.status} onChange={e => handleEquipStatusChange(eq, e.target.value)}>
                      {EQUIPMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Orientation Tasks ({progress.orientation_completed}/{progress.orientation_total})</h2>
          <button className="btn btn-primary btn-sm" onClick={openTaskModal}>+ Add Task</button>
        </div>
        {tasks.length === 0 ? <div className="empty-state">No orientation tasks</div> : (
          <table className="data-table">
            <thead><tr><th>Task</th><th>Date</th><th>Time</th><th>Location</th><th>Status</th></tr></thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id}>
                  <td>{task.task_name}</td>
                  <td>{task.scheduled_date}</td>
                  <td>{task.scheduled_time}</td>
                  <td>{task.location || '-'}</td>
                  <td>
                    <select className="inline-select" value={task.status} onChange={e => handleTaskStatusChange(task, e.target.value)}>
                      {ORIENTATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Worker</h2><button className="btn btn-icon" onClick={() => setEditModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input-full" value={workerForm.name || ''} onChange={e => setWorkerForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input-full" value={workerForm.email || ''} onChange={e => setWorkerForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Type</label><select className="form-select-full" value={workerForm.worker_type || ''} onChange={e => setWorkerForm(f => ({ ...f, worker_type: e.target.value as WorkerUpdate['worker_type'] }))}>{WORKER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-input-full" value={workerForm.start_date || ''} onChange={e => setWorkerForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Manager Name</label><input className="form-input-full" value={workerForm.manager_name || ''} onChange={e => setWorkerForm(f => ({ ...f, manager_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Manager Email</label><input type="email" className="form-input-full" value={workerForm.manager_email || ''} onChange={e => setWorkerForm(f => ({ ...f, manager_email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Department</label><input className="form-input-full" value={workerForm.department || ''} onChange={e => setWorkerForm(f => ({ ...f, department: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select-full" value={workerForm.status || ''} onChange={e => setWorkerForm(f => ({ ...f, status: e.target.value as WorkerUpdate['status'] }))}>{WORKER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveWorker} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {docModalOpen && (
        <div className="modal-overlay" onClick={() => setDocModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Document</h2><button className="btn btn-icon" onClick={() => setDocModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Document Name</label><input className="form-input-full" value={docForm.document_name} onChange={e => setDocForm(f => ({ ...f, document_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={docForm.description || ''} onChange={e => setDocForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Due Date</label><input type="date" className="form-input-full" value={docForm.due_date} onChange={e => setDocForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Expiry Date</label><input type="date" className="form-input-full" value={docForm.expiry_date || ''} onChange={e => setDocForm(f => ({ ...f, expiry_date: e.target.value || undefined }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={docForm.notes || ''} onChange={e => setDocForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setDocModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDoc} disabled={saving}>{saving ? 'Adding...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {editDocModalOpen && editDoc && (
        <div className="modal-overlay" onClick={() => setEditDocModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Update Document Status</h2><button className="btn btn-icon" onClick={() => setEditDocModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}><strong>{editDoc.document_name}</strong></p>
              <div className="form-group"><label className="form-label">Status</label>
                <select className="form-select-full" value={editDoc.status} onChange={e => handleUpdateDoc(e.target.value)}>
                  {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditDocModalOpen(false)}>Close</button></div>
          </div>
        </div>
      )}
      {equipModalOpen && (
        <div className="modal-overlay" onClick={() => setEquipModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Equipment Request</h2><button className="btn btn-icon" onClick={() => setEquipModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Item Name</label><input className="form-input-full" value={equipForm.item_name} onChange={e => setEquipForm(f => ({ ...f, item_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={equipForm.item_description || ''} onChange={e => setEquipForm(f => ({ ...f, item_description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Requested Date</label><input type="date" className="form-input-full" value={equipForm.requested_date} onChange={e => setEquipForm(f => ({ ...f, requested_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={equipForm.notes || ''} onChange={e => setEquipForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEquipModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateEquip} disabled={saving}>{saving ? 'Adding...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {taskModalOpen && (
        <div className="modal-overlay" onClick={() => setTaskModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Orientation Task</h2><button className="btn btn-icon" onClick={() => setTaskModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Task Name</label><input className="form-input-full" value={taskForm.task_name} onChange={e => setTaskForm(f => ({ ...f, task_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Scheduled Date</label><input type="date" className="form-input-full" value={taskForm.scheduled_date} onChange={e => setTaskForm(f => ({ ...f, scheduled_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Scheduled Time</label><input type="time" className="form-input-full" value={taskForm.scheduled_time} onChange={e => setTaskForm(f => ({ ...f, scheduled_time: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Location</label><input className="form-input-full" value={taskForm.location || ''} onChange={e => setTaskForm(f => ({ ...f, location: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={taskForm.notes || ''} onChange={e => setTaskForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setTaskModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateTask} disabled={saving}>{saving ? 'Adding...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}