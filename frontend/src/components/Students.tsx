import { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
} from 'lucide-react';
import { Student, StudentCreate, StudentUpdate, StudentStatus } from '../types';
import { getStudents, createStudent, updateStudent, deleteStudent, getGrades } from '../api-client';

interface StudentFormData {
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  grade: string;
  enrollment_date: string;
}

const initialFormData: StudentFormData = {
  student_id: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  grade: '',
  enrollment_date: new Date().toISOString().split('T')[0],
};

function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Filters
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [grades, setGrades] = useState<string[]>([]);
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  
  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<StudentFormData>(initialFormData);
  const [formErrors, setFormErrors] = useState<Partial<StudentFormData>>({});
  const [submitting, setSubmitting] = useState(false);

  // Fetch grades for filter
  useEffect(() => {
    getGrades().then(setGrades).catch(console.error);
  }, []);

  // Fetch students
  useEffect(() => {
    async function fetchStudents() {
      try {
        setLoading(true);
        const result = await getStudents({
          search: search || undefined,
          grade: gradeFilter || undefined,
          status: statusFilter as StudentStatus || undefined,
          page,
          page_size: pageSize,
        });
        setStudents(result.items);
        setTotalPages(result.total_pages);
        setTotal(result.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load students');
      } finally {
        setLoading(false);
      }
    }
    
    const debounce = setTimeout(fetchStudents, 300);
    return () => clearTimeout(debounce);
  }, [search, gradeFilter, statusFilter, page]);

  const handleOpenModal = (student?: Student) => {
    if (student) {
      setEditingStudent(student);
      setFormData({
        student_id: student.student_id,
        first_name: student.first_name,
        last_name: student.last_name,
        email: student.email,
        phone: student.phone || '',
        grade: student.grade || '',
        enrollment_date: student.enrollment_date,
      });
    } else {
      setEditingStudent(null);
      setFormData(initialFormData);
    }
    setFormErrors({});
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingStudent(null);
    setFormData(initialFormData);
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    const errors: Partial<StudentFormData> = {};
    if (!formData.student_id.trim()) errors.student_id = 'Student ID is required';
    if (!formData.first_name.trim()) errors.first_name = 'First name is required';
    if (!formData.last_name.trim()) errors.last_name = 'Last name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Invalid email format';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setError(null);

      if (editingStudent) {
        const updateData: StudentUpdate = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          phone: formData.phone || undefined,
          grade: formData.grade || undefined,
        };
        await updateStudent(editingStudent.id, updateData);
        setSuccess('Student updated successfully');
      } else {
        const createData: StudentCreate = {
          student_id: formData.student_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          phone: formData.phone || undefined,
          grade: formData.grade || undefined,
          enrollment_date: formData.enrollment_date,
        };
        await createStudent(createData);
        setSuccess('Student created successfully');
      }

      handleCloseModal();
      // Refresh list
      const result = await getStudents({ page, page_size: pageSize });
      setStudents(result.items);
      setTotalPages(result.total_pages);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save student');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (student: Student) => {
    if (!window.confirm(`Are you sure you want to delete ${student.first_name} ${student.last_name}?`)) {
      return;
    }

    try {
      await deleteStudent(student.id);
      setSuccess('Student deleted successfully');
      const result = await getStudents({ page, page_size: pageSize });
      setStudents(result.items);
      setTotalPages(result.total_pages);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete student');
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
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student records and enrollments</p>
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
              placeholder="Search students..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className="form-select filter-select"
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Grades</option>
            {grades.map((grade) => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
          <select
            className="form-select filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="GRADUATED">Graduated</option>
            <option value="TRANSFERRED">Transferred</option>
          </select>
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={18} />
            Add Student
          </button>
        </div>

        {/* Students Table */}
        <div className="card">
          <div className="table-container">
            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner" />
                <p className="loading-text">Loading students...</p>
              </div>
            ) : students.length === 0 ? (
              <div className="empty-state">
                <Users className="empty-state-icon" />
                <h3 className="empty-state-title">No students found</h3>
                <p className="empty-state-text">
                  {search || gradeFilter || statusFilter
                    ? 'Try adjusting your filters'
                    : 'Get started by adding your first student'}
                </p>
                {!search && !gradeFilter && !statusFilter && (
                  <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} />
                    Add Student
                  </button>
                )}
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Grade</th>
                    <th>Status</th>
                    <th>Enrolled</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {student.student_id}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="avatar sm">
                            {student.first_name[0]}{student.last_name[0]}
                          </div>
                          <span>{student.first_name} {student.last_name}</span>
                        </div>
                      </td>
                      <td>{student.email}</td>
                      <td>{student.grade || '-'}</td>
                      <td>
                        <span className={`badge ${student.status === 'ACTIVE' ? 'active' : 'inactive'}`}>
                          {student.status}
                        </span>
                      </td>
                      <td>{student.enrollment_date}</td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleOpenModal(student)}
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDelete(student)}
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
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} students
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

        {/* Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={handleCloseModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">
                  {editingStudent ? 'Edit Student' : 'Add New Student'}
                </h2>
                <button className="modal-close" onClick={handleCloseModal}>
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Student ID *</label>
                    <input
                      type="text"
                      className={`form-input ${formErrors.student_id ? 'error' : ''}`}
                      value={formData.student_id}
                      onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                      disabled={!!editingStudent}
                      placeholder="e.g., STU001"
                    />
                    {formErrors.student_id && (
                      <p className="form-error">{formErrors.student_id}</p>
                    )}
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name *</label>
                      <input
                        type="text"
                        className={`form-input ${formErrors.first_name ? 'error' : ''}`}
                        value={formData.first_name}
                        onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                        placeholder="First name"
                      />
                      {formErrors.first_name && (
                        <p className="form-error">{formErrors.first_name}</p>
                      )}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name *</label>
                      <input
                        type="text"
                        className={`form-input ${formErrors.last_name ? 'error' : ''}`}
                        value={formData.last_name}
                        onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                        placeholder="Last name"
                      />
                      {formErrors.last_name && (
                        <p className="form-error">{formErrors.last_name}</p>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className={`form-input ${formErrors.email ? 'error' : ''}`}
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="student@example.com"
                    />
                    {formErrors.email && (
                      <p className="form-error">{formErrors.email}</p>
                    )}
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input
                        type="tel"
                        className="form-input"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="555-0100"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Grade</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.grade}
                        onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                        placeholder="e.g., 10th Grade"
                      />
                    </div>
                  </div>

                  {!editingStudent && (
                    <div className="form-group">
                      <label className="form-label">Enrollment Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={formData.enrollment_date}
                        onChange={(e) => setFormData({ ...formData, enrollment_date: e.target.value })}
                      />
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : editingStudent ? 'Update Student' : 'Add Student'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default Students;
