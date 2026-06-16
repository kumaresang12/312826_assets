import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_course, update_course, list_course_enrollments, enroll_student, unenroll_student, list_students, record_bulk_attendance } from '../api-client';
import type { CourseResponse, CourseUpdateRequest, EnrollmentResponse, StudentResponse, AttendanceStatus, BulkAttendanceRecord, Semester } from '../types';
import { SEMESTER_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [form, setForm] = useState<CourseUpdateRequest>({});
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().split('T')[0]);
  const [bulkRecords, setBulkRecords] = useState<(BulkAttendanceRecord & { student_name: string; student_number: string })[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [enrollPage, setEnrollPage] = useState(1);
  const [enrollTotal, setEnrollTotal] = useState(0);
  const [enrollTotalPages, setEnrollTotalPages] = useState(1);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, e, s] = await Promise.all([
        get_course(id),
        list_course_enrollments(id, { page: enrollPage, page_size: 20 }),
        list_students({ status: 'active', page_size: 100 })
      ]);
      setCourse(c);
      setEnrollments(e.items);
      setEnrollTotal(e.total);
      setEnrollTotalPages(e.total_pages);
      setStudents(s.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id, enrollPage]);
  const openEditModal = () => {
    if (!course) return;
    setForm({
      name: course.name,
      description: course.description || '',
      instructor_name: course.instructor_name || '',
      schedule: course.schedule || '',
      location: course.location || '',
      max_enrollment: course.max_enrollment || undefined
    });
    setShowEditModal(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_course(id, form);
      setCourse(updated);
      setShowEditModal(false);
      setToast({ message: 'Course updated successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !selectedStudentId) return;
    setSaving(true);
    try {
      await enroll_student(id, { student_id: selectedStudentId });
      setShowEnrollModal(false);
      setSelectedStudentId('');
      setToast({ message: 'Student enrolled successfully', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleUnenroll = async (enrollment: EnrollmentResponse) => {
    if (!window.confirm(`Are you sure you want to unenroll ${enrollment.student_name}?`)) return;
    try {
      await unenroll_student(enrollment.id);
      setToast({ message: 'Student unenrolled successfully', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const openAttendanceModal = () => {
    setBulkDate(new Date().toISOString().split('T')[0]);
    setBulkRecords(enrollments.map(e => ({
      student_id: e.student_id,
      student_name: e.student_name,
      student_number: e.student_number,
      status: 'present' as AttendanceStatus
    })));
    setShowAttendanceModal(true);
  };
  const updateBulkRecord = (studentId: string, field: keyof BulkAttendanceRecord, value: string | number | undefined) => {
    setBulkRecords(prev => prev.map(r => r.student_id === studentId ? { ...r, [field]: value } : r));
  };
  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || bulkRecords.length === 0) return;
    setSaving(true);
    try {
      const res = await record_bulk_attendance({
        course_id: id,
        attendance_date: bulkDate,
        records: bulkRecords.map(r => ({ student_id: r.student_id, status: r.status, notes: r.notes, minutes_late: r.minutes_late }))
      });
      setToast({ message: `Recorded ${res.success_count} attendance records`, type: 'success' });
      setShowAttendanceModal(false);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const enrolledStudentIds = new Set(enrollments.map(e => e.student_id));
  const availableStudents = students.filter(s => !enrolledStudentIds.has(s.id));
  const enrollColumns: Column<EnrollmentResponse>[] = [
    { key: 'student_number', header: 'Student ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'enrollment_date', header: 'Enrolled' },
    { key: 'attendance_percentage', header: 'Attendance', render: v => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <button className="action-btn delete" onClick={() => handleUnenroll(row)} title="Unenroll">🗑️</button>
      )
    }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!course) return <div className="empty-state"><div className="empty-title">Course not found</div></div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-info">
          <div className="detail-avatar" style={{ background: 'linear-gradient(135deg, var(--info), var(--primary))' }}>📚</div>
          <div>
            <h1 className="detail-title">{course.course_code} - {course.name}</h1>
            <p className="detail-subtitle">{course.department} • <span className={`pill ${course.semester}`}>{course.semester}</span> {course.academic_year}</p>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openAttendanceModal}>📋 Take Attendance</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Course</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3 className="detail-card-title">Course Information</h3>
          <div className="detail-row"><span className="detail-label">Instructor</span><span className="detail-value">{course.instructor_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Schedule</span><span className="detail-value">{course.schedule || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Location</span><span className="detail-value">{course.location || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Credits</span><span className="detail-value">{course.credits || '-'}</span></div>
        </div>
        <div className="detail-card">
          <h3 className="detail-card-title">Enrollment & Attendance</h3>
          <div className="detail-row"><span className="detail-label">Current Enrollment</span><span className="detail-value">{course.current_enrollment || 0}{course.max_enrollment ? ` / ${course.max_enrollment}` : ''}</span></div>
          <div className="detail-row"><span className="detail-label">Average Attendance</span><span className="detail-value">{course.average_attendance !== null ? `${course.average_attendance.toFixed(1)}%` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(course.created_at).toLocaleDateString()}</span></div>
        </div>
        {course.description && (
          <div className="detail-card" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-card-title">Description</h3>
            <p style={{ color: 'var(--text-secondary)' }}>{course.description}</p>
          </div>
        )}
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Enrolled Students ({enrollTotal})</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setShowEnrollModal(true)}>+ Enroll Student</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <DataTable data={enrollments} columns={enrollColumns} emptyMessage="No students enrolled" />
          {enrollTotalPages > 1 && (
            <div className="pagination" style={{ padding: '16px' }}>
              <div className="pagination-info">Showing {enrollments.length} of {enrollTotal}</div>
              <div className="pagination-controls">
                <button className="pagination-btn" disabled={enrollPage <= 1} onClick={() => setEnrollPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {enrollPage} of {enrollTotalPages}</span>
                <button className="pagination-btn" disabled={enrollPage >= enrollTotalPages} onClick={() => setEnrollPage(p => p + 1)}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label className="form-label">Name</label>
                    <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Instructor</label>
                    <input type="text" className="form-input" value={form.instructor_name || ''} onChange={e => setForm({ ...form, instructor_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Schedule</label>
                    <input type="text" className="form-input" value={form.schedule || ''} onChange={e => setForm({ ...form, schedule: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input type="text" className="form-input" value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Enrollment</label>
                    <input type="number" className="form-input" min="1" value={form.max_enrollment || ''} onChange={e => setForm({ ...form, max_enrollment: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>×</button>
            </div>
            <form onSubmit={handleEnroll}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Select Student <span className="required">*</span></label>
                  <select className="form-select" required value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
                    <option value="">Select a student...</option>
                    {availableStudents.map(s => <option key={s.id} value={s.id}>{s.student_number} - {s.first_name} {s.last_name}</option>)}
                  </select>
                </div>
                {availableStudents.length === 0 && (
                  <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>All active students are already enrolled in this course.</p>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !selectedStudentId}>{saving ? 'Enrolling...' : 'Enroll'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showAttendanceModal && (
        <div className="modal-overlay" onClick={() => setShowAttendanceModal(false)}>
          <div className="modal" style={{ maxWidth: '800px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Take Attendance - {course.course_code}</h2>
              <button className="modal-close" onClick={() => setShowAttendanceModal(false)}>×</button>
            </div>
            <form onSubmit={handleBulkSubmit}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: '24px' }}>
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input type="date" className="form-input" style={{ maxWidth: '200px' }} required value={bulkDate} onChange={e => setBulkDate(e.target.value)} />
                </div>
                {bulkRecords.length > 0 ? (
                  <div className="bulk-attendance-grid">
                    {bulkRecords.map(r => (
                      <div key={r.student_id} className="bulk-attendance-row">
                        <div className="bulk-student-info">
                          <div className="bulk-student-name">{r.student_name}</div>
                          <div className="bulk-student-id">{r.student_number}</div>
                        </div>
                        <select className="form-select" style={{ width: '120px' }} value={r.status} onChange={e => updateBulkRecord(r.student_id, 'status', e.target.value as AttendanceStatus)}>
                          {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        {r.status === 'late' && (
                          <input type="number" className="form-input" style={{ width: '80px' }} placeholder="Min" min="0" value={r.minutes_late || ''} onChange={e => updateBulkRecord(r.student_id, 'minutes_late', e.target.value ? Number(e.target.value) : undefined)} />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    No students enrolled in this course
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAttendanceModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || bulkRecords.length === 0}>{saving ? 'Saving...' : `Record ${bulkRecords.length} Attendance`}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default CourseDetailPage;