import { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Users,
  UserPlus,
  UserMinus,
} from 'lucide-react';
import { Class, ClassCreate, ClassUpdate, EnrolledStudent, Student, User } from '../types';
import {
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getClassStudents,
  getStudents,
  enrollStudent,
  removeStudentFromClass,
  getUsers,
} from '../api-client';

interface ClassFormData {
  class_code: string;
  name: string;
  subject: string;
  description: string;
  room: string;
  teacher_id: string;
  max_students: number;
}

const initialFormData: ClassFormData = {
  class_code: '',
  name: '',
  subject: '',
  description: '',
  room: '',
  teacher_id: '',
  max_students: 30,
};

function Classes() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [teachers, setTeachers] = useState<User[]>([]);
  
  // Filters
  const [search, setSearch] = useState('');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  
  // Class Modal
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [formData, setFormData] = useState<ClassFormData>(initialFormData);
  const [formErrors, setFormErrors] = useState<Partial<ClassFormData>>({});
  const [submitting, setSubmitting] = useState(false);

  // Enrollment Modal
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudent[]>([]);
  const [availableStudents, setAvailableStudents] = useState<Student[]>([]);
  const [enrollLoading, setEnrollLoading] = useState(false);

  // Fetch teachers
  useEffect(() => {
    getUsers('TEACHER').then(setTeachers).catch(console.error);
  }, []);

  // Fetch classes
  useEffect(() => {
    async function fetchClasses() {
      try {
        setLoading(true);
        const result = await getClasses({
          search: search || undefined,
          is_active: true,
          page,
          page_size: pageSize,
        });
        setClasses(result.items);
        setTotalPages(result.total_pages);
        setTotal(result.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load classes');
      } finally {
        setLoading(false);
      }
    }
    
    const debounce = setTimeout(fetchClasses, 300);
    return () => clearTimeout(debounce);
  }, [search, page]);

  const handleOpenModal = (cls?: Class) => {
    if (cls) {
      setEditingClass(cls);
      setFormData({
        class_code: cls.class_code,
        name: cls.name,
        subject: cls.subject || '',
        description: cls.description || '',
        room: cls.room || '',
        teacher_id: cls.teacher_id || '',
        max_students: cls.max_students,
      });
    } else {
      setEditingClass(null);
      setFormData(initialFormData);
    }
    setFormErrors({});
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingClass(null);
    setFormData(initialFormData);
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    const errors: Partial<ClassFormData> = {};
    if (!formData.class_code.trim()) errors.class_code = 'Class code is required';
    if (!formData.name.trim()) errors.name = 'Class name is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setError(null);

      if (editingClass) {
        const updateData: ClassUpdate = {
          name: formData.name,
          subject: formData.subject || undefined,
          description: formData.description || undefined,
          room: formData.room || undefined,
          teacher_id: formData.teacher_id || undefined,
          max_students: formData.max_students,
        };
        await updateClass(editingClass.id, updateData);
        setSuccess('Class updated successfully');
      } else {
        const createData: ClassCreate = {
          class_code: formData.class_code,
          name: formData.name,
          subject: formData.subject || undefined,
          description: formData.description || undefined,
          room: formData.room || undefined,
          teacher_id: formData.teacher_id || undefined,
          max_students: formData.max_students,
        };
        await createClass(createData);
        setSuccess('Class created successfully');
      }

      handleCloseModal();
      const result = await getClasses({ page, page_size: pageSize, is_active: true });
      setClasses(result.items);
      setTotalPages(result.total_pages);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save class');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cls: Class) => {
    if (!window.confirm(`Are you sure you want to delete ${cls.name}?`)) {
      return;
    }

    try {
      await deleteClass(cls.id);
      setSuccess('Class deleted successfully');
      const result = await getClasses({ page, page_size: pageSize, is_active: true });
      setClasses(result.items);
      setTotalPages(result.total_pages);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete class');
    }
  };

  // Enrollment management
  const handleOpenEnrollModal = async (cls: Class) => {
    setSelectedClass(cls);
    setEnrollLoading(true);
    setShowEnrollModal(true);

    try {
      const [enrolled, allStudents] = await Promise.all([
        getClassStudents(cls.id),
        getStudents({ status: 'ACTIVE', page_size: 100 }),
      ]);

      setEnrolledStudents(enrolled);
      
      // Filter out already enrolled students
      const enrolledIds = new Set(enrolled.map((e) => e.student_id));
      setAvailableStudents(allStudents.items.filter((s) => !enrolledIds.has(s.id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load enrollment data');
    } finally {
      setEnrollLoading(false);
    }
  };

  const handleCloseEnrollModal = () => {
    setShowEnrollModal(false);
    setSelectedClass(null);
    setEnrolledStudents([]);
    setAvailableStudents([]);
  };

  const handleEnrollStudent = async (studentId: string) => {
    if (!selectedClass) return;

    try {
      await enrollStudent(selectedClass.id, studentId);
      
      // Refresh enrollment list
      const [enrolled, allStudents] = await Promise.all([
        getClassStudents(selectedClass.id),
        getStudents({ status: 'ACTIVE', page_size: 100 }),
      ]);

      setEnrolledStudents(enrolled);
      const enrolledIds = new Set(enrolled.map((e) => e.student_id));
      setAvailableStudents(allStudents.items.filter((s) => !enrolledIds.has(s.id)));

      // Update class list to reflect new enrolled count
      const result = await getClasses({ page, page_size: pageSize, is_active: true });
      setClasses(result.items);

      setSuccess('Student enrolled successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enroll student');
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!selectedClass) return;

    try {
      await removeStudentFromClass(selectedClass.id, studentId);
      
      // Refresh enrollment list
      const [enrolled, allStudents] = await Promise.all([
        getClassStudents(selectedClass.id),
        getStudents({ status: 'ACTIVE', page_size: 100 }),
      ]);

      setEnrolledStudents(enrolled);
      const enrolledIds = new Set(enrolled.map((e) => e.student_id));
      setAvailableStudents(allStudents.items.filter((s) => !enrolledIds.has(s.id)));

      // Update class list
      const result = await getClasses({ page, page_size: pageSize, is_active: true });
      setClasses(result.items);

      setSuccess('Student removed from class');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove student');
    }
  };

  // Clear success message after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage classes and student enrollments</p>
      </div>
      <div className="page-content">
        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        {/* Filters Bar */}
        <div className="filters-bar">
          <div className="search-input-container">
            <Search className="search-icon" size={18} />
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search classes..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={18} />
            Add Class
          </button>
        </div>

        {/* Classes Table */}
        <div className="card">
          <div className="table-container">
            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner" />
                <p className="loading-text">Loading classes...</p>
              </div>
            ) : classes.length === 0 ? (
              <div className="empty-state">
                <BookOpen className="empty-state-icon" />
                <h3 className="empty-state-title">No classes found</h3>
                <p className="empty-state-text">
                  {search ? 'Try adjusting your search' : 'Get started by adding your first class'}
                </p>
                {!search && (
                  <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} />
                    Add Class
                  </button>
                )}
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Class Code</th>
                    <th>Name</th>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th>Room</th>
                    <th>Enrolled</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((cls) => (
                    <tr key={cls.id}>
                      <td>
                        <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {cls.class_code}
                        </span>
                      </td>
                      <td>{cls.name}</td>
                      <td>{cls.subject || '-'}</td>
                      <td>{cls.teacher_name || '-'}</td>
                      <td>{cls.room || '-'}</td>
                      <td>
                        <span style={{ 
                          color: cls.enrolled_count >= cls.max_students 
                            ? 'var(--color-error-600)' 
                            : 'var(--color-gray-700)' 
                        }}>
                          {cls.enrolled_count}/{cls.max_students}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleOpenEnrollModal(cls)}
                            title="Manage Enrollments"
                          >
                            <Users size={16} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleOpenModal(cls)}
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDelete(cls)}
                            title="Delete"
                            style={{ color: 'var(--color-error-600)' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} classes
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft size={18} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                      onClick={() => setPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Class Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={handleCloseModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">
                  {editingClass ? 'Edit Class' : 'Add New Class'}
                </h2>
                <button className="modal-close" onClick={handleCloseModal}>
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Class Code *</label>
                      <input
                        type="text"
                        className={`form-input ${formErrors.class_code ? 'error' : ''}`}
                        value={formData.class_code}
                        onChange={(e) => setFormData({ ...formData, class_code: e.target.value })}
                        disabled={!!editingClass}
                        placeholder="e.g., MATH101"
                      />
                      {formErrors.class_code && (
                        <p className="form-error">{formErrors.class_code}</p>
                      )}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Class Name *</label>
                      <input
                        type="text"
                        className={`form-input ${formErrors.name ? 'error' : ''}`}
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g., Mathematics 101"
                      />
                      {formErrors.name && (
                        <p className="form-error">{formErrors.name}</p>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Subject</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        placeholder="e.g., Mathematics"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Room</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.room}
                        onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                        placeholder="e.g., Room 201"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Class description..."
                      rows={3}
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Teacher</label>
                      <select
                        className="form-select"
                        value={formData.teacher_id}
                        onChange={(e) => setFormData({ ...formData, teacher_id: e.target.value })}
                      >
                        <option value="">Select a teacher</option>
                        {teachers.map((teacher) => (
                          <option key={teacher.id} value={teacher.id}>
                            {teacher.first_name} {teacher.last_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Max Students</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.max_students}
                        onChange={(e) => setFormData({ ...formData, max_students: parseInt(e.target.value) || 30 })}
                        min={1}
                        max={100}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : editingClass ? 'Update Class' : 'Add Class'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Enrollment Modal */}
        {showEnrollModal && selectedClass && (
          <div className="modal-overlay" onClick={handleCloseEnrollModal}>
            <div className="modal" style={{ maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">
                  Manage Enrollments - {selectedClass.name}
                </h2>
                <button className="modal-close" onClick={handleCloseEnrollModal}>
                  <X size={20} />
                </button>
              </div>
              <div className="modal-body">
                {enrollLoading ? (
                  <div className="loading-container">
                    <div className="loading-spinner" />
                    <p className="loading-text">Loading enrollment data...</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-6)' }}>
                    {/* Enrolled Students */}
                    <div>
                      <h3 style={{ marginBottom: 'var(--spacing-4)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)' }}>
                        Enrolled Students ({enrolledStudents.length})
                      </h3>
                      <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid var(--color-gray-200)', borderRadius: 'var(--radius-lg)' }}>
                        {enrolledStudents.length === 0 ? (
                          <div style={{ padding: 'var(--spacing-6)', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                            No students enrolled
                          </div>
                        ) : (
                          enrolledStudents.map((student) => (
                            <div
                              key={student.student_id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: 'var(--spacing-3) var(--spacing-4)',
                                borderBottom: '1px solid var(--color-gray-100)',
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                  {student.first_name} {student.last_name}
                                </div>
                                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                                  {student.student_code}
                                </div>
                              </div>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleRemoveStudent(student.student_id)}
                                title="Remove from class"
                                style={{ color: 'var(--color-error-600)' }}
                              >
                                <UserMinus size={16} />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Available Students */}
                    <div>
                      <h3 style={{ marginBottom: 'var(--spacing-4)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)' }}>
                        Available Students ({availableStudents.length})
                      </h3>
                      <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid var(--color-gray-200)', borderRadius: 'var(--radius-lg)' }}>
                        {availableStudents.length === 0 ? (
                          <div style={{ padding: 'var(--spacing-6)', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                            All students are enrolled
                          </div>
                        ) : (
                          availableStudents.map((student) => (
                            <div
                              key={student.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: 'var(--spacing-3) var(--spacing-4)',
                                borderBottom: '1px solid var(--color-gray-100)',
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                  {student.first_name} {student.last_name}
                                </div>
                                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                                  {student.student_id} • {student.grade || 'No grade'}
                                </div>
                              </div>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleEnrollStudent(student.id)}
                                title="Enroll in class"
                                style={{ color: 'var(--color-success-600)' }}
                              >
                                <UserPlus size={16} />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={handleCloseEnrollModal}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default Classes;
