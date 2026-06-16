import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, update_class, list_enrollments, create_enrollment, update_enrollment, delete_enrollment, list_students } from '../api-client';
import type { Class, ClassUpdate, Enrollment, EnrollmentCreate, EnrollmentUpdate, Student, EnrollmentStatus } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<Class | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [classForm, setClassForm] = useState<ClassUpdate>({});
  const [enrollForm, setEnrollForm] = useState<EnrollmentCreate>({
    student_id: '', class_id: '', academic_year: '', status: 'Enrolled', enrollment_date: '', notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, e, s] = await Promise.all([
        get_class(id),
        list_enrollments({ class_id: id, page_size: 100 }),
        list_students({ page_size: 100 })
      ]);
      setClassData(c);
      setEnrollments(e.items);
      setStudents(s.items);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditClass = () => {
    if (!classData) return;
    setClassForm({
      name: classData.name, grade_level: classData.grade_level, academic_year: classData.academic_year,
      teacher_name: classData.teacher_name, room_number: classData.room_number,
      capacity: classData.capacity, is_active: classData.is_active
    });
    setShowEditModal(true);
  };
  const handleUpdateClass = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_class(id, classForm);
      setToast({ message: 'Class updated', type: 'success' });
      setShowEditModal(false);
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const openEnroll = () => {
    if (!id || !classData) return;
    setEnrollForm({
      student_id: '', class_id: id, academic_year: classData.academic_year,
      status: 'Enrolled', enrollment_date: new Date().toISOString().split('T')[0], notes: ''
    });
    setShowEnrollModal(true);
  };
  const handleEnroll = async () => {
    setSubmitting(true);
    try {
      await create_enrollment(enrollForm);
      setToast({ message: 'Student enrolled', type: 'success' });
      setShowEnrollModal(false);
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const handleStatusChange = async (enr: Enrollment, status: EnrollmentStatus) => {
    try {
      const updateData: EnrollmentUpdate = { status };
      await update_enrollment(enr.id, updateData);
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleRemoveEnrollment = async (enrId: string) => {
    if (!window.confirm('Remove this enrollment?')) return;
    try {
      await delete_enrollment(enrId);
      setToast({ message: 'Enrollment removed', type: 'success' });
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const enrolledStudentIds = new Set(enrollments.map(e => e.student_id));
  const availableStudents = students.filter(s => !enrolledStudentIds.has(s.id));
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!classData) return <div className="empty-state"><div className="empty-state-title">Class not found</div></div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-header-left">
          <button className="back-btn" onClick={() => navigate('/classes')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <div>
            <h1 className="page-title">{classData.name}</h1>
            <p className="page-subtitle">{classData.grade_level} · {classData.academic_year}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditClass}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          Edit
        </button>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="section-title">Class Details</h3>
          <div className="detail-field">
            <div className="detail-label">Teacher</div>
            <div className="detail-value">{classData.teacher_name || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Room</div>
            <div className="detail-value">{classData.room_number || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Capacity</div>
            <div className="detail-value">{classData.capacity || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`badge ${classData.is_active ? 'badge-green' : 'badge-gray'}`}>{classData.is_active ? 'Active' : 'Inactive'}</span></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Enrolled Students</div>
            <div className="detail-value">{classData.enrolled_count}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Roster</h3>
          <button className="btn btn-primary btn-sm" onClick={openEnroll} disabled={availableStudents.length === 0}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Enroll Student
          </button>
        </div>
        {enrollments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">No students enrolled</div>
            <p className="empty-state-text">Enroll students to this class</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Enrollment Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map(e => (
                  <tr key={e.id}>
                    <td style={{ fontWeight: 500 }}>{e.student_name}</td>
                    <td>{e.enrollment_date}</td>
                    <td>
                      <select className="status-select" value={e.status} onChange={ev => handleStatusChange(e, ev.target.value as EnrollmentStatus)}>
                        {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td>
                      <button className="action-btn danger" onClick={() => handleRemoveEnrollment(e.id)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Class</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Class Name</label>
                <input type="text" className="form-input" value={classForm.name || ''} onChange={e => setClassForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Grade Level</label>
                  <input type="text" className="form-input" value={classForm.grade_level || ''} onChange={e => setClassForm(f => ({ ...f, grade_level: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Academic Year</label>
                  <input type="text" className="form-input" value={classForm.academic_year || ''} onChange={e => setClassForm(f => ({ ...f, academic_year: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Teacher Name</label>
                  <input type="text" className="form-input" value={classForm.teacher_name || ''} onChange={e => setClassForm(f => ({ ...f, teacher_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Room Number</label>
                  <input type="text" className="form-input" value={classForm.room_number || ''} onChange={e => setClassForm(f => ({ ...f, room_number: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input type="number" className="form-input" min="1" value={classForm.capacity || ''} onChange={e => setClassForm(f => ({ ...f, capacity: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <div className="checkbox-group">
                    <input type="checkbox" className="checkbox" id="edit_is_active" checked={classForm.is_active} onChange={e => setClassForm(f => ({ ...f, is_active: e.target.checked }))} />
                    <label className="checkbox-label" htmlFor="edit_is_active">Active</label>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateClass} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Enroll Student</h3>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Student</label>
                <select className="form-input" value={enrollForm.student_id} onChange={e => setEnrollForm(f => ({ ...f, student_id: e.target.value }))}>
                  <option value="">Select a student...</option>
                  {availableStudents.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name} ({s.student_id})</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Enrollment Date</label>
                  <input type="date" className="form-input" value={enrollForm.enrollment_date} onChange={e => setEnrollForm(f => ({ ...f, enrollment_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-input" value={enrollForm.status} onChange={e => setEnrollForm(f => ({ ...f, status: e.target.value as typeof f.status }))}>
                    {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={enrollForm.notes || ''} onChange={e => setEnrollForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={submitting || !enrollForm.student_id}>{submitting ? 'Enrolling...' : 'Enroll'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}