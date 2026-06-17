import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, update_task_status, assign_task, get_patient, list_patient_medications, list_users, submit_medication_review } from '../api-client';
import type { TaskResponse, TaskUpdateRequest, TaskStatusUpdate, PatientResponse, MedicationResponse, UserResponse, MedicationReviewRequest } from '../types';
import { TASK_STATUS_UPDATE_OPTIONS, PRIORITY_OPTIONS, REVIEW_ACTION_OPTIONS } from '../types';

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedMed, setSelectedMed] = useState<MedicationResponse | null>(null);
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [assignForm, setAssignForm] = useState({ assigned_user_id: '', reason: '' });
  const [reviewForm, setReviewForm] = useState<MedicationReviewRequest>({ action: 'APPROVE', justification: '' });
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [taskData, usersData] = await Promise.all([get_task(id), list_users({ page_size: 100 })]);
        setTask(taskData);
        setUsers(usersData.items);
        setEditForm({ title: taskData.title, description: taskData.description || undefined, priority: taskData.priority, due_date: taskData.due_date, notes: taskData.notes || undefined });
        if (taskData.patient_id) {
          const [patientData, medsData] = await Promise.all([get_patient(taskData.patient_id), list_patient_medications(taskData.patient_id, false)]);
          setPatient(patientData);
          setMedications(medsData.items);
        }
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleStatusChange = async (newStatus: TaskStatusUpdate) => {
    if (!task) return;
    setUpdating(true);
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      setTask(updated);
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleEdit = async () => {
    if (!task) return;
    setUpdating(true);
    try {
      const updated = await update_task(task.id, editForm);
      setTask(updated);
      setShowEditModal(false);
      showToast('Task updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleAssign = async () => {
    if (!task || !assignForm.assigned_user_id) return;
    setUpdating(true);
    try {
      const updated = await assign_task(task.id, { assigned_user_id: assignForm.assigned_user_id, reason: assignForm.reason || undefined });
      setTask(updated);
      setShowAssignModal(false);
      setAssignForm({ assigned_user_id: '', reason: '' });
      showToast('Task assigned', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleReview = async () => {
    if (!selectedMed || !reviewForm.justification) return;
    setUpdating(true);
    try {
      const updated = await submit_medication_review(selectedMed.id, reviewForm);
      setMedications(ms => ms.map(m => m.id === selectedMed.id ? updated : m));
      setShowReviewModal(false);
      setReviewForm({ action: 'APPROVE', justification: '' });
      showToast('Review submitted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      'NEW': 'pill-new', 'IN_PROGRESS': 'pill-in-progress', 'PENDING_REVIEW': 'pill-pending-review',
      'COMPLETED': 'pill-completed', 'ON_HOLD': 'pill-on-hold', 'OVERDUE': 'pill-overdue', 'CANCELLED': 'pill-cancelled'
    };
    return map[status] || '';
  };

  const getPriorityPillClass = (priority: string) => {
    const map: Record<string, string> = { 'CRITICAL': 'pill-critical', 'HIGH': 'pill-high', 'MEDIUM': 'pill-medium', 'LOW': 'pill-low' };
    return map[priority] || '';
  };

  const getReviewPillClass = (status: string) => {
    const map: Record<string, string> = { 'PENDING': 'pill-pending', 'APPROVED': 'pill-approved', 'FLAGGED': 'pill-flagged', 'ADJUSTED': 'pill-adjusted' };
    return map[status] || '';
  };

  if (loading) {
    return (
      <div>
        <a className="back-link" onClick={() => navigate('/worklist')}>← Back to Worklist</a>
        <div className="skeleton" style={{ height: '200px', marginBottom: '1rem' }} />
        <div className="skeleton" style={{ height: '150px' }} />
      </div>
    );
  }

  if (!task) {
    return (
      <div>
        <a className="back-link" onClick={() => navigate('/worklist')}>← Back to Worklist</a>
        <div className="card"><div className="card-body">Task not found</div></div>
      </div>
    );
  }

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/worklist')}>← Back to Worklist</a>
      <div className="page-header">
        <h1 className="page-title">{task.task_number}: {task.title}</h1>
        <div className="actions-row">
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
          <button className="btn btn-secondary" onClick={() => setShowAssignModal(true)}>Assign</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Status</span>
              <select className="inline-select" value={task.status} onChange={(e) => handleStatusChange(e.target.value as TaskStatusUpdate)} disabled={updating}>
                {TASK_STATUS_UPDATE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="detail-item">
              <span className="detail-label">Priority</span>
              <span className={`pill ${getPriorityPillClass(task.priority)}`}>{task.priority}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Type</span>
              <span className="detail-value">{task.task_type.replace(/_/g, ' ')}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Assigned To</span>
              <span className="detail-value">{task.assigned_user_name || 'Unassigned'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Due Date</span>
              <span className={`detail-value ${task.is_overdue ? 'overdue-text' : ''}`}>
                {new Date(task.due_date).toLocaleString()}
                {task.is_overdue && ' ⚠️ OVERDUE'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Created</span>
              <span className="detail-value">{new Date(task.created_at).toLocaleString()}</span>
            </div>
          </div>
          {task.description && (
            <>
              <h3 className="section-title">Description</h3>
              <p>{task.description}</p>
            </>
          )}
          {task.notes && (
            <>
              <h3 className="section-title">Notes</h3>
              <p>{task.notes}</p>
            </>
          )}
        </div>
      </div>
      {patient && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="card-header">Patient Information</div>
          <div className="card-body">
            <div className="info-card" onClick={() => navigate(`/patients/${patient.id}`)}>
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Name</span>
                  <span className="detail-value">{patient.full_name}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">MRN</span>
                  <span className="detail-value">{patient.mrn}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">DOB</span>
                  <span className="detail-value">{new Date(patient.date_of_birth).toLocaleDateString()}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Phone</span>
                  <span className="detail-value">{patient.phone || '-'}</span>
                </div>
              </div>
              {patient.allergies && <p style={{ marginTop: '0.5rem', color: 'var(--danger)' }}>⚠️ Allergies: {patient.allergies}</p>}
            </div>
          </div>
        </div>
      )}
      {medications.length > 0 && (
        <div className="card">
          <div className="card-header">Patient Medications</div>
          <div className="card-body">
            <div className="med-list">
              {medications.map(med => (
                <div key={med.id} className="med-item">
                  <div className="med-info">
                    <span className="med-name">
                      {med.drug_name}
                      {med.has_interaction_alert && <span className="alert-icon"> ⚠️</span>}
                    </span>
                    <span className="med-details">{med.dosage} • {med.frequency} • {med.route}</span>
                  </div>
                  <div className="med-actions">
                    <span className={`pill ${getReviewPillClass(med.review_status)}`}>{med.review_status}</span>
                    <button className="btn btn-sm btn-secondary" onClick={() => { setSelectedMed(med); setShowReviewModal(true); }}>Review</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Task</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-input" value={editForm.priority || ''} onChange={(e) => setEditForm(f => ({ ...f, priority: e.target.value as TaskUpdateRequest['priority'] }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="datetime-local" className="form-input" value={editForm.due_date ? editForm.due_date.slice(0, 16) : ''} onChange={(e) => setEditForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={editForm.notes || ''} onChange={(e) => setEditForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={updating}>{updating ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Assign Task</span>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Assign To</label>
                <select className="form-input" value={assignForm.assigned_user_id} onChange={(e) => setAssignForm(f => ({ ...f, assigned_user_id: e.target.value }))}>
                  <option value="">Select user...</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <textarea className="form-input" value={assignForm.reason} onChange={(e) => setAssignForm(f => ({ ...f, reason: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={!assignForm.assigned_user_id || updating}>{updating ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {showReviewModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Review: {selectedMed.drug_name}</span>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Action</label>
                <select className="form-input" value={reviewForm.action} onChange={(e) => setReviewForm(f => ({ ...f, action: e.target.value as MedicationReviewRequest['action'] }))}>
                  {REVIEW_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Justification</label>
                <textarea className="form-input" value={reviewForm.justification} onChange={(e) => setReviewForm(f => ({ ...f, justification: e.target.value }))} />
              </div>
              {reviewForm.action === 'ADJUST_DOSE' && (
                <>
                  <div className="form-group">
                    <label className="form-label">New Dosage</label>
                    <input className="form-input" value={reviewForm.new_dosage || ''} onChange={(e) => setReviewForm(f => ({ ...f, new_dosage: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Frequency</label>
                    <input className="form-input" value={reviewForm.new_frequency || ''} onChange={(e) => setReviewForm(f => ({ ...f, new_frequency: e.target.value }))} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleReview} disabled={!reviewForm.justification || updating}>{updating ? 'Submitting...' : 'Submit Review'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}