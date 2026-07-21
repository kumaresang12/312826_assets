import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  BookOpen,
  Users,
  AlertCircle,
  CheckCircle,
  UserPlus,
  UserMinus,
} from 'lucide-react';
import {
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getTeachers,
  getClassStudents,
  getStudents,
  enrollStudent,
  removeStudentFromClass,
} from '../api-client';
import { ClassWithTeacher, ClassCreate, ClassUpdate, Teacher, Student } from '../types';

export default function ClassList() {
  const [classes, setClasses] = useState<ClassWithTeacher[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassWithTeacher | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formData, setFormData] = useState<ClassCreate>({
    class_code: '',
    name: '',
    subject: '',
    room: '',
    max_students: 30,
    teacher_id: '',
  });

  // Enrollment management
  const [showEnrollmentModal, setShowEnrollmentModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassWithTeacher | null>(null);
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [enrollmentLoading, setEnrollmentLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [classesData, teachersData] = await Promise.all([
        getClasses(),
        getTeachers(),
      ]);
      setClasses(classesData);
      setTeachers(teachersData);
    } catch (error) {
      console.error('Failed to load data:', error);
      setMessage({ type: 'error', text: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  }

  function openAddModal() {
    setEditingClass(null);
    setFormData({
      class_code: '',
      name: '',
      subject: '',
      room: '',
      max_students: 30,
      teacher_id: '',
    });
    setShowModal(true);
  }

  function openEditModal(cls: ClassWithTeacher) {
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
    setMessage(null);

    try {
      if (editingClass) {
        const updateData: ClassUpdate = {
          class_code: formData.class_code,
          name: formData.name,
          subject: formData.subject || undefined,
          room: formData.room || undefined,
          max_students: formData.max_students,
          teacher_id: formData.teacher_id || undefined,
        };
        await updateClass(editingClass.id, updateData);
        setMessage({ type: 'success', text: 'Class updated successfully' });
      } else {
        await createClass(formData);
        setMessage({ type: 'success', text: 'Class created successfully' });
      }
      setShowModal(false);
      loadData();
    } catch (error) {
      console.error('Failed to save class:', error);
      setMessage({ type: 'error', text: 'Failed to save class. Please try again.' });
    }
  }

  async function handleDelete(cls: ClassWithTeacher) {
    if (!window.confirm(`Are you sure you want to delete ${cls.name}?`)) {
      return;
    }

    try {
      await deleteClass(cls.id);
      setMessage({ type: 'success', text: 'Class deleted successfully' });
      loadData();
    } catch (error) {
      console.error('Failed to delete class:', error);
      setMessage({ type: 'error', text: 'Failed to delete class' });
    }
  }

  async function openEnrollmentModal(cls: ClassWithTeacher) {
    setSelectedClass(cls);
    setEnrollmentLoading(true);
    setShowEnrollmentModal(true);

    try {
      const [enrolled, allStudentsData] = await Promise.all([
        getClassStudents(cls.id),
        getStudents({ status: 'ACTIVE' }),
      ]);
      setClassStudents(enrolled);
      setAllStudents(allStudentsData);
    } catch (error) {
      console.error('Failed to load enrollment data:', error);
      setMessage({ type: 'error', text: 'Failed to load enrollment data' });
    } finally {
      setEnrollmentLoading(false);
    }
  }

  async function handleEnroll(studentId: string) {
    if (!selectedClass) return;

    try {
      await enrollStudent(selectedClass.id, {
        student_id: studentId,
        class_id: selectedClass.id,
      });
      const enrolled = await getClassStudents(selectedClass.id);
      setClassStudents(enrolled);
      setMessage({ type: 'success', text: 'Student enrolled successfully' });
    } catch (error) {
      console.error('Failed to enroll student:', error);
      setMessage({ type: 'error', text: 'Failed to enroll student' });
    }
  }

  async function handleUnenroll(studentId: string) {
    if (!selectedClass) return;

    try {
      await removeStudentFromClass(selectedClass.id, studentId);
      const enrolled = await getClassStudents(selectedClass.id);
      setClassStudents(enrolled);
      setMessage({ type: 'success', text: 'Student removed from class' });
    } catch (error) {
      console.error('Failed to remove student:', error);
      setMessage({ type: 'error', text: 'Failed to remove student' });
    }
  }

  // Filter classes based on search
  const filteredClasses = classes.filter((cls) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      cls.name.toLowerCase().includes(searchLower) ||
      cls.class_code.toLowerCase().includes(searchLower) ||
      (cls.subject && cls.subject.toLowerCase().includes(searchLower)) ||
      (cls.teacher && `${cls.teacher.first_name} ${cls.teacher.last_name}`.toLowerCase().includes(searchLower))
    );
  });

  // Get non-enrolled students for enrollment
  const enrolledStudentIds = new Set(classStudents.map((s) => s.id));
  const availableStudents = allStudents.filter((s) => !enrolledStudentIds.has(s.id));

  return (
    <div>
      {/* Message Alert */}
      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.type === 'success' ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          {message.text}
        </div>
      )}

      {/* Filters and Actions */}
      <div className="card mb-6">
        <div className="card-body">
          <div className="flex items-center justify-between gap-4">
            <div className="search-container" style={{ minWidth: '300px' }}>
              <Search className="search-icon" />
              <input
                type="text"
                className="form-input search-input"
                placeholder="Search classes by name, code, subject..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="btn btn-primary" onClick={openAddModal}>
              <Plus size={18} />
              Add Class
            </button>
          </div>
        </div>
      </div>

      {/* Classes Grid */}
      {loading ? (
        <div className="loading-spinner">
          <div className="spinner"></div>
        </div>
      ) : filteredClasses.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <BookOpen className="empty-state-icon" />
              <div className="empty-state-title">No classes found</div>
              <div className="empty-state-text">
                {searchQuery ? 'Try adjusting your search' : 'Add your first class to get started'}
              </div>
              {!searchQuery && (
                <button className="btn btn-primary" onClick={openAddModal}>
                  <Plus size={18} />
                  Add Class
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: 'var(--spacing-6)',
          }}
        >
          {filteredClasses.map((cls) => (
            <div key={cls.id} className="card">
              <div className="card-body">
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`badge ${cls.is_active ? 'badge-active' : 'badge-inactive'}`}
                  >
                    {cls.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <span className="text-sm text-gray-500">{cls.class_code}</span>
                </div>

                <h3
                  style={{
                    fontSize: 'var(--font-size-lg)',
                    fontWeight: 'var(--font-weight-semibold)',
                    marginBottom: 'var(--spacing-2)',
                  }}
                >
                  {cls.name}
                </h3>

                <p className="text-sm text-gray-500 mb-4">
                  {cls.subject || 'No subject specified'}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                  <div className="flex items-center gap-2 text-sm">
                    <Users size={16} style={{ color: 'var(--color-gray-400)' }} />
                    <span>
                      {cls.teacher
                        ? `${cls.teacher.first_name} ${cls.teacher.last_name}`
                        : 'No teacher assigned'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <BookOpen size={16} style={{ color: 'var(--color-gray-400)' }} />
                    <span>{cls.room || 'No room assigned'}</span>
                  </div>
                </div>

                <div
                  className="flex items-center justify-between mt-4 pt-4"
                  style={{ borderTop: '1px solid var(--color-gray-100)' }}
                >
                  <div className="flex items-center gap-2">
                    <button
                      className="btn btn-sm btn-icon btn-secondary"
                      onClick={() => openEditModal(cls)}
                      title="Edit"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      className="btn btn-sm btn-icon btn-secondary"
                      onClick={() => openEnrollmentModal(cls)}
                      title="Manage Students"
                    >
                      <UserPlus size={16} />
                    </button>
                    <button
                      className="btn btn-sm btn-icon btn-secondary"
                      onClick={() => handleDelete(cls)}
                      title="Delete"
                      style={{ color: 'var(--color-error-600)' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <Link
                    to={`/attendance?class=${cls.id}`}
                    className="btn btn-sm btn-primary"
                  >
                    Mark Attendance
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingClass ? 'Edit Class' : 'Add New Class'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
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
                      className="form-input"
                      value={formData.class_code}
                      onChange={(e) =>
                        setFormData({ ...formData, class_code: e.target.value })
                      }
                      placeholder="e.g., MATH101"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Students</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.max_students}
                      onChange={(e) =>
                        setFormData({ ...formData, max_students: parseInt(e.target.value) || 30 })
                      }
                      min="1"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Class Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g., Algebra I"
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
                      placeholder="e.g., Mathematics"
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
                      placeholder="e.g., Room 201"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Teacher</label>
                  <select
                    className="form-select"
                    value={formData.teacher_id}
                    onChange={(e) =>
                      setFormData({ ...formData, teacher_id: e.target.value })
                    }
                  >
                    <option value="">Select a teacher...</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.first_name} {teacher.last_name} - {teacher.department || 'No dept'}
                      </option>
                    ))}
                  </select>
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
                <button type="submit" className="btn btn-primary">
                  {editingClass ? 'Update Class' : 'Add Class'}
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
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: '500px', overflowY: 'auto' }}>
              {enrollmentLoading ? (
                <div className="loading-spinner">
                  <div className="spinner"></div>
                </div>
              ) : (
                <>
                  {/* Enrolled Students */}
                  <div style={{ marginBottom: 'var(--spacing-6)' }}>
                    <h4
                      style={{
                        fontSize: 'var(--font-size-base)',
                        fontWeight: 'var(--font-weight-semibold)',
                        marginBottom: 'var(--spacing-3)',
                      }}
                    >
                      Enrolled Students ({classStudents.length})
                    </h4>
                    {classStudents.length === 0 ? (
                      <p className="text-sm text-gray-500">No students enrolled yet.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                        {classStudents.map((student) => (
                          <div
                            key={student.id}
                            className="flex items-center justify-between"
                            style={{
                              padding: 'var(--spacing-3)',
                              backgroundColor: 'var(--color-gray-50)',
                              borderRadius: 'var(--radius-lg)',
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <div className="avatar avatar-sm">
                                {student.first_name[0]}
                                {student.last_name[0]}
                              </div>
                              <div>
                                <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                  {student.first_name} {student.last_name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {student.student_id} • Grade {student.grade || 'N/A'}
                                </div>
                              </div>
                            </div>
                            <button
                              className="btn btn-sm btn-icon btn-secondary"
                              onClick={() => handleUnenroll(student.id)}
                              title="Remove from class"
                              style={{ color: 'var(--color-error-600)' }}
                            >
                              <UserMinus size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Available Students */}
                  <div>
                    <h4
                      style={{
                        fontSize: 'var(--font-size-base)',
                        fontWeight: 'var(--font-weight-semibold)',
                        marginBottom: 'var(--spacing-3)',
                      }}
                    >
                      Available Students ({availableStudents.length})
                    </h4>
                    {availableStudents.length === 0 ? (
                      <p className="text-sm text-gray-500">All students are already enrolled.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                        {availableStudents.map((student) => (
                          <div
                            key={student.id}
                            className="flex items-center justify-between"
                            style={{
                              padding: 'var(--spacing-3)',
                              backgroundColor: 'var(--color-gray-50)',
                              borderRadius: 'var(--radius-lg)',
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <div className="avatar avatar-sm">
                                {student.first_name[0]}
                                {student.last_name[0]}
                              </div>
                              <div>
                                <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                  {student.first_name} {student.last_name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {student.student_id} • Grade {student.grade || 'N/A'}
                                </div>
                              </div>
                            </div>
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => handleEnroll(student.id)}
                            >
                              <UserPlus size={16} />
                              Enroll
                            </button>
                          </div>
                        ))}
                      </div>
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
