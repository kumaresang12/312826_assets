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
  User,
} from 'lucide-react';
import {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
} from '../api-client';
import type { Student, StudentCreate, StudentUpdate, StudentStatus } from '../types';

interface StudentFormData {
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  grade: string;
  enrollment_date: string;
  status: StudentStatus;
}

const initialFormData: StudentFormData = {
  student_id: '',
  first_name: '',
  last_name: '',
  email: '',
  grade: '',
  enrollment_date: new Date().toISOString().split('T')[0],
  status: 'ACTIVE',
};

const PAGE_SIZE = 10;

export default function StudentList() {
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StudentStatus | ''>('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<StudentFormData>(initialFormData);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    let filtered = students;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.first_name.toLowerCase().includes(query) ||
          s.last_name.toLowerCase().includes(query) ||
          s.student_id.toLowerCase().includes(query) ||
          s.email.toLowerCase().includes(query)
      );
    }

    if (statusFilter) {
      filtered = filtered.filter((s) => s.status === statusFilter);
    }

    if (gradeFilter) {
      filtered = filtered.filter((s) => s.grade === gradeFilter);
    }

    setFilteredStudents(filtered);
    setCurrentPage(1);
  }, [students, searchQuery, statusFilter, gradeFilter]);

  async function fetchStudents() {
    try {
      setLoading(true);
      const data = await getStudents();
      setStudents(data);
    } catch (err) {
      setError('Failed to load students');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const grades = [...new Set(students.map((s) => s.grade).filter(Boolean))].sort();

  const totalPages = Math.ceil(filteredStudents.length / PAGE_SIZE);
  const paginatedStudents = filteredStudents.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function openCreateModal() {
    setEditingStudent(null);
    setFormData(initialFormData);
    setShowModal(true);
  }

  function openEditModal(student: Student) {
    setEditingStudent(student);
    setFormData({
      student_id: student.student_id,
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      grade: student.grade || '',
      enrollment_date: student.enrollment_date,
      status: student.status,
    });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingStudent(null);
    setFormData(initialFormData);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);

      if (editingStudent) {
        const updateData: StudentUpdate = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          grade: formData.grade || undefined,
          status: formData.status,
        };
        await updateStudent(editingStudent.id, updateData);
      } else {
        const createData: StudentCreate = {
          student_id: formData.student_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          grade: formData.grade || undefined,
          enrollment_date: formData.enrollment_date,
          status: formData.status,
        };
        await createStudent(createData);
      }

      closeModal();
      fetchStudents();
    } catch (err) {
      console.error(err);
      setError('Failed to save student');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(student: Student) {
    if (!confirm(`Are you sure you want to delete ${student.first_name} ${student.last_name}?`)) {
      return;
    }

    try {
      await deleteStudent(student.id);
      fetchStudents();
    } catch (err) {
      console.error(err);
      setError('Failed to delete student');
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
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student records and enrollment</p>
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
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '280px' }}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Status:</label>
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StudentStatus | '')}
                style={{ width: '140px' }}
              >
                <option value="">All</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="GRADUATED">Graduated</option>
                <option value="TRANSFERRED">Transferred</option>
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Grade:</label>
              <select
                className="form-select"
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                style={{ width: '120px' }}
              >
                <option value="">All</option>
                {grades.map((grade) => (
                  <option key={grade} value={grade!}>
                    Grade {grade}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="toolbar-right">
            <button className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={18} />
              Add Student
            </button>
          </div>
        </div>

        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Grade</th>
                  <th>Status</th>
                  <th>Enrolled</th>
                  <th style={{ width: '100px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">
                        <User className="empty-state-icon" />
                        <h3 className="empty-state-title">No students found</h3>
                        <p className="empty-state-description">
                          {searchQuery || statusFilter || gradeFilter
                            ? 'Try adjusting your filters'
                            : 'Get started by adding your first student'}
                        </p>
                        {!searchQuery && !statusFilter && !gradeFilter && (
                          <button className="btn btn-primary" onClick={openCreateModal}>
                            <Plus size={18} />
                            Add Student
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedStudents.map((student) => (
                    <tr key={student.id}>
                      <td className="font-medium">{student.student_id}</td>
                      <td>
                        {student.first_name} {student.last_name}
                      </td>
                      <td className="text-secondary">{student.email}</td>
                      <td>{student.grade || '—'}</td>
                      <td>
                        <span className={`badge badge-${student.status.toLowerCase()}`}>
                          {student.status}
                        </span>
                      </td>
                      <td className="text-secondary">
                        {new Date(student.enrollment_date).toLocaleDateString()}
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openEditModal(student)}
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => handleDelete(student)}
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
                {Math.min(currentPage * PAGE_SIZE, filteredStudents.length)} of{' '}
                {filteredStudents.length} students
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

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h3>
              <button className="modal-close" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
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
                    disabled={!!editingStudent}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)' }}>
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
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)' }}>
                  <div className="form-group">
                    <label className="form-label">Grade</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.grade}
                      onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                      placeholder="e.g., 10"
                    />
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

                {!editingStudent && (
                  <div className="form-group">
                    <label className="form-label">Enrollment Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.enrollment_date}
                      onChange={(e) =>
                        setFormData({ ...formData, enrollment_date: e.target.value })
                      }
                      required
                    />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingStudent ? 'Update Student' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
