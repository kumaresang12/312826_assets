import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_student, update_student, list_documents, create_document, delete_document, verify_document, list_tasks, create_task, update_task, delete_task } from '../api-client';
import { STUDENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, TASK_STATUS_OPTIONS, TASK_CATEGORY_OPTIONS } from '../types';
import type { StudentResponse, StudentUpdate, DocumentResponse, DocumentCreate, DocumentVerification, TaskResponse, TaskCreate, TaskUpdate, StudentStatus, DocumentType, TaskStatus, TaskCategory } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [verifyDoc, setVerifyDoc] = useState<DocumentResponse | null>(null);
  const [studentForm, setStudentForm] = useState<StudentUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ student_id: '', document_type: 'other', file_name: '', file_url: '' });
  const [taskForm, setTaskForm] = useState<TaskCreate>({ student_id: '', title: '', due_date: '' });
  const [verifyForm, setVerifyForm] = useState<DocumentVerification>({ verification_status: 'verified' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [s, d, t] = await Promise.all([
        get_student(id),
        list_documents({ student_id: id, page_size: 100 }),
        list_tasks({ student_id: id, page_size: 100 })
      ]);
      setStudent(s);
      setDocuments(d.items);
      setTasks(t.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleUpdateStudent = async () => {
    if (!id) return;
    try {
      await update_student(id, studentForm);
      setShowEditModal(false);
      setToast('Student updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateDoc = async () => {
    if (!id) return;
    try {
      await create_document({ ...docForm, student_id: id });
      setShowDocModal(false);
      setDocForm({ student_id: '', document_type: 'other', file_name: '', file_url: '' });
      setToast('Document added');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setToast('Document deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleVerifyDoc = async () => {
    if (!verifyDoc) return;
    try {
      await verify_document(verifyDoc.id, verifyForm);
      setShowVerifyModal(false);
      setVerifyDoc(null);
      setToast('Document verified');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateTask = async () => {
    if (!id) return;
    try {
      await create_task({ ...taskForm, student_id: id });
      setShowTaskModal(false);
      setTaskForm({ student_id: '', title: '', due_date: '' });
      setEditTask(null);
      setToast('Task created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdateTask = async () => {
    if (!editTask) return;
    try {
      const upd: TaskUpdate = { title: taskForm.title, description: taskForm.description, due_date: taskForm.due_date, category: taskForm.category };
      await update_task(editTask.id, upd);
      setShowTaskModal(false);
      setEditTask(null);
      setToast('Task updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(taskId);
      setToast('Task deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleTaskStatusChange = async (task: TaskResponse, newStatus: TaskStatus) => {
    try {
      await update_task(task.id, { status: newStatus });
      setToast('Task status updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = () => {
    if (!student) return;
    setStudentForm({
      first_name: student.first_name,
      last_name: student.last_name,
      phone: student.phone,
      date_of_birth: student.date_of_birth,
      address: student.address,
      program: student.program,
      enrollment_term: student.enrollment_term,
      status: student.status
    });
    setShowEditModal(true);
  };
  const openTaskEdit = (task: TaskResponse) => {
    setEditTask(task);
    setTaskForm({ student_id: task.student_id, title: task.title, description: task.description, due_date: task.due_date, category: task.category });
    setShowTaskModal(true);
  };
  const openTaskCreate = () => {
    setEditTask(null);
    setTaskForm({ student_id: id || '', title: '', due_date: '', category: 'other' });
    setShowTaskModal(true);
  };
  const openVerify = (doc: DocumentResponse) => {
    setVerifyDoc(doc);
    setVerifyForm({ verification_status: 'verified', reviewer_notes: '' });
    setShowVerifyModal(true);
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!student) return <div className="card">Student not found</div>;
  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => String(v).replace('_', ' ') },
    { key: 'verification_status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'category', header: 'Category', render: v => String(v).replace('_', ' ') },
    { key: 'due_date', header: 'Due Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleTaskStatusChange(row, e.target.value as TaskStatus)}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="badge-overdue">OVERDUE</span> : '-' }
  ];
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{student.first_name} {student.last_name}</h1>
          <p className="detail-subtitle">{student.student_number} • {student.email}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${student.status}`}>{student.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value"><div className="progress-bar"><div className="progress-fill" style={{ width: `${student.progress_percentage}%` }} /></div><div className="progress-text">{student.progress_percentage}%</div></div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Program</div><div className="detail-value">{student.program || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Enrollment Term</div><div className="detail-value">{student.enrollment_term || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{student.address || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(student.created_at).toLocaleDateString()}</div></div>
        </div>
      </div>
      <div className="section-header">
        <h2 className="section-title">Documents ({documents.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>+ Add Document</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <DataTable<DocumentResponse>
          data={documents}
          columns={docColumns}
          actions={row => (
            <>
              {row.verification_status === 'pending' && <button className="btn btn-sm btn-success" onClick={() => openVerify(row)}>Verify</button>}
              <button className="btn btn-sm btn-icon" onClick={() => handleDeleteDoc(row.id)}>🗑️</button>
            </>
          )}
        />
      </div>
      <div className="section-header">
        <h2 className="section-title">Tasks ({tasks.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={openTaskCreate}>+ Add Task</button>
      </div>
      <div className="card">
        <DataTable<TaskResponse>
          data={tasks}
          columns={taskColumns}
          actions={row => (
            <>
              <button className="btn btn-sm btn-icon" onClick={() => openTaskEdit(row)}>✏️</button>
              <button className="btn btn-sm btn-icon" onClick={() => handleDeleteTask(row.id)}>🗑️</button>
            </>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Student</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={studentForm.first_name || ''} onChange={e => setStudentForm(f => ({ ...f, first_name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={studentForm.last_name || ''} onChange={e => setStudentForm(f => ({ ...f, last_name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={studentForm.phone || ''} onChange={e => setStudentForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
            <div className="form-group"><label className="form-label">Date of Birth</label><input className="form-input" type="date" value={studentForm.date_of_birth || ''} onChange={e => setStudentForm(f => ({ ...f, date_of_birth: e.target.value || null }))} /></div>
            <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" value={studentForm.address || ''} onChange={e => setStudentForm(f => ({ ...f, address: e.target.value || null }))} /></div>
            <div className="form-group"><label className="form-label">Program</label><input className="form-input" value={studentForm.program || ''} onChange={e => setStudentForm(f => ({ ...f, program: e.target.value || null }))} /></div>
            <div className="form-group"><label className="form-label">Enrollment Term</label><input className="form-input" value={studentForm.enrollment_term || ''} onChange={e => setStudentForm(f => ({ ...f, enrollment_term: e.target.value || null }))} /></div>
            <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={studentForm.status || ''} onChange={e => setStudentForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateStudent}>Update</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Document</h2><button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button></div>
            <div className="form-group"><label className="form-label">Document Type <span className="required">*</span></label><select className="form-select" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
            <div className="form-group"><label className="form-label">File Name <span className="required">*</span></label><input className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">File URL <span className="required">*</span></label><input className="form-input" value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">File Size (bytes)</label><input className="form-input" type="number" value={docForm.file_size_bytes || ''} onChange={e => setDocForm(f => ({ ...f, file_size_bytes: Number(e.target.value) || undefined }))} /></div>
            <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={docForm.notes || ''} onChange={e => setDocForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDoc}>Add</button></div>
          </div>
        </div>
      )}
      {showVerifyModal && verifyDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Verify Document</h2><button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button></div>
            <p style={{ marginBottom: '1rem' }}>Document: <strong>{verifyDoc.file_name}</strong></p>
            <div className="form-group"><label className="form-label">Verification Status <span className="required">*</span></label><select className="form-select" value={verifyForm.verification_status} onChange={e => setVerifyForm(f => ({ ...f, verification_status: e.target.value as 'verified' | 'rejected' }))}><option value="verified">Verified</option><option value="rejected">Rejected</option></select></div>
            <div className="form-group"><label className="form-label">Reviewer Notes</label><textarea className="form-textarea" value={verifyForm.reviewer_notes || ''} onChange={e => setVerifyForm(f => ({ ...f, reviewer_notes: e.target.value || null }))} /></div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerifyDoc}>Submit</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editTask ? 'Edit Task' : 'Add Task'}</h2><button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button></div>
            <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value || null }))} /></div>
            <div className="form-group"><label className="form-label">Due Date <span className="required">*</span></label><input className="form-input" type="date" value={taskForm.due_date} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={taskForm.category || 'other'} onChange={e => setTaskForm(f => ({ ...f, category: e.target.value as TaskCategory }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editTask ? handleUpdateTask : handleCreateTask}>{editTask ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}