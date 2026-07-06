import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_enrollments, create_enrollment, update_enrollment, delete_enrollment, get_users, get_courses } from '../api-client'
import type { EnrollmentResponse, CreateEnrollmentRequest, UpdateEnrollmentRequest, EnrollmentListParams, UserResponse, CourseResponse } from '../types'
import { ENROLLMENT_STATUS_OPTIONS } from '../types'

function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [editEnrollment, setEditEnrollment] = useState<EnrollmentResponse | null>(null);
  const [filters, setFilters] = useState<EnrollmentListParams>({});
  const [form, setForm] = useState<CreateEnrollmentRequest>({
    user_id: '',
    course_id: '',
    notes: ''
  });
  const [statusForm, setStatusForm] = useState<UpdateEnrollmentRequest>({
    status: 'pending',
    completion_date: '',
    grade: '',
    notes: ''
  });
  const [openSections, setOpenSections] = useState({ filters: true });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [enrollmentsData, usersData, coursesData] = await Promise.all([
        get_enrollments(filters),
        get_users(),
        get_courses()
      ]);
      setEnrollments(enrollmentsData.enrollments);
      setUsers(usersData.users);
      setCourses(coursesData.courses);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.first_name} ${user.last_name}` : 'Unknown';
  };

  const getCourseName = (courseId: string) => {
    const course = courses.find(c => c.id === courseId);
    return course ? course.name : 'Unknown';
  };

  const handleCreate = async () => {
    try {
      const newEnrollment = await create_enrollment(form);
      setEnrollments([newEnrollment, ...enrollments]);
      setShowModal(false);
      resetForm();
      setToast('Enrollment created successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleStatusUpdate = (enrollment: EnrollmentResponse) => {
    setEditEnrollment(enrollment);
    setStatusForm({
      status: enrollment.status,
      completion_date: enrollment.completion_date || '',
      grade: enrollment.grade || '',
      notes: enrollment.notes || ''
    });
    setShowStatusModal(true);
  };

  const handleUpdate = async () => {
    if (!editEnrollment) return;
    try {
      const updatedEnrollment = await update_enrollment(editEnrollment.id, statusForm);
      setEnrollments(enrollments.map(e => e.id === editEnrollment.id ? updatedEnrollment : e));
      setShowStatusModal(false);
      setEditEnrollment(null);
      setToast('Enrollment updated successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this enrollment?')) return;
    try {
      await delete_enrollment(id);
      setEnrollments(enrollments.filter(e => e.id !== id));
      setToast('Enrollment cancelled successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      user_id: '',
      course_id: '',
      notes: ''
    });
  };

  const getStatusBadge = (status: string) => {
    const baseClass = 'status-badge';
    switch (status) {
      case 'pending': return `${baseClass} status-pending`;
      case 'approved': return `${baseClass} status-verified`;
      case 'rejected': return `${baseClass} status-rejected`;
      case 'enrolled': return `${baseClass} status-active`;
      case 'completed': return `${baseClass} status-completed`;
      default: return baseClass;
    }
  };

  const columns: Column<EnrollmentResponse>[] = [
    { key: 'enrollment_number', header: 'Enrollment #', render: (value) => <span className="font-medium">{String(value)}</span> },
    { key: 'user_id', header: 'Student', render: (value) => getUserName(String(value)) },
    { key: 'course_id', header: 'Course', render: (value) => getCourseName(String(value)) },
    { key: 'status', header: 'Status', render: (value) => <span className={getStatusBadge(String(value))}>{String(value)}</span> },
    { key: 'enrollment_date', header: 'Enrolled', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'grade', header: 'Grade', render: (value) => value || '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => handleStatusUpdate(row)} title="Update Status">
            ✏️
          </button>
          <button className="action-btn" onClick={() => handleDelete(row.id)} title="Cancel">
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Enrollments</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + New Enrollment
        </button>
      </div>

      <div className="card filters-card">
        <div className="card-header">
          <div className="filters-header" onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}>
            <h3 className="card-title">Filters</h3>
            <span>{openSections.filters ? '−' : '+'}</span>
          </div>
        </div>
        {openSections.filters && (
          <div className="card-content">
            <div className="filters-content">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
                >
                  <option value="">All Statuses</option>
                  {ENROLLMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Student</label>
                <select
                  className="form-select"
                  value={filters.user_id || ''}
                  onChange={(e) => setFilters({ ...filters, user_id: e.target.value || undefined })}
                >
                  <option value="">All Students</option>
                  {users.filter(u => u.role === 'student').map(user => (
                    <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Course</label>
                <select
                  className="form-select"
                  value={filters.course_id || ''}
                  onChange={(e) => setFilters({ ...filters, course_id: e.target.value || undefined })}
                >
                  <option value="">All Courses</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>{course.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <DataTable data={enrollments} columns={columns} loading={loading} emptyMessage="No enrollments found" />
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">New Enrollment</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); resetForm(); }}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select
                  className="form-select"
                  value={form.user_id}
                  onChange={(e) => setForm({ ...form, user_id: e.target.value })}
                >
                  <option value="">Select Student</option>
                  {users.filter(u => u.role === 'student').map(user => (
                    <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="form-select"
                  value={form.course_id}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                >
                  <option value="">Select Course</option>
                  {courses.filter(c => c.is_active).map(course => (
                    <option key={course.id} value={course.id}>{course.name} ({course.code})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm(); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {showStatusModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Update Enrollment Status</h2>
              <button className="modal-close" onClick={() => { setShowStatusModal(false); setEditEnrollment(null); }}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={statusForm.status || ''}
                  onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value as any })}
                >
                  {ENROLLMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Completion Date</label>
                  <input
                    className="form-input"
                    type="date"
                    value={statusForm.completion_date || ''}
                    onChange={(e) => setStatusForm({ ...statusForm, completion_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade</label>
                  <input
                    className="form-input"
                    type="text"
                    value={statusForm.grade || ''}
                    onChange={(e) => setStatusForm({ ...statusForm, grade: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={statusForm.notes || ''}
                  onChange={(e) => setStatusForm({ ...statusForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowStatusModal(false); setEditEnrollment(null); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdate}>
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      {error && (
        <div className="toast error">
          {error}
          <button onClick={() => setError(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}

export default EnrollmentsPage;