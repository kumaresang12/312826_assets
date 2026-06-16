import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_course_enrollments, enroll_student, remove_enrollment, list_students } from '../api-client';
import type { EnrollmentResponse, StudentResponse } from '../types';
export default function EnrollmentsPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!courseId) return;
    const load = async () => {
      try {
        const [e, s] = await Promise.all([
          list_course_enrollments(courseId, { page_size: 100 }),
          list_students({ page_size: 100, status: 'active' })
        ]);
        setEnrollments(e.items);
        setStudents(s.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleEnroll = async () => {
    if (!courseId || !selectedStudent) return;
    setSaving(true);
    try {
      await enroll_student(courseId, { student_id: selectedStudent });
      showToast('Student enrolled successfully', 'success');
      setShowModal(false);
      const res = await list_course_enrollments(courseId, { page_size: 100 });
      setEnrollments(res.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleRemove = async (id: string) => {
    if (!window.confirm('Remove this enrollment?') || !courseId) return;
    try {
      await remove_enrollment(id);
      showToast('Enrollment removed', 'success');
      const res = await list_course_enrollments(courseId, { page_size: 100 });
      setEnrollments(res.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const enrolledIds = enrollments.map(e => e.student_id);
  const availableStudents = students.filter(s => !enrolledIds.includes(s.id));
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '12px' }}>Course Enrollments</h1>
        </div>
        <button className="btn btn-primary" onClick={() => { setSelectedStudent(''); setShowModal(true); }}>+ Enroll Student</button>
      </div>
      {enrollments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3 className="empty-title">No students enrolled</h3>
          <p className="empty-text">Add students to this course</p>
          <button className="btn btn-primary" onClick={() => { setSelectedStudent(''); setShowModal(true); }}>+ Enroll Student</button>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Enrolled At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map(e => (
                <tr key={e.id}>
                  <td>{e.student_code}</td>
                  <td>{e.student_name}</td>
                  <td>{new Date(e.enrolled_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn-icon danger" onClick={() => handleRemove(e.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Select Student <span className="required">*</span></label>
                <select className="select" style={{ width: '100%' }} value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)}>
                  <option value="">-- Select a student --</option>
                  {availableStudents.map(s => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.student_id})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={saving || !selectedStudent}>
                {saving ? 'Enrolling...' : 'Enroll'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}