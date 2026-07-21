import { useState, useEffect } from 'react';
import {
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getClassStudents,
  getStudents,
  enrollStudents,
  removeStudentFromClass,
  getUsers,
} from '../api-client';
import type { ClassInfo, ClassCreate, ClassUpdate, Student, UserResponse } from '../types';

interface ClassFormData {
  class_code: string;
  name: string;
  subject: string;
  room: string;
  max_students: number;
  teacher_id: string;
}

const emptyFormData: ClassFormData = {
  class_code: '',
  name: '',
  subject: '',
  room: '',
  max_students: 30,
  teacher_id: '',
};

function ClassesPage() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassInfo | null>(null);
  const [formData, setFormData] = useState<ClassFormData>(emptyFormData);
  const [submitting, setSubmitting] = useState(false);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);

  // Enrollment management
  const [showEnrollmentModal, setShowEnrollmentModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [enrollmentLoading, setEnrollmentLoading] = useState(false);

  const pageSize = 10;

  useEffect(() => {
    loadClasses();
    loadTeachers();
  }, [page, search]);

  async function loadClasses() {
    try {
      setLoading(true);
      const data = await getClasses({
        page,
        page_size: pageSize,
        search: search || undefined,
      });
      setClasses(data.items);
      setTotal(data.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  }

  async function loadTeachers() {
    try {
      const users = await getUsers();
      setTeachers(users.filter((u) => u.role === 'TEACHER'));
    } catch (err) {
      console.error('Failed to load teachers:', err);
    }
  }

  function openCreateModal() {
    setEditingClass(null);
    setFormData(emptyFormData);
    setShowModal(true);
  }

  function openEditModal(cls: ClassInfo) {
    setEditingClass(cls);
    setFormData({
      class_code: cls.class_code,
      name: cls.name,
      subject: cls.subject || '',
      room: cls.room || '',
      max_students: cls.max_students,
      teacher_id: cls.teacher_id || '',
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingClass) {
        const updateData: ClassUpdate = {
          name: formData.name,
          subject: formData.subject || null,
          room: formData.room || null,
          max_students: formData.max_students,
          teacher_id: formData.teacher_id || null,
        };
        await updateClass(editingClass.id, updateData);
      } else {
        const createData: ClassCreate = {
          class_code: formData.class_code,
          name: formData.name,
          subject: formData.subject || null,
          room: formData.room || null,
          max_students: formData.max_students,
          teacher_id: formData.teacher_id || null,
        };
        await createClass(createData);
      }
      setShowModal(false);
      loadClasses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save class');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(cls: ClassInfo) {
    if (!confirm(`Are you sure you want to delete ${cls.name}?`)) {
      return;
    }

    try {
      await deleteClass(cls.id);
      loadClasses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete class');
    }
  }

  async function openEnrollmentModal(cls: ClassInfo) {
    setSelectedClass(cls);
    setEnrollmentLoading(true);
    setShowEnrollmentModal(true);

    try {
      const [enrolled, students] = await Promise.all([
        getClassStudents(cls.id),
        getStudents({ page_size: 100, status: 'ACTIVE' }),
      ]);
      setEnrolledStudents(enrolled);
      setAllStudents(students.items);
      setSelectedStudentIds([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load enrollment data');
    } finally {
      setEnrollmentLoading(false);
    }
  }

  async function handleEnrollStudents() {
    if (!selectedClass || selectedStudentIds.length === 0) return;

    try {
      setEnrollmentLoading(true);
      await enrollStudents(selectedClass.id, { student_ids: selectedStudentIds });
      const enrolled = await getClassStudents(selectedClass.id);
      setEnrolledStudents(enrolled);
      setSelectedStudentIds([]);
      loadClasses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enroll students');
    } finally {
      setEnrollmentLoading(false);
    }
  }

  async function handleRemoveStudent(studentId: string) {
    if (!selectedClass) return;

    try {
      setEnrollmentLoading(true);
      await removeStudentFromClass(selectedClass.id, studentId);
      const enrolled = await getClassStudents(selectedClass.id);
      setEnrolledStudents(enrolled);
      loadClasses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove student');
    } finally {
      setEnrollmentLoading(false);
    }
  }

  const totalPages = Math.ceil(total / pageSize);
  const enrolledIds = new Set(enrolledStudents.map((s) => s.id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage classes and student enrollments</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by class name or code..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Class
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : classes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <h3 className="empty-state-title">No Classes Found</h3>
              <p>Get started by adding your first class.</p>
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Subject</th>
                      <th>Teacher</th>
                      <th>Room</th>
                      <th>Enrolled</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classes.map((cls) => (
                      <tr key={cls.id}>
                        <td><strong>{cls.class_code}</strong></td>
                        <td>{cls.name}</td>
                        <td>{cls.subject || '-'}</td>
                        <td>{cls.teacher_name || '-'}</td>
                        <td>{cls.room || '-'}</td>
                        <td>
                          {cls.enrolled_count} / {cls.max_students}
                        </td>
                        <td>
                          <span className={`badge badge-${cls.is_active ? 'active' : 'inactive'}`}>
                            {cls.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEnrollmentModal(cls)}
                              title="Manage Students"
                            >
                              👥
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditModal(cls)}
                              title="Edit"
                            >
                              ✏️
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(cls)}
                              title="Delete"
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
                {editingClass ? 'Edit Class' : 'Add New Class'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editingClass && (
                  <div className="form-group">
                    <label className="form-label">Class Code *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.class_code}
                      onChange={(e) =>
                        setFormData({ ...formData, class_code: e.target.value })
                      }
                      required
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Class Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Subject</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.subject}
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Room</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.room}
                      onChange={(e) =>
                        setFormData({ ...formData, room: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Teacher</label>
                    <select
                      className="form-select"
                      value={formData.teacher_id}
                      onChange={(e) =>
                        setFormData({ ...formData, teacher_id: e.target.value })
                      }
                    >
                      <option value="">Select Teacher</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.first_name} {t.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Students</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      max="100"
                      value={formData.max_students}
                      onChange={(e) =>
                        setFormData({ ...formData, max_students: Number(e.target.value) })
                      }
                    />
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
                  {submitting ? 'Saving...' : editingClass ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enrollment Modal */}
      {showEnrollmentModal && selectedClass && (
        <div className="modal-overlay" onClick={() => setShowEnrollmentModal(false)}>
          <div
            className="modal"
            style={{ maxWidth: '700px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">
                Manage Students - {selectedClass.name}
              </h3>
              <button className="modal-close" onClick={() => setShowEnrollmentModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              {enrollmentLoading ? (
                <div className="loading">
                  <div className="spinner"></div>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: 'var(--spacing-lg)' }}>
                    <h4 style={{ marginBottom: 'var(--spacing-sm)' }}>
                      Enrolled Students ({enrolledStudents.length})
                    </h4>
                    {enrolledStudents.length === 0 ? (
                      <p style={{ color: 'var(--color-text-light)' }}>
                        No students enrolled yet.
                      </p>
                    ) : (
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Student ID</th>
                              <th>Name</th>
                              <th>Grade</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {enrolledStudents.map((student) => (
                              <tr key={student.id}>
                                <td>{student.student_id}</td>
                                <td>{student.first_name} {student.last_name}</td>
                                <td>{student.grade || '-'}</td>
                                <td>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleRemoveStudent(student.id)}
                                  >
                                    Remove
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 style={{ marginBottom: 'var(--spacing-sm)' }}>
                      Add Students
                    </h4>
                    {availableStudents.length === 0 ? (
                      <p style={{ color: 'var(--color-text-light)' }}>
                        All active students are already enrolled.
                      </p>
                    ) : (
                      <>
                        <div
                          style={{
                            maxHeight: '200px',
                            overflowY: 'auto',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: 'var(--spacing-md)',
                          }}
                        >
                          {availableStudents.map((student) => (
                            <label
                              key={student.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: 'var(--spacing-sm) var(--spacing-md)',
                                borderBottom: '1px solid var(--color-border)',
                                cursor: 'pointer',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={selectedStudentIds.includes(student.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedStudentIds([...selectedStudentIds, student.id]);
                                  } else {
                                    setSelectedStudentIds(
                                      selectedStudentIds.filter((id) => id !== student.id)
                                    );
                                  }
                                }}
                                style={{ marginRight: 'var(--spacing-sm)' }}
                              />
                              <span>
                                {student.first_name} {student.last_name}
                                <span
                                  style={{
                                    color: 'var(--color-text-light)',
                                    marginLeft: 'var(--spacing-sm)',
                                    fontSize: 'var(--font-size-sm)',
                                  }}
                                >
                                  ({student.student_id})
                                </span>
                              </span>
                            </label>
                          ))}
                        </div>
                        <button
                          className="btn btn-primary"
                          disabled={selectedStudentIds.length === 0}
                          onClick={handleEnrollStudents}
                        >
                          Enroll Selected ({selectedStudentIds.length})
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowEnrollmentModal(false)}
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

export default ClassesPage;
