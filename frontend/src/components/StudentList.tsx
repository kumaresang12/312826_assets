/**
 * StudentList Page - Manage student roster
 */

import { useState, useEffect, useCallback } from 'react';
import { Users, Plus, Pencil, Trash2, X, CheckCircle, AlertCircle } from 'lucide-react';
import type { Student, StudentCreate, StudentUpdate } from '../types';
import { getStudents, createStudent, updateStudent, deleteStudent } from '../api-client';

interface StudentFormData {
  first_name: string;
  last_name: string;
  email: string;
  student_id: string;
}

interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

const initialFormData: StudentFormData = {
  first_name: '',
  last_name: '',
  email: '',
  student_id: '',
};

export default function StudentList() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<StudentFormData>(initialFormData);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<Student | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const fetchStudents = useCallback(async () => {
    try {
      const response = await getStudents();
      if (response.success && response.data) {
        setStudents(response.data);
      }
    } catch (error) {
      showToast('error', 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const openAddModal = () => {
    setEditingStudent(null);
    setFormData(initialFormData);
    setFormErrors({});
    setShowModal(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email || '',
      student_id: student.student_id,
    });
    setFormErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingStudent(null);
    setFormData(initialFormData);
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.first_name.trim()) {
      errors.first_name = 'First Name is required';
    } else if (formData.first_name.length > 100) {
      errors.first_name = 'First Name must be 100 characters or less';
    }
    
    if (!formData.last_name.trim()) {
      errors.last_name = 'Last Name is required';
    } else if (formData.last_name.length > 100) {
      errors.last_name = 'Last Name must be 100 characters or less';
    }
    
    if (!editingStudent && !formData.student_id.trim()) {
      errors.student_id = 'Student ID is required';
    } else if (!editingStudent && !/^[a-zA-Z0-9_-]+$/.test(formData.student_id)) {
      errors.student_id = 'Student ID can only contain letters, numbers, hyphens, and underscores';
    }
    
    if (formData.email && !formData.email.includes('@')) {
      errors.email = 'Please enter a valid email address';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setSubmitting(true);
    
    try {
      if (editingStudent) {
        // Update existing student
        const updateData: StudentUpdate = {
          first_name: formData.first_name.trim(),
          last_name: formData.last_name.trim(),
          email: formData.email.trim() || null,
        };
        const response = await updateStudent(editingStudent.id, updateData);
        if (response.success) {
          showToast('success', 'Student updated successfully');
          closeModal();
          fetchStudents();
        } else if (response.error) {
          showToast('error', response.error.message);
        }
      } else {
        // Create new student
        const createData: StudentCreate = {
          first_name: formData.first_name.trim(),
          last_name: formData.last_name.trim(),
          email: formData.email.trim() || undefined,
          student_id: formData.student_id.trim(),
        };
        const response = await createStudent(createData);
        if (response.success) {
          showToast('success', 'Student added successfully');
          closeModal();
          fetchStudents();
        } else if (response.error) {
          if (response.error.code === 'CONFLICT') {
            setFormErrors({ student_id: 'Student ID already exists' });
          } else {
            showToast('error', response.error.message);
          }
        }
      }
    } catch (error) {
      showToast('error', 'An error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (student: Student) => {
    try {
      const response = await deleteStudent(student.id);
      if (response.success) {
        showToast('success', 'Student removed successfully');
        setShowDeleteConfirm(null);
        fetchStudents();
      } else if (response.error) {
        showToast('error', response.error.message);
      }
    } catch (error) {
      showToast('error', 'Failed to remove student');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      {/* Toast notifications */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            {toast.type === 'success' ? (
              <CheckCircle size={20} />
            ) : (
              <AlertCircle size={20} />
            )}
            {toast.message}
          </div>
        ))}
      </div>

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{students.length} students enrolled</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          Add Student
        </button>
      </div>

      {/* Student List */}
      <div className="card">
        {students.length === 0 ? (
          <div className="empty-state">
            <Users className="empty-state-icon" size={64} />
            <h3 className="empty-state-title">No students yet</h3>
            <p className="empty-state-text">
              Click "Add Student" to get started.
            </p>
            <button className="btn btn-primary" onClick={openAddModal}>
              <Plus size={18} />
              Add Student
            </button>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Enrollment Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map(student => (
                  <tr key={student.id}>
                    <td>{student.student_id}</td>
                    <td>
                      <span className="student-name">
                        {student.last_name}, {student.first_name}
                      </span>
                    </td>
                    <td>
                      {student.email ? (
                        student.email
                      ) : (
                        <span style={{ color: 'var(--color-gray-400)' }}>-</span>
                      )}
                    </td>
                    <td>{formatDate(student.enrollment_date)}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => openEditModal(student)}
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => setShowDeleteConfirm(student)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h2>
              <button className="btn btn-ghost btn-icon" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label" htmlFor="first_name">
                    First Name *
                  </label>
                  <input
                    id="first_name"
                    type="text"
                    className={`form-input ${formErrors.first_name ? 'error' : ''}`}
                    value={formData.first_name}
                    onChange={e =>
                      setFormData({ ...formData, first_name: e.target.value })
                    }
                    placeholder="Enter first name"
                  />
                  {formErrors.first_name && (
                    <p className="form-error">{formErrors.first_name}</p>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="last_name">
                    Last Name *
                  </label>
                  <input
                    id="last_name"
                    type="text"
                    className={`form-input ${formErrors.last_name ? 'error' : ''}`}
                    value={formData.last_name}
                    onChange={e =>
                      setFormData({ ...formData, last_name: e.target.value })
                    }
                    placeholder="Enter last name"
                  />
                  {formErrors.last_name && (
                    <p className="form-error">{formErrors.last_name}</p>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="student_id">
                    Student ID *
                  </label>
                  <input
                    id="student_id"
                    type="text"
                    className={`form-input ${formErrors.student_id ? 'error' : ''}`}
                    value={formData.student_id}
                    onChange={e =>
                      setFormData({ ...formData, student_id: e.target.value })
                    }
                    placeholder="Enter student ID (e.g., STU001)"
                    disabled={!!editingStudent}
                    style={editingStudent ? { backgroundColor: 'var(--color-gray-100)' } : undefined}
                  />
                  {formErrors.student_id && (
                    <p className="form-error">{formErrors.student_id}</p>
                  )}
                  {editingStudent && (
                    <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginTop: 'var(--spacing-1)' }}>
                      Student ID cannot be changed
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="email">
                    Email (Optional)
                  </label>
                  <input
                    id="email"
                    type="email"
                    className={`form-input ${formErrors.email ? 'error' : ''}`}
                    value={formData.email}
                    onChange={e =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="Enter email address"
                  />
                  {formErrors.email && (
                    <p className="form-error">{formErrors.email}</p>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? (
                    <span className="loading-spinner" />
                  ) : editingStudent ? (
                    'Save Changes'
                  ) : (
                    'Add Student'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Remove Student</h2>
              <button
                className="btn btn-ghost btn-icon"
                onClick={() => setShowDeleteConfirm(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p className="confirm-dialog-text">
                Are you sure you want to remove{' '}
                <strong>
                  {showDeleteConfirm.first_name} {showDeleteConfirm.last_name}
                </strong>
                ?
              </p>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={() => handleDelete(showDeleteConfirm)}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
