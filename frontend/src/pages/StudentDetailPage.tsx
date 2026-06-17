import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_documents, list_tasks, create_document, create_task, update_document, delete_document, review_document, update_task, delete_task } from '../api-client';
import type { StudentResponse, StudentUpdate, DocumentResponse, TaskResponse, DocumentCreate, TaskCreate, DocumentUpdate, DocumentReview, TaskUpdate } from '../types';
import { STUDENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, TASK_CATEGORY_OPTIONS, TASK_STATUS_OPTIONS, REVIEW_DECISION_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showEditDoc, setShowEditDoc] = useState<DocumentResponse | null>(null);
  const [showEditTask, setShowEditTask] = useState<TaskResponse | null>(null);
  const [showReview, setShowReview] = useState<DocumentResponse | null>(null);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ student_id: '', document_type: 'government_id', file_name: '', file_url: '', file_size_bytes: 0 });
  const [taskForm, setTaskForm] = useState<TaskCreate>({ student_id: '', title: '', category: 'academic' });
  const [editDocForm, setEditDocForm] = useState<DocumentUpdate>({});
  const [editTaskForm, setEditTaskForm] = useState<TaskUpdate>({});
  const [reviewForm, setReviewForm] = useState<DocumentReview>({ decision: 'approved' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [s, d, t] = await Promise.all([get_student(id), list_documents({ student_id: id, page_size: 100 }), list_tasks({ student_id: id, page_size: 100 })]);
      setStudent(s);
      setDocuments(d.items);
      setTasks(t.items);
      setDocForm(f => ({ ...f, student_id: id }));
      setTaskForm(f => ({ ...f, student_id: id }));
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';
  const formatSize = (b: number) => b < 1024 ? `${b} B` : b < 1048576 ? `${(b/1024).toFixed(1)} KB` : `${(b/1048576).toFixed(1)} MB`;
  const getProgressClass = (p: number) => p <= 25 ? 'low' : p <= 50 ? 'medium' : p <= 75 ? 'high' : 'complete';
  const openEdit = () => { if (!student) return; setEditForm({ full_name: student.full_name, phone_number: student.phone_number, date_of_birth: student.date_of_birth, address: student.address, program: student.program, enrollment_term: student.enrollment_term, status: student.status }); setShowEdit(true); };
  const handleUpdate = async () => { if (!id) return; setSaving(true); try { await update_student(id, editForm); setShowEdit(false); loadData(); setToast('Student updated'); } catch (e) { setToast((e as Error).message); } finally { setSaving(false); } };
  const handleAddDoc = async () => { setSaving(true); try { await create_document(docForm); setShowAddDoc(false); setDocForm({ student_id: id!, document_type: 'government_id', file_name: '', file_url: '', file_size_bytes: 0 }); loadData(); setToast('Document added'); } catch (e) { setToast((e as Error).message); } finally { setSaving(false); } };
  const handleAddTask = async () => { setSaving(true); try { await create_task(taskForm); setShowAddTask(false); setTaskForm({ student_id: id!, title: '', category: 'academic' }); loadData(); setToast('Task added'); } catch (e) { setToast((e as Error).message); } finally { setSaving(false); } };
  const handleUpdateDoc = async () => { if (!showEditDoc) return; setSaving(true); try { await update_document(showEditDoc.id, editDocForm); setShowEditDoc(null); loadData(); setToast('Document updated'); } catch (e) { setToast((e as Error).message); } finally { setSaving(false); } };
  const handleDeleteDoc = async (docId: string) => { if (!window.confirm('Delete this document?')) return; try { await delete_document(docId); loadData(); setToast('Document deleted'); } catch (e) { setToast((e as Error).message); } };
  const handleReview = async () => { if (!showReview) return; setSaving(true); try { await review_document(showReview.id, reviewForm); setShowReview(null); setReviewForm({ decision: 'approved' }); loadData(); setToast('Document reviewed'); } catch (e) { setToast((e as Error).message); } finally { setSaving(false); } };
  const handleUpdateTask = async () => { if (!showEditTask) return; setSaving(true); try { await update_task(showEditTask.id, editTaskForm); setShowEditTask(null); loadData(); setToast('Task updated'); } catch (e) { setToast((e as Error).message); } finally { setSaving(false); } };
  const handleDeleteTask = async (taskId: string) => { if (!window.confirm('Delete this task?')) return; try { await delete_task(taskId); loadData(); setToast('Task deleted'); } catch (e) { setToast((e as Error).message); } };
  const handleTaskStatusChange = async (t: TaskResponse, status: TaskUpdate['status']) => { try { await update_task(t.id, { status }); loadData(); } catch (e) { setToast((e as Error).message); } };
  if (loading) return <div className="loading">Loading student...</div>;
  if (!student) return <div className="empty-state"><p>Student not found</p><button className="btn btn-primary" onClick={() => navigate('/students')}>Back to Students</button></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{student.full_name}</h1>
          <p className="detail-subtitle">{student.student_number} • {student.email}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${student.status}`}>{student.status.replace('_', ' ')}</span></div></div>
        <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: 100 }}><div className={`progress-fill ${getProgressClass(student.progress_percentage)}`} style={{ width: `${student.progress_percentage}%` }} /></div>{student.progress_percentage}%</div></div>
        <div className="detail-item"><div className="detail-label">Program</div><div className="detail-value">{student.program || '-'}</div></div>
        <div className="detail-item"><div className="detail-label">Enrollment Term</div><div className="detail-value">{student.enrollment_term || '-'}</div></div>
        <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone_number || '-'}</div></div>
        <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(student.date_of_birth)}</div></div>
        <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Address</div><div className="detail-value">{student.address || '-'}</div></div>
      </div>
      <div className="section">
        <div className="section-header"><h2 className="section-title">Documents ({documents.length})</h2><button className="btn btn-sm btn-primary" onClick={() => setShowAddDoc(true)}>+ Add Document</button></div>
        <div className="card">
          {documents.length === 0 ? <div className="card-body empty-state"><p>No documents uploaded</p></div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>File Name</th><th>Type</th><th>Status</th><th>Size</th><th>Uploaded</th><th>Actions</th></tr></thead>
                <tbody>
                  {documents.map(d => (
                    <tr key={d.id}>
                      <td><a href={d.file_url} target="_blank" rel="noopener noreferrer" className="link">{d.file_name}</a></td>
                      <td>{d.document_type.replace('_', ' ')}</td>
                      <td><span className={`pill pill-${d.status}`}>{d.status}</span></td>
                      <td>{formatSize(d.file_size_bytes)}</td>
                      <td>{formatDate(d.created_at)}</td>
                      <td>
                        <div className="actions">
                          {d.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={() => { setShowReview(d); setReviewForm({ decision: 'approved' }); }}>Review</button>}
                          <button className="icon-btn" onClick={() => { setShowEditDoc(d); setEditDocForm({ document_type: d.document_type, notes: d.notes }); }} title="Edit">✏️</button>
                          <button className="icon-btn danger" onClick={() => handleDeleteDoc(d.id)} title="Delete">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <div className="section">
        <div className="section-header"><h2 className="section-title">Tasks ({tasks.length})</h2><button className="btn btn-sm btn-primary" onClick={() => setShowAddTask(true)}>+ Add Task</button></div>
        <div className="card">
          {tasks.length === 0 ? <div className="card-body empty-state"><p>No tasks assigned</p></div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Due Date</th><th>Actions</th></tr></thead>
                <tbody>
                  {tasks.map(t => (
                    <tr key={t.id}>
                      <td>{t.title}</td>
                      <td><span className={`pill pill-${t.category}`}>{t.category}</span></td>
                      <td><select className="inline-select" value={t.status} onChange={e => handleTaskStatusChange(t, e.target.value as TaskUpdate['status'])}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></td>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>{formatDate(t.due_date)}{t.is_overdue && <span className="overdue-badge">Overdue</span>}</div></td>
                      <td>
                        <div className="actions">
                          <button className="icon-btn" onClick={() => { setShowEditTask(t); setEditTaskForm({ title: t.title, description: t.description, category: t.category, status: t.status, due_date: t.due_date }); }} title="Edit">✏️</button>
                          <button className="icon-btn danger" onClick={() => handleDeleteTask(t.id)} title="Delete">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Student</span><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Full Name <span className="required">*</span></label><input className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone_number || ''} onChange={e => setEditForm(f => ({ ...f, phone_number: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Date of Birth</label><input className="form-input" type="date" value={editForm.date_of_birth || ''} onChange={e => setEditForm(f => ({ ...f, date_of_birth: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Program</label><input className="form-input" value={editForm.program || ''} onChange={e => setEditForm(f => ({ ...f, program: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Enrollment Term</label><input className="form-input" value={editForm.enrollment_term || ''} onChange={e => setEditForm(f => ({ ...f, enrollment_term: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as StudentUpdate['status'] }))}>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {showAddDoc && (
        <div className="modal-overlay" onClick={() => setShowAddDoc(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Document</span><button className="modal-close" onClick={() => setShowAddDoc(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Document Type <span className="required">*</span></label><select className="form-select" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentCreate['document_type'] }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">File Name <span className="required">*</span></label><input className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File URL <span className="required">*</span></label><input className="form-input" value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File Size (bytes) <span className="required">*</span></label><input className="form-input" type="number" value={docForm.file_size_bytes} onChange={e => setDocForm(f => ({ ...f, file_size_bytes: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">MIME Type</label><input className="form-input" value={docForm.mime_type || ''} onChange={e => setDocForm(f => ({ ...f, mime_type: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={docForm.notes || ''} onChange={e => setDocForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAddDoc(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAddDoc} disabled={saving || !docForm.file_name || !docForm.file_url}>{saving ? 'Adding...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {showEditDoc && (
        <div className="modal-overlay" onClick={() => setShowEditDoc(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Document</span><button className="modal-close" onClick={() => setShowEditDoc(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Document Type</label><select className="form-select" value={editDocForm.document_type || ''} onChange={e => setEditDocForm(f => ({ ...f, document_type: e.target.value as DocumentUpdate['document_type'] }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editDocForm.notes || ''} onChange={e => setEditDocForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditDoc(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateDoc} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {showReview && (
        <div className="modal-overlay" onClick={() => setShowReview(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Review Document</span><button className="modal-close" onClick={() => setShowReview(null)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Reviewing: <strong>{showReview.file_name}</strong></p>
              <div className="form-group"><label className="form-label">Decision <span className="required">*</span></label><select className="form-select" value={reviewForm.decision} onChange={e => setReviewForm(f => ({ ...f, decision: e.target.value as DocumentReview['decision'] }))}>{REVIEW_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reviewer Notes</label><textarea className="form-textarea" value={reviewForm.reviewer_notes || ''} onChange={e => setReviewForm(f => ({ ...f, reviewer_notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowReview(null)}>Cancel</button><button className="btn btn-primary" onClick={handleReview} disabled={saving}>{saving ? 'Submitting...' : 'Submit Review'}</button></div>
          </div>
        </div>
      )}
      {showAddTask && (
        <div className="modal-overlay" onClick={() => setShowAddTask(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Task</span><button className="modal-close" onClick={() => setShowAddTask(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Category <span className="required">*</span></label><select className="form-select" value={taskForm.category} onChange={e => setTaskForm(f => ({ ...f, category: e.target.value as TaskCreate['category'] }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={taskForm.due_date || ''} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAddTask(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAddTask} disabled={saving || !taskForm.title}>{saving ? 'Adding...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {showEditTask && (
        <div className="modal-overlay" onClick={() => setShowEditTask(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Task</span><button className="modal-close" onClick={() => setShowEditTask(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={editTaskForm.title || ''} onChange={e => setEditTaskForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editTaskForm.description || ''} onChange={e => setEditTaskForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={editTaskForm.category || ''} onChange={e => setEditTaskForm(f => ({ ...f, category: e.target.value as TaskUpdate['category'] }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editTaskForm.status || ''} onChange={e => setEditTaskForm(f => ({ ...f, status: e.target.value as TaskUpdate['status'] }))}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={editTaskForm.due_date || ''} onChange={e => setEditTaskForm(f => ({ ...f, due_date: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditTask(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateTask} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}