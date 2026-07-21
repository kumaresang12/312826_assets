import { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  BookOpen,
  Users,
} from 'lucide-react';
import {
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getUsers,
  getClassStudents,
} from '../api-client';
import type { ClassModel, ClassCreate, ClassUpdate, User, Student } from '../types';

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

const PAGE_SIZE = 10;

export default function ClassList() {
  const [classes, setClasses] = useState<ClassModel[]>([]);
  const [filteredClasses, setFilteredClasses] = useState<ClassModel[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<boolean | ''>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassModel | null>(null);
  const [formData, setFormData] = useState<ClassFormData>(initialFormData);
  const [saving, setSaving] = useState(false);
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassModel | null>(null);
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    let filtered = classes;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.class_code.toLowerCase().includes(query) ||
          (c.subject && c.subject.toLowerCase().includes(query))
      );
    }

    if (statusFilter !== '') {
      filtered = filtered.filter((c) => c.is_active === statusFilter);
    }

    setFilteredClasses(filtered);
    setCurrentPage(1);
  }, [classes, searchQuery, statusFilter]);

  async function fetchData() {
    try {
      setLoading(true);
      const [classesData, teachersData] = await Promise.all([
        getClasses(),
        getUsers('TEACHER'),
      ]);
      setClasses(classesData);
      setTeachers(teachersData);
    } catch (err) {
      setError('Failed to load classes');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const totalPages = Math.ceil(filteredClasses.length / PAGE_SIZE);
  const paginatedClasses = filteredClasses.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function getTeacherName(teacherId: string | null): string {
    if (!teacherId) return '—';
    const teacher = teachers.find((t) => t.id === teacherId);
    return teacher ? `${teacher.first_name} ${teacher.last_name}` : '—';
  }

  function openCreateModal() {
    setEditingClass(null);
    setFormData(initialFormData);
    setShowModal(true);
  }

  function openEditModal(classItem: ClassModel) {
    setEditingClass(classItem);
    setFormData({
      class_code: classItem.class_code,
      name: classItem.name,
      subject: classItem.subject || '',
      description: classItem.description || '',
      room: classItem.room || '',
      teacher_id: classItem.teacher_id || '',
      max_students: classItem.max_students,
    });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingClass(null);
    setFormData(initialFormData);
  }

  async function openStudentsModal(classItem: ClassModel) {
    setSelectedClass(classItem);
    setShowStudentsModal(true);
    setLoadingStudents(true);
    try {
      const students = await getClassStudents(classItem.id);
      setClassStudents(students);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStudents(false);
    }
  }

  function closeStudentsModal() {
    setShowStudentsModal(false);
    setSelectedClass(null);
    setClassStudents([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);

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
      }

      closeModal();
      fetchData();
    } catch (err) {
      console.error(err);
      setError('Failed to save class');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(classItem: ClassModel) {
    if (!confirm(`Are you sure you want to delete ${classItem.name}?`)) {
      return;
    }

    try {
      await deleteClass(classItem.id);
      fetchData();
    } catch (err) {
      console.error(err);
      setError('Failed to delete class');
    }
  }

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-skeleton" style={{ height: '48px', marginBottom: '24px' }} />
        <div className="loading-skeleton" style={{ height: '400px' }} />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage courses and class schedules</p>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 'var(--spacing-4)' }}>
            <AlertTriangle className="alert-icon" />
            <div className="alert-content">
              <div className="alert-description">{error}</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setError(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        <div className="toolbar">
          <div className="toolbar-left">
            <div className="search-input-wrapper">
              <Search />
              <input
                type="text"
                className="form-input search-input"
                placeholder="Search classes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '280px' }}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Status:</label>
              <select
                className="form-select"
                value={statusFilter === '' ? '' : statusFilter ? 'true' : 'false'}
                onChange={(e) => {
                  if (e.target.value === '') {
                    setStatusFilter('');
                  } else {
                    setStatusFilter(e.target.value === 'true');
                  }
                }}
                style={{ width: '140px' }}
              >
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>

          <div className="toolbar-right">
            <button className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={18} />
              Add Class
            </button>
          </div>
        </div>

        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Subject</th>
                  <th>Room</th>
                  <th>Teacher</th>
                  <th>Status</th>
                  <th style={{ width: '140px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedClasses.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">
                        <BookOpen className="empty-state-icon" />
                        <h3 className="empty-state-title">No classes found</h3>
                        <p className="empty-state-description">
                          {searchQuery || statusFilter !== ''
                            ? 'Try adjusting your filters'
                            : 'Get started by adding your first class'}
                        </p>
                        {!searchQuery && statusFilter === '' && (
                          <button className="btn btn-primary" onClick={openCreateModal}>
                            <Plus size={18} />
                            Add Class
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedClasses.map((classItem) => (
                    <tr key={classItem.id}>
                      <td className="font-medium">{classItem.class_code}</td>
                      <td>{classItem.name}</td>
                      <td className="text-secondary">{classItem.subject || '—'}</td>
                      <td className="text-secondary">{classItem.room || '—'}</td>
                      <td>{getTeacherName(classItem.teacher_id)}</td>
                      <td>
                        <span className={`badge badge-${classItem.is_active ? 'active' : 'inactive'}`}>
                          {classItem.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openStudentsModal(classItem)}
                            title="View Students"
                          >
                            <Users size={16} />
                          </button>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openEditModal(classItem)}
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => handleDelete(classItem)}
                            title="Delete"
                            style={{ color: 'var(--color-error-500)' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {(currentPage - 1) * PAGE_SIZE + 1} to{' '}
                {Math.min(currentPage * PAGE_SIZE, filteredClasses.length)} of{' '}
                {filteredClasses.length} classes
              </div>
              <div className="pagination-buttons">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => p - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (page) =>
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1
                  )
                  .map((page, index, array) => (
                    <span key={page}>
                      {index > 0 && array[index - 1] !== page - 1 && (
                        <span style={{ padding: '0 8px' }}>...</span>
                      )}
                      <button
                        className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    </span>
                  ))}
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => p + 1)}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingClass ? 'Edit Class' : 'Add New Class'}
              </h3>
              <button className="modal-close" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)' }}>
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
                      disabled={!!editingClass}
                      placeholder="e.g., MATH101"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      placeholder="e.g., Mathematics 101"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)' }}>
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
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Enter class description..."
                    rows={3}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--spacing-4)' }}>
                  <div className="form-group">
                    <label className="form-label">Teacher</label>
                    <select
                      className="form-select"
                      value={formData.teacher_id}
                      onChange={(e) =>
                        setFormData({ ...formData, teacher_id: e.target.value })
                      }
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
                      onChange={(e) =>
                        setFormData({ ...formData, max_students: parseInt(e.target.value) || 30 })
                      }
                      min={1}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingClass ? 'Update Class' : 'Add Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Students Modal */}
      {showStudentsModal && selectedClass && (
        <div className="modal-overlay" onClick={closeStudentsModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Students in {selectedClass.name}</h3>
              <button className="modal-close" onClick={closeStudentsModal}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              {loadingStudents ? (
                <div className="loading-skeleton" style={{ height: '200px' }} />
              ) : classStudents.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--spacing-4)' }}>
                  <Users className="empty-state-icon" />
                  <p className="text-secondary">No students enrolled in this class</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student ID</th>
                        <th>Name</th>
                        <th>Grade</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map((student) => (
                        <tr key={student.id}>
                          <td className="font-medium">{student.student_id}</td>
                          <td>
                            {student.first_name} {student.last_name}
                          </td>
                          <td>{student.grade || '—'}</td>
                          <td>
                            <span className={`badge badge-${student.status.toLowerCase()}`}>
                              {student.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeStudentsModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
