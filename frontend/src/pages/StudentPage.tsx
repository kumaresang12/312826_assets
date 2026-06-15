import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { get_student, update_student, get_student_attendance_report, get_class, list_class_students, update_class } from '../api-client';
import type { Student, StudentUpdate, StudentAttendanceReport, Class, GradeLevel, StudentStatus, ClassStatus, ClassUpdate } from '../types';
import { STUDENT_STATUS_OPTIONS, GRADE_LEVEL_OPTIONS, CLASS_STATUS_OPTIONS } from '../types';
const StudentPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isClassDetail = location.pathname.startsWith('/classes/');
  const [student, setStudent] = useState<Student | null>(null);
  const [classData, setClassData] = useState<Class | null>(null);
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [attendanceReport, setAttendanceReport] = useState<StudentAttendanceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate | ClassUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (id) {
      if (isClassDetail) {
        loadClassData();
      } else {
        loadStudentData();
      }
    }
  }, [id, isClassDetail]);
  const loadStudentData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentData, reportData] = await Promise.all([
        get_student(id!),
        get_student_attendance_report(id!).catch(() => null)
      ]);
      setStudent(studentData);
      setAttendanceReport(reportData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadClassData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cls, students] = await Promise.all([
        get_class(id!),
        list_class_students(id!)
      ]);
      setClassData(cls);
      setClassStudents(students.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };
  const openStudentEditModal = () => {
    if (!student) return;
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      class_id: student.class_id,
      status: student.status,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone,
      notes: student.notes
    });
    setEditModal(true);
  };
  const openClassEditModal = () => {
    if (!classData) return;
    setEditForm({
      name: classData.name,
      description: classData.description,
      academic_year: classData.academic_year,
      room_number: classData.room_number,
      schedule: classData.schedule,
      capacity: classData.capacity,
      status: classData.status
    });
    setEditModal(true);
  };
  const handleStudentUpdate = async () => {
    if (!student) return;
    setSubmitting(true);
    try {
      await update_student(student.id, editForm as StudentUpdate);
      showToast('Student updated successfully', 'success');
      setEditModal(false);
      loadStudentData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleClassUpdate = async () => {
    if (!classData) return;
    setSubmitting(true);
    try {
      await update_class(classData.id, editForm as ClassUpdate);
      showToast('Class updated successfully', 'success');
      setEditModal(false);
      loadClassData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) {
    return (
      <div>
        <button className="back-btn" onClick={() => navigate(-1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          Back
        </button>
        <div className="loading-container"><span className="loading-spinner" style={{ width: '40px', height: '40px' }} /></div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <button className="back-btn" onClick={() => navigate(-1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          Back
        </button>
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">Error loading data</div>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }
  if (isClassDetail && classData) {
    return (
      <div>
        <button className="back-btn" onClick={() => navigate('/classes')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          Back to Classes
        </button>
        <div className="page-header">
          <div>
            <h1 className="page-title">{classData.name}</h1>
            <p className="page-subtitle">{classData.class_code} • {classData.academic_year}</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={openClassEditModal}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit
            </button>
            <button className="btn btn-primary" onClick={() => navigate(`/attendance?class_id=${classData.id}`)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              Take Attendance
            </button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-section">
            <h3 className="detail-section-title">Class Information</h3>
            <div className="detail-row"><span className="detail-label">Class Code</span><span className="detail-value">{classData.class_code}</span></div>
            <div className="detail-row"><span className="detail-label">Academic Year</span><span className="detail-value">{classData.academic_year}</span></div>
            <div className="detail-row"><span className="detail-label">Room</span><span className="detail-value">{classData.room_number || '—'}</span></div>
            <div className="detail-row"><span className="detail-label">Schedule</span><span className="detail-value">{classData.schedule || '—'}</span></div>
            <div className="detail-row"><span className="detail-label">Capacity</span><span className="detail-value">{classData.student_count}/{classData.capacity}</span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill ${classData.status}`}>{classData.status}</span></span></div>
          </div>
          <div className="detail-section">
            <h3 className="detail-section-title">Description</h3>
            <p style={{ color: 'var(--color-text-secondary)' }}>{classData.description || 'No description provided'}</p>
          </div>
        </div>
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <h3 className="card-title">Enrolled Students ({classStudents.length})</h3>
          </div>
          {classStudents.length > 0 ? (
            <table className="table">
              <thead>
                <tr><th>ID</th><th>Name</th><th>Email</th><th>Grade</th><th>Status</th></tr>
              </thead>
              <tbody>
                {classStudents.map(s => (
                  <tr key={s.id} onClick={() => navigate(`/students/${s.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{s.student_number}</td>
                    <td>{s.first_name} {s.last_name}</td>
                    <td>{s.email}</td>
                    <td style={{ textTransform: 'capitalize' }}>{s.grade_level}</td>
                    <td><span className={`pill ${s.status}`}>{s.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state" style={{ padding: '40px' }}>
              <div className="empty-state-title">No students enrolled</div>
              <p>Add students to this class from the Students page</p>
            </div>
          )}
        </div>
        {editModal && (
          <div className="modal-overlay" onClick={() => setEditModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Class</h2>
                <button className="btn btn-ghost btn-icon" onClick={() => setEditModal(false)}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="input-group full-width">
                    <label className="input-label">Name</label>
                    <input type="text" className="input" value={(editForm as ClassUpdate).name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Academic Year</label>
                    <input type="text" className="input" value={(editForm as ClassUpdate).academic_year || ''} onChange={(e) => setEditForm({ ...editForm, academic_year: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Capacity</label>
                    <input type="number" className="input" value={(editForm as ClassUpdate).capacity || ''} onChange={(e) => setEditForm({ ...editForm, capacity: Number(e.target.value) })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Room</label>
                    <input type="text" className="input" value={(editForm as ClassUpdate).room_number || ''} onChange={(e) => setEditForm({ ...editForm, room_number: e.target.value || null })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Status</label>
                    <select className="input" value={(editForm as ClassUpdate).status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ClassStatus })}>
                      {CLASS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="input-group full-width">
                    <label className="input-label">Description</label>
                    <textarea className="input" value={(editForm as ClassUpdate).description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleClassUpdate} disabled={submitting}>
                  {submitting ? <span className="loading-spinner" /> : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  if (!student) return null;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/students')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        Back to Students
      </button>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--color-bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', fontWeight: '600', color: 'var(--color-text-secondary)' }}>
            {student.first_name[0]}{student.last_name[0]}
          </div>
          <div>
            <h1 className="page-title">{student.first_name} {student.last_name}</h1>
            <p className="page-subtitle">{student.student_number} • <span className={`pill ${student.status}`}>{student.status}</span></p>
          </div>
        </div>
        <button className="btn btn-secondary" onClick={openStudentEditModal}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          Edit
        </button>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{student.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{student.phone || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{student.date_of_birth || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Grade Level</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{student.grade_level}</span></div>
          <div className="detail-row"><span className="detail-label">Class</span><span className="detail-value">{student.class_name || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Enrollment Date</span><span className="detail-value">{student.enrollment_date}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Emergency Contact</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{student.emergency_contact_name || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{student.emergency_contact_phone || '—'}</span></div>
          {student.notes && (
            <>
              <h4 style={{ marginTop: '16px', marginBottom: '8px', color: 'var(--color-text-secondary)' }}>Notes</h4>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>{student.notes}</p>
            </>
          )}
        </div>
        {attendanceReport && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Attendance Summary</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px' }}>
              <div style={{ textAlign: 'center', padding: '16px', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '28px', fontWeight: '700' }}>{attendanceReport.total_school_days}</div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>School Days</div>
              </div>
              <div style={{ textAlign: 'center', padding: '16px', background: 'var(--color-success-bg)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '28px', fontWeight: '700', color: 'var(--color-success)' }}>{attendanceReport.days_present}</div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Present</div>
              </div>
              <div style={{ textAlign: 'center', padding: '16px', background: 'var(--color-error-bg)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '28px', fontWeight: '700', color: 'var(--color-error)' }}>{attendanceReport.days_absent}</div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Absent</div>
              </div>
              <div style={{ textAlign: 'center', padding: '16px', background: 'var(--color-warning-bg)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '28px', fontWeight: '700', color: 'var(--color-warning)' }}>{attendanceReport.days_late}</div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Late</div>
              </div>
              <div style={{ textAlign: 'center', padding: '16px', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '28px', fontWeight: '700' }}>{attendanceReport.attendance_rate.toFixed(1)}%</div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Rate</div>
              </div>
            </div>
            {attendanceReport.recent_absences.length > 0 && (
              <div style={{ marginTop: '20px' }}>
                <h4 style={{ marginBottom: '12px' }}>Recent Absences</h4>
                <table className="table">
                  <thead><tr><th>Date</th><th>Status</th><th>Class</th><th>Notes</th></tr></thead>
                  <tbody>
                    {attendanceReport.recent_absences.slice(0, 5).map(a => (
                      <tr key={a.id}>
                        <td>{a.attendance_date}</td>
                        <td><span className={`pill ${a.status}`}>{a.status}</span></td>
                        <td>{a.class_name}</td>
                        <td>{a.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="input-group">
                  <label className="input-label">First Name</label>
                  <input type="text" className="input" value={(editForm as StudentUpdate).first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Last Name</label>
                  <input type="text" className="input" value={(editForm as StudentUpdate).last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
                </div>
                <div className="input-group full-width">
                  <label className="input-label">Email</label>
                  <input type="email" className="input" value={(editForm as StudentUpdate).email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Phone</label>
                  <input type="text" className="input" value={(editForm as StudentUpdate).phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value || null })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Date of Birth</label>
                  <input type="date" className="input" value={(editForm as StudentUpdate).date_of_birth || ''} onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value || null })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Grade Level</label>
                  <select className="input" value={(editForm as StudentUpdate).grade_level || ''} onChange={(e) => setEditForm({ ...editForm, grade_level: e.target.value as GradeLevel })}>
                    {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Status</label>
                  <select className="input" value={(editForm as StudentUpdate).status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as StudentStatus })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Emergency Contact Name</label>
                  <input type="text" className="input" value={(editForm as StudentUpdate).emergency_contact_name || ''} onChange={(e) => setEditForm({ ...editForm, emergency_contact_name: e.target.value || null })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Emergency Contact Phone</label>
                  <input type="text" className="input" value={(editForm as StudentUpdate).emergency_contact_phone || ''} onChange={(e) => setEditForm({ ...editForm, emergency_contact_phone: e.target.value || null })} />
                </div>
                <div className="input-group full-width">
                  <label className="input-label">Notes</label>
                  <textarea className="input" value={(editForm as StudentUpdate).notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleStudentUpdate} disabled={submitting}>
                {submitting ? <span className="loading-spinner" /> : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default StudentPage;