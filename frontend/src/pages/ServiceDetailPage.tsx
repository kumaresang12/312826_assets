import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_service, update_service, delete_service, list_migration_tasks, list_api_contracts, create_migration_task, create_api_contract } from '../api-client';
import type { ServiceResponse, ServiceUpdate, MigrationTaskResponse, ApiContractResponse, MigrationTaskCreate, ApiContractCreate, TaskType, HttpMethod } from '../types';
import { SERVICE_STATUS_OPTIONS, TASK_TYPE_OPTIONS, HTTP_METHOD_OPTIONS } from '../types';
export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [service, setService] = useState<ServiceResponse | null>(null);
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [contracts, setContracts] = useState<ApiContractResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [editForm, setEditForm] = useState<ServiceUpdate>({});
  const [taskForm, setTaskForm] = useState<MigrationTaskCreate>({ service_id: '', name: '', task_type: 'api_migration' });
  const [contractForm, setContractForm] = useState<ApiContractCreate>({ service_id: '', endpoint_path: '', http_method: 'GET' });
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [s, t, c] = await Promise.all([
          get_service(id),
          list_migration_tasks({ service_id: id }),
          list_api_contracts({ service_id: id })
        ]);
        setService(s);
        setTasks(t.items);
        setContracts(c.items);
        setTaskForm(f => ({ ...f, service_id: id }));
        setContractForm(f => ({ ...f, service_id: id }));
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEditModal = () => {
    if (!service) return;
    setEditForm({ name: service.name, description: service.description, django_repository_url: service.django_repository_url, status: service.status, progress_percent: service.progress_percent, owner_team: service.owner_team });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!service) return;
    setSubmitting(true);
    try {
      const updated = await update_service(service.id, editForm);
      setService(updated);
      setShowEditModal(false);
      showToast('Service updated');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async () => {
    if (!service || !window.confirm(`Delete service "${service.name}"?`)) return;
    try {
      await delete_service(service.id);
      navigate('/services');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleAddTask = async () => {
    setSubmitting(true);
    try {
      const created = await create_migration_task(taskForm);
      setTasks(t => [...t, created]);
      setShowTaskModal(false);
      setTaskForm({ service_id: id!, name: '', task_type: 'api_migration' });
      showToast('Task created');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleAddContract = async () => {
    setSubmitting(true);
    try {
      const created = await create_api_contract(contractForm);
      setContracts(c => [...c, created]);
      setShowContractModal(false);
      setContractForm({ service_id: id!, endpoint_path: '', http_method: 'GET' });
      showToast('Contract created');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!service) return <div className="card"><p>Service not found</p></div>;
  return (
    <div>
      <span className="back-link" onClick={() => navigate('/services')}>← Back to Services</span>
      <div className="page-header">
        <h1 className="page-title">{service.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${service.status}`}>{service.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value"><div className="progress-bar" style={{ width: '150px' }}><div className="progress-fill" style={{ width: `${service.progress_percent}%` }}></div></div> {service.progress_percent}%</div></div>
          <div className="detail-item"><div className="detail-label">Framework</div><div className="detail-value">{service.source_framework.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Owner Team</div><div className="detail-value">{service.owner_team || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Source DB</div><div className="detail-value">{service.source_database || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Target DB</div><div className="detail-value">{service.target_database || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Java Repo</div><div className="detail-value"><a href={service.java_repository_url} target="_blank" rel="noreferrer">{service.java_repository_url}</a></div></div>
          <div className="detail-item"><div className="detail-label">Django Repo</div><div className="detail-value">{service.django_repository_url ? <a href={service.django_repository_url} target="_blank" rel="noreferrer">{service.django_repository_url}</a> : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(service.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(service.updated_at)}</div></div>
        </div>
        {service.description && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{service.description}</div></div>}
      </div>
      <div className="section">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>Migration Tasks</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
        </div>
        <div className="card">
          {tasks.length === 0 ? <div className="empty-state"><p>No tasks found</p></div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Task #</th><th>Name</th><th>Type</th><th>Status</th><th>Priority</th></tr></thead>
                <tbody>
                  {tasks.map(t => (
                    <tr key={t.id} className="clickable" onClick={() => navigate(`/tasks/${t.id}`)}>
                      <td>{t.task_number}</td>
                      <td>{t.name}</td>
                      <td><span className={`pill pill-${t.task_type}`}>{t.task_type.replace('_', ' ')}</span></td>
                      <td><span className={`pill pill-${t.status}`}>{t.status}</span></td>
                      <td><span className={`priority-badge priority-${t.priority}`}>{t.priority}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <div className="section">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>API Contracts</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowContractModal(true)}>+ Add Contract</button>
        </div>
        <div className="card">
          {contracts.length === 0 ? <div className="empty-state"><p>No contracts found</p></div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Endpoint</th><th>Method</th><th>Parity</th><th>Verified</th></tr></thead>
                <tbody>
                  {contracts.map(c => (
                    <tr key={c.id}>
                      <td><code>{c.endpoint_path}</code></td>
                      <td><span className={`method-badge method-${c.http_method}`}>{c.http_method}</span></td>
                      <td><span className={`pill pill-${c.parity_status}`}>{c.parity_status}</span></td>
                      <td>{formatDate(c.last_verified_at)}</td>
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
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Service</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as any }))}>{SERVICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Progress (%)</label><input className="form-input" type="number" min="0" max="100" value={editForm.progress_percent ?? ''} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Django Repo URL</label><input className="form-input" value={editForm.django_repository_url || ''} onChange={e => setEditForm(f => ({ ...f, django_repository_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Owner Team</label><input className="form-input" value={editForm.owner_team || ''} onChange={e => setEditForm(f => ({ ...f, owner_team: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Task</h3><button className="modal-close" onClick={() => setShowTaskModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={taskForm.name} onChange={e => setTaskForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" value={taskForm.task_type} onChange={e => setTaskForm(f => ({ ...f, task_type: e.target.value as TaskType }))}>{TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority (1-5)</label><select className="form-select" value={taskForm.priority ?? 3} onChange={e => setTaskForm(f => ({ ...f, priority: Number(e.target.value) }))}>{[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAddTask} disabled={submitting || !taskForm.name}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showContractModal && (
        <div className="modal-overlay" onClick={() => setShowContractModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Contract</h3><button className="modal-close" onClick={() => setShowContractModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Endpoint Path</label><input className="form-input" value={contractForm.endpoint_path} onChange={e => setContractForm(f => ({ ...f, endpoint_path: e.target.value }))} placeholder="/api/v1/example" /></div>
              <div className="form-group"><label className="form-label required">HTTP Method</label><select className="form-select" value={contractForm.http_method} onChange={e => setContractForm(f => ({ ...f, http_method: e.target.value as HttpMethod }))}>{HTTP_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowContractModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAddContract} disabled={submitting || !contractForm.endpoint_path}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}