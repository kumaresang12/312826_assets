import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, delete_student, list_guardians, create_guardian, update_guardian, delete_guardian, list_documents, create_document, delete_document, list_checklist_items, create_checklist_item, update_checklist_item, delete_checklist_item } from '../api-client';
import type { Student, StudentUpdate, Guardian, GuardianCreate, GuardianUpdate, Document, DocumentCreate, ChecklistItem, ChecklistItemCreate, ChecklistItemUpdate, ChecklistStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, GRADE_LEVEL_OPTIONS, RELATIONSHIP_OPTIONS, DOCUMENT_TYPE_OPTIONS, CHECKLIST_STATUS_OPTIONS } from '../types';

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [showGuardianModal, setShowGuardianModal] = useState(false);
  const [editingGuardian, setEditingGuardian] = useState<Guardian | null>(null);
  const [guardianForm, setGuardianForm] = useState<GuardianCreate>({ student_id: id!, first_name: '', last_name: '', relationship: 'guardian', email: '', phone_number: '', is_primary: false, is_emergency_contact: false });
  const [showDocModal, setShowDocModal] = useState(false);
  const [docForm, setDocForm] = useState<DocumentCreate>({ student_id: id!, document_type: 'birth_certificate', file_name: '', file_url: '', file_size_bytes: 0 });
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<ChecklistItem | null>(null);
  const [taskForm, setTaskForm] = useState<ChecklistItemCreate>({ student_id: id!, task_name: '', description: '', due_date: null, sort_order: 0 });
  const [saving, setSaving] = useState(false);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [s, g, d, c] = await Promise.all([
        get_student(id),
        list_guardians({ student_id: id, page_size: 100 }),
        list_documents({ student_id: id, page_size: 100 }),
        list_checklist_items({ student_id: id, page_size: 100 })
      ]);
      setStudent(s);
      setGuardians(g.items);
      setDocuments(d.items);
      setChecklist(c.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleUpdateStudent = async () => {
    if (!student) return;
    setSaving(true);
    try {
      await update_student(student.id, editForm);
      showToast('Student updated', 'success');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!student || !window.confirm('Delete this student and all related data?')) return;
    try {
      await delete_student(student.id);
      showToast('Student deleted', 'success');
      navigate('/students');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEditStudent = () => {
    if (!student) return;
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      phone_number: student.phone_number,
      address: student.address,
      status: student.status,
      notes: student.notes
    });
    setShowEditModal(true);
  };

  const handleCreateGuardian = async () => {
    setSaving(true);
    try {
      await create_guardian(guardianForm);
      showToast('Guardian added', 'success');
      setShowGuardianModal(false);
      setGuardianForm({ student_id: id!, first_name: '', last_name: '', relationship: 'guardian', email: '', phone_number: '', is_primary: false, is_emergency_contact: false });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateGuardian = async () => {
    if (!editingGuardian) return;
    setSaving(true);
    try {
      const updateData: GuardianUpdate = {
        first_name: guardianForm.first_name,
        last_name: guardianForm.last_name,
        relationship: guardianForm.relationship,
        email: guardianForm.email,
        phone_number: guardianForm.phone_number,
        is_primary: guardianForm.is_primary,
        is_emergency_contact: guardianForm.is_emergency_contact
      };
      await update_guardian(editingGuardian.id, updateData);
      showToast('Guardian updated', 'success');
      setShowGuardianModal(false);
      setEditingGuardian(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEditGuardian = (g: Guardian) => {
    setEditingGuardian(g);
    setGuardianForm({
      student_id: g.student_id,
      first_name: g.first_name,
      last_name: g.last_name,
      relationship: g.relationship,
      email: g.email,
      phone_number: g.phone_number,
      is_primary: g.is_primary,
      is_emergency_contact: g.is_emergency_contact
    });
    setShowGuardianModal(true);
  };

  const handleDeleteGuardian = async (gid: string) => {
    if (!window.confirm('Remove this guardian?')) return;
    try {
      await delete_guardian(gid);
      showToast('Guardian removed', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleCreateDocument = async () => {
    setSaving(true);
    try {
      await create_document(docForm);
      showToast('Document added', 'success');
      setShowDocModal(false);
      setDocForm({ student_id: id!, document_type: 'birth_certificate', file_name: '', file_url: '', file_size_bytes: 0 });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDocument = async (did: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(did);
      showToast('Document deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleCreateTask = async () => {
    setSaving(true);
    try {
      await create_checklist_item(taskForm);
      showToast('Task added', 'success');
      setShowTaskModal(false);
      setTaskForm({ student_id: id!, task_name: '', description: '', due_date: null, sort_order: 0 });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateTask = async () => {
    if (!editingTask) return;
    setSaving(true);
    try {
      const updateData: ChecklistItemUpdate = {
        task_name: taskForm.task_name,
        description: taskForm.description,
        due_date: taskForm.due_date,
        sort_order: taskForm.sort_order
      };
      await update_checklist_item(editingTask.id, updateData);
      showToast('Task updated', 'success');
      setShowTaskModal(false);
      setEditingTask(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEditTask = (t: ChecklistItem) => {
    setEditingTask(t);
    setTaskForm({
      student_id: t.student_id,
      task_name: t.task_name,
      description: t.description,
      due_date: t.due_date,
      sort_order: t.sort_order
    });
    setShowTaskModal(true);
  };

  const handleToggleTaskStatus = async (task: ChecklistItem) => {
    const nextStatus: ChecklistStatus = task.status === 'completed' ? 'not_started' : task.status === 'not_started' ? 'in_progress' : 'completed';
    try {
      await update_checklist_item(task.id, { status: nextStatus });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDeleteTask = async (tid: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_checklist_item(tid);
      showToast('Task deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  if (loading) return <div className="loading">Loading student details...</div>;
  if (!student) return <div className="empty-state"><p>Student not found</p></div>;

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{student.first_name} {student.last_name}</h1>
          <p className="detail-subtitle">{student.student_number} • Grade {student.grade_level} • <span className={`pill pill-${student.status}`}>{student.status.replace('_', ' ')}</span></p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditStudent}>Edit Profile</button>
          <button className="btn btn-danger" onClick={handleDeleteStudent}>Delete</button>
        </div>
      </div>
      <div className="section">
        <div className="card">
          <div className="info-grid">
            <div className="info-item"><div className="info-label">Email</div><div className="info-value">{student.email}</div></div>
            <div className="info-item"><div className="info-label">Phone</div><div className="info-value">{student.phone_number || '—'}</div></div>
            <div className="info-item"><div className="info-label">Date of Birth</div><div className="info-value">{student.date_of_birth}</div></div>
            <div className="info-item"><div className="info-label">Address</div><div className="info-value">{student.address || '—'}</div></div>
            <div className="info-item">
              <div className="info-label">Progress</div>
              <div className="info-value">
                <div className="progress-wrapper">
                  <div className="progress-bar"><div className="progress-fill" style={{ width: `${student.onboarding_progress}%` }} /></div>
                  <span className="progress-text">{student.onboarding_progress}%</span>
                </div>
              </div>
            </div>
            <div className="info-item"><div className="info-label">Notes</div><div className="info-value">{student.notes || '—'}</div></div>
          </div>
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Guardians</h2>
          <button className="btn btn-sm btn-primary" onClick={() => { setEditingGuardian(null); setGuardianForm({ student_id: id!, first_name: '', last_name: '', relationship: 'guardian', email: '', phone_number: '', is_primary: false, is_emergency_contact: false }); setShowGuardianModal(true); }}>+ Add Guardian</button>
        </div>
        <div className="card">
          {guardians.length === 0 ? (
            <div className="empty-state"><p>No guardians added yet.</p></div>
          ) : (
            guardians.map(g => (
              <div key={g.id} className="guardian-card">
                <div className="guardian-info">
                  <div className="guardian-name">
                    {g.first_name} {g.last_name}
                    {g.is_primary && <span className="badge badge-primary">Primary</span>}
                    {g.is_emergency_contact && <span className="badge badge-warning">Emergency</span>}
                  </div>
                  <div className="guardian-detail">{g.relationship} • {g.email} • {g.phone_number}</div>
                </div>
                <div className="actions-cell">
                  <button className="icon-btn" onClick={() => openEditGuardian(g)}>✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDeleteGuardian(g.id)}>🗑️</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Documents</h2>
          <button className="btn btn-sm btn-primary" onClick={() => setShowDocModal(true)}>+ Add Document</button>
        </div>
        <div className="card">
          {documents.length === 0 ? (
            <div className="empty-state"><p>No documents uploaded yet.</p></div>
          ) : (
            documents.map(d => (
              <div key={d.id} className="document-card">
                <div className="document-info">
                  <div className="document-name">
                    <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="link">{d.file_name}</a>
                    <span className={`pill pill-${d.verification_status}`}>{d.verification_status}</span>
                  </div>
                  <div className="document-detail">{d.document_type.replace('_', ' ')} • {(d.file_size_bytes / 1024).toFixed(1)} KB</div>
                </div>
                <div className="actions-cell">
                  <button className="icon-btn danger" onClick={() => handleDeleteDocument(d.id)}>🗑️</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Checklist</h2>
          <button className="btn btn-sm btn-primary" onClick={() => { setEditingTask(null); setTaskForm({ student_id: id!, task_name: '', description: '', due_date: null, sort_order: 0 }); setShowTaskModal(true); }}>+ Add Task</button>
        </div>
        <div className="card">
          {checklist.length === 0 ? (
            <div className="empty-state"><p>No tasks yet.</p></div>
          ) : (
            checklist.map(t => (
              <div key={t.id} className="checklist-item">
                <input
                  type="checkbox"
                  className="checklist-checkbox"
                  checked={t.status === 'completed'}
                  onChange={() => handleToggleTaskStatus(t)}
                />
                <div className="checklist-content">
                  <div className="checklist-task">{t.task_name}</div>
                  <div className="checklist-meta">
                    <span className={`pill pill-${t.status.replace('_', '-')}`}>{t.status.replace('_', ' ')}</span>
                    {t.due_date && <span>Due: {t.due_date}</span>}
                    {t.completed_at && <span>Completed: {new Date(t.completed_at).toLocaleDateString()}</span>}
                  </div>
                </div>
                <div className="actions-cell">
                  <button className="icon-btn" onClick={() => openEditTask(t)}>✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDeleteTask(t.id)}>🗑️</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input className="form-input" type="date" value={editForm.date_of_birth || ''} onChange={e => setEditForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level</label>
                <select className="form-select" value={editForm.grade_level || 9} onChange={e => setEditForm(f => ({ ...f, grade_level: Number(e.target.value) }))}>
                  {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>Grade {g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || 'pending'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof editForm.status }))}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" value={editForm.phone_number || ''} onChange={e => setEditForm(f => ({ ...f, phone_number: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateStudent} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showGuardianModal && (
        <div className="modal-overlay" onClick={() => setShowGuardianModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingGuardian ? 'Edit Guardian' : 'Add Guardian'}</h2>
              <button className="modal-close" onClick={() => setShowGuardianModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input className="form-input" value={guardianForm.first_name} onChange={e => setGuardianForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input className="form-input" value={guardianForm.last_name} onChange={e => setGuardianForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Relationship <span className="required">*</span></label>
                <select className="form-select" value={guardianForm.relationship} onChange={e => setGuardianForm(f => ({ ...f, relationship: e.target.value as typeof guardianForm.relationship }))}>
                  {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={guardianForm.email} onChange={e => setGuardianForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number <span className="required">*</span></label>
                <input className="form-input" value={guardianForm.phone_number} onChange={e => setGuardianForm(f => ({ ...f, phone_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={guardianForm.is_primary} onChange={e => setGuardianForm(f => ({ ...f, is_primary: e.target.checked }))} /> Primary Contact</label>
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={guardianForm.is_emergency_contact} onChange={e => setGuardianForm(f => ({ ...f, is_emergency_contact: e.target.checked }))} /> Emergency Contact</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowGuardianModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingGuardian ? handleUpdateGuardian : handleCreateGuardian} disabled={saving}>{saving ? 'Saving...' : (editingGuardian ? 'Update' : 'Add')}</button>
            </div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Document</h2>
              <button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Document Type <span className="required">*</span></label>
                <select className="form-select" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as typeof docForm.document_type }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File Name <span className="required">*</span></label>
                <input className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">File URL <span className="required">*</span></label>
                <input className="form-input" value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">File Size (bytes) <span className="required">*</span></label>
                <input className="form-input" type="number" value={docForm.file_size_bytes} onChange={e => setDocForm(f => ({ ...f, file_size_bytes: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateDocument} disabled={saving}>{saving ? 'Saving...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Task Name <span className="required">*</span></label>
                <input className="form-input" value={taskForm.task_name} onChange={e => setTaskForm(f => ({ ...f, task_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={taskForm.due_date || ''} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Sort Order</label>
                <input className="form-input" type="number" value={taskForm.sort_order || 0} onChange={e => setTaskForm(f => ({ ...f, sort_order: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingTask ? handleUpdateTask : handleCreateTask} disabled={saving}>{saving ? 'Saving...' : (editingTask ? 'Update' : 'Add')}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}