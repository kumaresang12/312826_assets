import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Users, UserPlus, UserMinus, GraduationCap } from 'lucide-react';
import {
  getClasses,
  getClassDetails,
  createClass,
  updateClass,
  deleteClass,
  getTeachers,
  assignTeacherToClass,
  removeTeacherFromClass,
} from '../api-client';
import { Modal } from '../components/Modal';
import type { Class, ClassCreate, ClassUpdate, ClassWithStudents, User } from '../types';

export function ClassesPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [formData, setFormData] = useState<ClassCreate>({
    name: '',
    grade: '',
    section: '',
    academic_year: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Details modal
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassWithStudents | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Assign teacher modal
  const [assignTeacherModalOpen, setAssignTeacherModalOpen] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const classesData = await getClasses();
      setClasses(classesData);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const teachersData = await getTeachers();
      setTeachers(teachersData);
    } catch (error) {
      console.error('Failed to fetch teachers:', error);
    }
  };

  useEffect(() => {
    fetchClasses();
    fetchTeachers();
  }, []);

  const handleOpenModal = (cls?: Class) => {
    if (cls) {
      setEditingClass(cls);
      setFormData({
        name: cls.name,
        grade: cls.grade || '',
        section: cls.section || '',
        academic_year: cls.academic_year,
      });
    } else {
      setEditingClass(null);
      setFormData({
        name: '',
        grade: '',
        section: '',
        academic_year: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
      });
    }
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingClass(null);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (editingClass) {
        const updateData: ClassUpdate = {
          name: formData.name,
          grade: formData.grade || undefined,
          section: formData.section || undefined,
          academic_year: formData.academic_year,
        };
        await updateClass(editingClass.id, updateData);
      } else {
        await createClass(formData);
      }
      handleCloseModal();
      fetchClasses();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cls: Class) => {
    if (!confirm(`Are you sure you want to delete ${cls.name}?`)) {
      return;
    }

    try {
      await deleteClass(cls.id);
      fetchClasses();
    } catch (error) {
      console.error('Failed to delete class:', error);
    }
  };

  const handleViewDetails = async (cls: Class) => {
    setLoadingDetails(true);
    setDetailsModalOpen(true);

    try {
      const details = await getClassDetails(cls.id);
      setSelectedClass(details);
    } catch (error) {
      console.error('Failed to fetch class details:', error);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleCloseDetailsModal = () => {
    setDetailsModalOpen(false);
    setSelectedClass(null);
  };

  const handleOpenAssignTeacher = () => {
    setSelectedTeacherId('');
    setAssignTeacherModalOpen(true);
  };

  const handleAssignTeacher = async () => {
    if (!selectedClass || !selectedTeacherId) return;

    try {
      await assignTeacherToClass(selectedClass.id, {
        user_id: selectedTeacherId,
        class_id: selectedClass.id,
      });
      // Refresh class details
      const details = await getClassDetails(selectedClass.id);
      setSelectedClass(details);
      setAssignTeacherModalOpen(false);
    } catch (error) {
      console.error('Failed to assign teacher:', error);
    }
  };

  const handleRemoveTeacher = async (teacherId: string) => {
    if (!selectedClass) return;
    if (!confirm('Are you sure you want to remove this teacher from the class?')) return;

    try {
      await removeTeacherFromClass(selectedClass.id, teacherId);
      // Refresh class details
      const details = await getClassDetails(selectedClass.id);
      setSelectedClass(details);
    } catch (error) {
      console.error('Failed to remove teacher:', error);
    }
  };

  const availableTeachers = teachers.filter(
    (teacher) => !selectedClass?.teachers.some((t) => t.id === teacher.id)
  );

  return (
    <div>
      {/* Header */}
      <div className="search-bar">
        <h2 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>
          Manage Classes
        </h2>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={16} />
          Add Class
        </button>
      </div>

      {/* Classes Grid */}
      {loading ? (
        <div className="empty-state">
          <p>Loading classes...</p>
        </div>
      ) : classes.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <GraduationCap className="empty-state-icon" />
            <h3 className="empty-state-title">No classes found</h3>
            <p className="empty-state-description">Get started by creating your first class.</p>
            <button className="btn btn-primary" onClick={() => handleOpenModal()}>
              <Plus size={16} />
              Add Class
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: 'var(--space-6)',
          }}
        >
          {classes.map((cls) => (
            <div key={cls.id} className="card">
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-4)' }}>
                  <div>
                    <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-1)' }}>
                      {cls.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {cls.grade && `Grade ${cls.grade}`}
                      {cls.grade && cls.section && ' - '}
                      {cls.section && `Section ${cls.section}`}
                    </p>
                  </div>
                  <span className={`badge ${cls.is_active ? 'badge-success' : 'badge-gray'}`}>
                    {cls.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <p className="text-sm text-gray-500">
                    Academic Year: {cls.academic_year}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleViewDetails(cls)}>
                    <Users size={14} />
                    View Details
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleOpenModal(cls)}>
                    <Edit2 size={14} />
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDelete(cls)}
                    style={{ color: 'var(--color-error-600)' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Class Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingClass ? 'Edit Class' : 'Add New Class'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={handleCloseModal}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving...' : editingClass ? 'Update Class' : 'Add Class'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          {formError && <div className="alert alert-error">{formError}</div>}

          <div className="form-group">
            <label className="form-label" htmlFor="name">
              Class Name *
            </label>
            <input
              type="text"
              id="name"
              className="form-input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Class 10-A"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="grade">
                Grade
              </label>
              <input
                type="text"
                id="grade"
                className="form-input"
                value={formData.grade}
                onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                placeholder="e.g., 10"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="section">
                Section
              </label>
              <input
                type="text"
                id="section"
                className="form-input"
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                placeholder="e.g., A"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="academic_year">
              Academic Year *
            </label>
            <input
              type="text"
              id="academic_year"
              className="form-input"
              value={formData.academic_year}
              onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
              placeholder="e.g., 2024-2025"
              required
            />
          </div>
        </form>
      </Modal>

      {/* Class Details Modal */}
      <Modal
        isOpen={detailsModalOpen}
        onClose={handleCloseDetailsModal}
        title={selectedClass?.name || 'Class Details'}
        footer={
          <button className="btn btn-secondary" onClick={handleCloseDetailsModal}>
            Close
          </button>
        }
      >
        {loadingDetails ? (
          <p>Loading...</p>
        ) : selectedClass ? (
          <div>
            {/* Teachers Section */}
            <div style={{ marginBottom: 'var(--space-6)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                <h4 style={{ fontWeight: 'var(--font-weight-semibold)' }}>Teachers ({selectedClass.teachers.length})</h4>
                <button className="btn btn-sm btn-secondary" onClick={handleOpenAssignTeacher}>
                  <UserPlus size={14} />
                  Assign Teacher
                </button>
              </div>
              {selectedClass.teachers.length === 0 ? (
                <p className="text-sm text-gray-500">No teachers assigned</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  {selectedClass.teachers.map((teacher) => (
                    <div
                      key={teacher.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: 'var(--space-3)',
                        background: 'var(--color-gray-50)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <div>
                        <p className="font-medium">{teacher.name}</p>
                        <p className="text-sm text-gray-500">{teacher.email}</p>
                      </div>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleRemoveTeacher(teacher.id)}
                        style={{ color: 'var(--color-error-600)' }}
                      >
                        <UserMinus size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Students Section */}
            <div>
              <h4 style={{ fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-3)' }}>
                Students ({selectedClass.students.length})
              </h4>
              {selectedClass.students.length === 0 ? (
                <p className="text-sm text-gray-500">No students enrolled</p>
              ) : (
                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedClass.students.map((student) => (
                        <tr key={student.id}>
                          <td>{student.student_id}</td>
                          <td>{student.first_name} {student.last_name}</td>
                          <td>{student.email || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Assign Teacher Modal */}
      <Modal
        isOpen={assignTeacherModalOpen}
        onClose={() => setAssignTeacherModalOpen(false)}
        title="Assign Teacher"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setAssignTeacherModalOpen(false)}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleAssignTeacher}
              disabled={!selectedTeacherId}
            >
              Assign
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label" htmlFor="teacher_select">
            Select Teacher
          </label>
          <select
            id="teacher_select"
            className="form-select"
            value={selectedTeacherId}
            onChange={(e) => setSelectedTeacherId(e.target.value)}
          >
            <option value="">Choose a teacher...</option>
            {availableTeachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name} ({teacher.email})
              </option>
            ))}
          </select>
          {availableTeachers.length === 0 && (
            <p className="text-sm text-gray-500 mt-2">
              All teachers are already assigned to this class.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
