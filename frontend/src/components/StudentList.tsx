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
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
} from '../api-client';
import { Student, StudentCreate, StudentUpdate, StudentStatus } from '../types';

const ITEMS_PER_PAGE = 10;

export default function StudentList() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [gradeFilter, setGradeFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formData, setFormData] = useState<StudentCreate>({
    student_id: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    grade: '',
    status: 'ACTIVE',
  });

  useEffect(() => {
    loadStudents();
  }, [statusFilter, gradeFilter, searchQuery]);

  async function loadStudents() {
    setLoading(true);
    try {
      const data = await getStudents({
        status: statusFilter || undefined,
        grade: gradeFilter || undefined,
        search: searchQuery || undefined,
      });
      setStudents(data);
      setCurrentPage(1);
    } catch (error) {
      console.error('Failed to load students:', error);
      setMessage({ type: 'error', text: 'Failed to load students' });
    } finally {
      setLoading(false);
    }
  }

  function openAddModal() {
    setEditingStudent(null);
    setFormData({
      student_id: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      grade: '',
      status: 'ACTIVE',
    });
    setShowModal(true);
  }

  function openEditModal(student: Student) {
    setEditingStudent(student);
    setFormData({
      student_id: student.student_id,
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      grade: student.grade || '',
      status: student.status,
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    try {
      if (editingStudent) {
        const updateData: StudentUpdate = {
          student_id: formData.student_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          phone: formData.phone || undefined,
          grade: formData.grade || undefined,
          status: formData.status,
        };
        await updateStudent(editingStudent.id, updateData);
        setMessage({ type: 'success', text: 'Student updated successfully' });
      } else {
        await createStudent(formData);
        setMessage({ type: 'success', text: 'Student created successfully' });
      }
      setShowModal(false);
      loadStudents();
    } catch (error) {
      console.error('Failed to save student:', error);
      setMessage({ type: 'error', text: 'Failed to save student. Please try again.' });
    }
  }

  async function handleDelete(student: Student) {
    if (!window.confirm(`Are you sure you want to delete ${student.first_name} ${student.last_name}?`)) {
      return;
    }

    try {
      await deleteStudent(student.id);
      setMessage({ type: 'success', text: 'Student deleted successfully' });
      loadStudents();
    } catch (error) {
      console.error('Failed to delete student:', error);
      setMessage({ type: 'error', text: 'Failed to delete student' });
    }
  }

  // Pagination
  const totalPages = Math.ceil(students.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedStudents = students.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  // Get unique grades for filter
  const uniqueGrades = [...new Set(students.map((s) => s.grade).filter(Boolean))].sort();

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
          <div className="flex items-center justify-between gap-4" style={{ flexWrap: 'wrap' }}>
            <div className="flex items-center gap-4" style={{ flex: 1 }}>
              {/* Search */}
              <div className="search-container" style={{ minWidth: '250px' }}>
                <Search className="search-icon" />
                <input
                  type="text"
                  className="form-input search-input"
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Status Filter */}
              <select
                className="form-select"
                style={{ width: '150px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="GRADUATED">Graduated</option>
                <option value="TRANSFERRED">Transferred</option>
              </select>

              {/* Grade Filter */}
              <select
                className="form-select"
                style={{ width: '120px' }}
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
              >
                <option value="">All Grades</option>
                {uniqueGrades.map((grade) => (
                  <option key={grade} value={grade!}>
                    Grade {grade}
                  </option>
                ))}
              </select>
            </div>

            <button className="btn btn-primary" onClick={openAddModal}>
              <Plus size={18} />
              Add Student
            </button>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Students ({students.length})</h3>
        </div>

        {loading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
          </div>
        ) : paginatedStudents.length === 0 ? (
          <div className="card-body">
            <div className="empty-state">
              <Users className="empty-state-icon" />
              <div className="empty-state-title">No students found</div>
              <div className="empty-state-text">
                {searchQuery || statusFilter || gradeFilter
                  ? 'Try adjusting your filters'
                  : 'Add your first student to get started'}
              </div>
              {!searchQuery && !statusFilter && !gradeFilter && (
                <button className="btn btn-primary" onClick={openAddModal}>
                  <Plus size={18} />
                  Add Student
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Student ID</th>
                    <th>Grade</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map((student) => (
                    <tr key={student.id}>
                      <td>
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
                              Enrolled: {new Date(student.enrollment_date).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{student.student_id}</td>
                      <td>{student.grade || '-'}</td>
                      <td>{student.email}</td>
                      <td>{student.phone || '-'}</td>
                      <td>
                        <span
                          className={`badge ${
                            student.status === 'ACTIVE'
                              ? 'badge-active'
                              : student.status === 'INACTIVE'
                              ? 'badge-inactive'
                              : student.status === 'GRADUATED'
                              ? 'badge-present'
                              : 'badge-excused'
                          }`}
                        >
                          {student.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <button
                            className="btn btn-sm btn-icon btn-secondary"
                            onClick={() => openEditModal(student)}
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            className="btn btn-sm btn-icon btn-secondary"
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
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="card-footer">
                <div className="pagination">
                  <div className="pagination-info">
                    Showing {startIndex + 1} to {Math.min(startIndex + ITEMS_PER_PAGE, students.length)} of{' '}
                    {students.length} students
                  </div>
                  <div className="pagination-controls">
                    <button
                      className="pagination-btn"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((page) => {
                        return (
                          page === 1 ||
                          page === totalPages ||
                          Math.abs(page - currentPage) <= 1
                        );
                      })
                      .map((page, index, arr) => (
                        <span key={page}>
                          {index > 0 && arr[index - 1] !== page - 1 && (
                            <span style={{ padding: '0 var(--spacing-1)' }}>...</span>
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
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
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

                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grade</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.grade}
                      onChange={(e) =>
                        setFormData({ ...formData, grade: e.target.value })
                      }
                      placeholder="e.g., 10"
                    />
                  </div>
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
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingStudent ? 'Update Student' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
