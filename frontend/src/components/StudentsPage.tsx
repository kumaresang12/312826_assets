import { useState, useEffect } from 'react';
import {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  getStudentAttendance,
} from '../api-client';
import type { Student, StudentCreate, StudentUpdate, StudentAttendanceSummary, StudentStatus } from '../types';

interface StudentFormData {
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  grade: string;
  status: StudentStatus;
}

const emptyFormData: StudentFormData = {
  student_id: '',
  first_name: '',
  last_name: '',
  email: '',
  grade: '',
  status: 'ACTIVE',
};

function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StudentStatus | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<StudentFormData>(emptyFormData);
  const [submitting, setSubmitting] = useState(false);
  const [showAttendance, setShowAttendance] = useState<string | null>(null);
  const [attendanceSummary, setAttendanceSummary] = useState<StudentAttendanceSummary | null>(null);

  const pageSize = 10;

  useEffect(() => {
    loadStudents();
  }, [page, search, gradeFilter, statusFilter]);

  async function loadStudents() {
    try {
      setLoading(true);
      const data = await getStudents({
        page,
        page_size: pageSize,
        search: search || undefined,
        grade: gradeFilter || undefined,
        status: statusFilter || undefined,
      });
      setStudents(data.items);
      setTotal(data.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingStudent(null);
    setFormData(emptyFormData);
    setShowModal(true);
  }

  function openEditModal(student: Student) {
    setEditingStudent(student);
    setFormData({
      student_id: student.student_id,
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email || '',
      grade: student.grade || '',
      status: student.status,
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingStudent) {
        const updateData: StudentUpdate = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email || null,
          grade: formData.grade || null,
          status: formData.status,
        };
        await updateStudent(editingStudent.id, updateData);
      } else {
        const createData: StudentCreate = {
          student_id: formData.student_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email || null,
          grade: formData.grade || null,
          status: formData.status,
        };
        await createStudent(createData);
      }
      setShowModal(false);
      loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save student');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(student: Student) {
    if (!confirm(`Are you sure you want to delete ${student.first_name} ${student.last_name}?`)) {
      return;
    }

    try {
      await deleteStudent(student.id);
      loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete student');
    }
  }

  async function handleViewAttendance(studentId: string) {
    try {
      setShowAttendance(studentId);
      const summary = await getStudentAttendance(studentId);
      setAttendanceSummary(summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance');
    }
  }

  const totalPages = Math.ceil(total / pageSize);
  const grades = ['9th', '10th', '11th', '12th'];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student records and enrollments</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name or student ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="filter-group">
          <select
            className="form-select"
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value);
              setPage(1);
            }}
            style={{ width: '120px' }}
          >
            <option value="">All Grades</option>
            {grades.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StudentStatus | '');
              setPage(1);
            }}
            style={{ width: '140px' }}
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="GRADUATED">Graduated</option>
            <option value="TRANSFERRED">Transferred</option>
          </select>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Add Student
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : students.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👨‍🎓</div>
              <h3 className="empty-state-title">No Students Found</h3>
              <p>Get started by adding your first student.</p>
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Grade</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student.id}>
                        <td>{student.student_id}</td>
                        <td>
                          <strong>{student.first_name} {student.last_name}</strong>
                        </td>
                        <td>{student.email || '-'}</td>
                        <td>{student.grade || '-'}</td>
                        <td>
                          <span className={`badge badge-${student.status.toLowerCase()}`}>
                            {student.status}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleViewAttendance(student.id)}
                            >
                              📊
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditModal(student)}
                            >
                              ✏️
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(student)}
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="page-btn"
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <span className="page-info">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    className="page-btn"
                    disabled={page === totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editingStudent && (
                  <div className="form-group">
                    <label className="form-label">Student ID *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.student_id}
                      onChange={(e) =>
                        setFormData({ ...formData, student_id: e.target.value })
                      }
                      required
                    />
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.first_name}
                      onChange={(e) =>
                        setFormData({ ...formData, first_name: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.last_name}
                      onChange={(e) =>
                        setFormData({ ...formData, last_name: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Grade</label>
                    <select
                      className="form-select"
                      value={formData.grade}
                      onChange={(e) =>
                        setFormData({ ...formData, grade: e.target.value })
                      }
                    >
                      <option value="">Select Grade</option>
                      {grades.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) =>
                        setFormData({ ...formData, status: e.target.value as StudentStatus })
                      }
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                      <option value="GRADUATED">Graduated</option>
                      <option value="TRANSFERRED">Transferred</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance Summary Modal */}
      {showAttendance && attendanceSummary && (
        <div className="modal-overlay" onClick={() => setShowAttendance(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Attendance Summary</h3>
              <button className="modal-close" onClick={() => setShowAttendance(null)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <h4 style={{ marginBottom: 'var(--spacing-md)' }}>
                {attendanceSummary.student_name}
              </h4>
              <div className="report-summary">
                <div className="summary-item">
                  <div className="summary-value">{attendanceSummary.total_classes}</div>
                  <div className="summary-label">Total Classes</div>
                </div>
                <div className="summary-item">
                  <div className="summary-value" style={{ color: 'var(--color-success)' }}>
                    {attendanceSummary.present}
                  </div>
                  <div className="summary-label">Present</div>
                </div>
                <div className="summary-item">
                  <div className="summary-value" style={{ color: 'var(--color-danger)' }}>
                    {attendanceSummary.absent}
                  </div>
                  <div className="summary-label">Absent</div>
                </div>
                <div className="summary-item">
                  <div className="summary-value" style={{ color: 'var(--color-warning)' }}>
                    {attendanceSummary.late}
                  </div>
                  <div className="summary-label">Late</div>
                </div>
                <div className="summary-item">
                  <div className="summary-value" style={{ color: 'var(--color-info)' }}>
                    {attendanceSummary.excused}
                  </div>
                  <div className="summary-label">Excused</div>
                </div>
                <div className="summary-item">
                  <div
                    className="summary-value"
                    style={{
                      color: attendanceSummary.attendance_rate >= 85
                        ? 'var(--color-success)'
                        : attendanceSummary.attendance_rate >= 70
                        ? 'var(--color-warning)'
                        : 'var(--color-danger)',
                    }}
                  >
                    {attendanceSummary.attendance_rate.toFixed(1)}%
                  </div>
                  <div className="summary-label">Attendance Rate</div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowAttendance(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentsPage;
