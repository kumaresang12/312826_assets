import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  AlertTriangle,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
} from "../api-client";
import type { Student, StudentCreate, StudentUpdate, StudentStatus } from "../types";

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
  student_id: "",
  first_name: "",
  last_name: "",
  email: "",
  grade: "",
  enrollment_date: new Date().toISOString().split("T")[0],
  status: "ACTIVE",
};

const ITEMS_PER_PAGE = 10;

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [gradeFilter, setGradeFilter] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<StudentFormData>(initialFormData);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  useEffect(() => {
    loadStudents();
  }, [statusFilter, gradeFilter]);

  async function loadStudents() {
    try {
      setLoading(true);
      const data = await getStudents({
        status: statusFilter || undefined,
        grade: gradeFilter || undefined,
      });
      setStudents(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load students");
    } finally {
      setLoading(false);
    }
  }

  // Filter students by search term
  const filteredStudents = students.filter((student) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      student.first_name.toLowerCase().includes(search) ||
      student.last_name.toLowerCase().includes(search) ||
      student.student_id.toLowerCase().includes(search) ||
      student.email.toLowerCase().includes(search)
    );
  });

  // Pagination
  const totalPages = Math.ceil(filteredStudents.length / ITEMS_PER_PAGE);
  const paginatedStudents = filteredStudents.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Get unique grades for filter
  const grades = Array.from(new Set(students.map((s) => s.grade).filter(Boolean))).sort();

  function handleOpenModal(student?: Student) {
    if (student) {
      setEditingStudent(student);
      setFormData({
        student_id: student.student_id,
        first_name: student.first_name,
        last_name: student.last_name,
        email: student.email,
        grade: student.grade || "",
        enrollment_date: student.enrollment_date,
        status: student.status,
      });
    } else {
      setEditingStudent(null);
      setFormData(initialFormData);
    }
    setFormError(null);
    setShowModal(true);
  }

  function handleCloseModal() {
    setShowModal(false);
    setEditingStudent(null);
    setFormData(initialFormData);
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (editingStudent) {
        const updateData: StudentUpdate = {
          student_id: formData.student_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          grade: formData.grade || undefined,
          enrollment_date: formData.enrollment_date,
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
      handleCloseModal();
      loadStudents();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save student");
    } finally {
      setSaving(false);
    }
  }

  function handleDeleteClick(student: Student) {
    setStudentToDelete(student);
    setShowDeleteConfirm(true);
  }

  async function handleConfirmDelete() {
    if (!studentToDelete) return;
    
    try {
      await deleteStudent(studentToDelete.id);
      setShowDeleteConfirm(false);
      setStudentToDelete(null);
      loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete student");
    }
  }

  if (loading && students.length === 0) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Manage student records and enrollment</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus />
          Add Student
        </button>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error">
            <AlertTriangle />
            <span>{error}</span>
          </div>
        )}

        {/* Search and Filters */}
        <div className="search-bar">
          <div className="search-input-wrapper">
            <Search />
            <input
              type="text"
              className="search-input"
              placeholder="Search by name, ID, or email..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="GRADUATED">Graduated</option>
            <option value="TRANSFERRED">Transferred</option>
          </select>
          <select
            className="filter-select"
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Grades</option>
            {grades.map((grade) => (
              <option key={grade} value={grade || ""}>
                Grade {grade}
              </option>
            ))}
          </select>
        </div>

        {/* Students Table */}
        <div className="card">
          <div className="table-container">
            {paginatedStudents.length === 0 ? (
              <div className="empty-state">
                <Users />
                <p className="empty-state-title">No students found</p>
                <p className="empty-state-text">
                  {searchTerm || statusFilter || gradeFilter
                    ? "Try adjusting your search or filters"
                    : "Add your first student to get started"}
                </p>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>ID</th>
                    <th>Email</th>
                    <th>Grade</th>
                    <th>Enrollment Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>
                          {student.first_name} {student.last_name}
                        </div>
                      </td>
                      <td>{student.student_id}</td>
                      <td>{student.email}</td>
                      <td>{student.grade || "-"}</td>
                      <td>{new Date(student.enrollment_date).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge badge-${student.status.toLowerCase()}`}>
                          {student.status}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleOpenModal(student)}
                            title="Edit"
                          >
                            <Edit2 />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDeleteClick(student)}
                            title="Delete"
                            style={{ color: "var(--color-error-500)" }}
                          >
                            <Trash2 />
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
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
                {Math.min(currentPage * ITEMS_PER_PAGE, filteredStudents.length)} of{" "}
                {filteredStudents.length} students
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    className={`pagination-btn ${page === currentPage ? "active" : ""}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingStudent ? "Edit Student" : "Add New Student"}
              </h2>
              <button className="modal-close" onClick={handleCloseModal}>
                <X />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && (
                  <div className="alert alert-error">
                    <AlertTriangle />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-row">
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
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          status: e.target.value as StudentStatus,
                        })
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
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingStudent ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && studentToDelete && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: "400px" }}>
            <div className="modal-header">
              <h2 className="modal-title">Confirm Delete</h2>
              <button
                className="modal-close"
                onClick={() => setShowDeleteConfirm(false)}
              >
                <X />
              </button>
            </div>
            <div className="modal-body">
              <p>
                Are you sure you want to delete{" "}
                <strong>
                  {studentToDelete.first_name} {studentToDelete.last_name}
                </strong>
                ? This action will mark the student as inactive.
              </p>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleConfirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
