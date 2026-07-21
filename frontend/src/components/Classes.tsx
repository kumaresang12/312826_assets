import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  AlertTriangle,
  BookOpen,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getClassStudents,
  getUsers,
} from "../api-client";
import type { ClassInfo, ClassCreate, ClassUpdate, User, Student } from "../types";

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
  class_code: "",
  name: "",
  subject: "",
  description: "",
  room: "",
  teacher_id: "",
  max_students: 30,
};

const ITEMS_PER_PAGE = 10;

export default function Classes() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("true");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassInfo | null>(null);
  const [formData, setFormData] = useState<ClassFormData>(initialFormData);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [classToDelete, setClassToDelete] = useState<ClassInfo | null>(null);

  // View students modal
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeFilter]);

  async function loadData() {
    try {
      setLoading(true);
      const [classesData, usersData] = await Promise.all([
        getClasses({ is_active: activeFilter === "true" ? true : activeFilter === "false" ? false : undefined }),
        getUsers(),
      ]);
      setClasses(classesData);
      setTeachers(usersData.filter((u) => u.role === "TEACHER"));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load classes");
    } finally {
      setLoading(false);
    }
  }

  // Filter classes by search term
  const filteredClasses = classes.filter((cls) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      cls.name.toLowerCase().includes(search) ||
      cls.class_code.toLowerCase().includes(search) ||
      (cls.subject && cls.subject.toLowerCase().includes(search))
    );
  });

  // Pagination
  const totalPages = Math.ceil(filteredClasses.length / ITEMS_PER_PAGE);
  const paginatedClasses = filteredClasses.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  function getTeacherName(teacherId: string | null): string {
    if (!teacherId) return "-";
    const teacher = teachers.find((t) => t.id === teacherId);
    return teacher ? `${teacher.first_name} ${teacher.last_name}` : "-";
  }

  function handleOpenModal(cls?: ClassInfo) {
    if (cls) {
      setEditingClass(cls);
      setFormData({
        class_code: cls.class_code,
        name: cls.name,
        subject: cls.subject || "",
        description: cls.description || "",
        room: cls.room || "",
        teacher_id: cls.teacher_id || "",
        max_students: cls.max_students,
      });
    } else {
      setEditingClass(null);
      setFormData(initialFormData);
    }
    setFormError(null);
    setShowModal(true);
  }

  function handleCloseModal() {
    setShowModal(false);
    setEditingClass(null);
    setFormData(initialFormData);
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (editingClass) {
        const updateData: ClassUpdate = {
          class_code: formData.class_code,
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
      handleCloseModal();
      loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save class");
    } finally {
      setSaving(false);
    }
  }

  function handleDeleteClick(cls: ClassInfo) {
    setClassToDelete(cls);
    setShowDeleteConfirm(true);
  }

  async function handleConfirmDelete() {
    if (!classToDelete) return;

    try {
      await deleteClass(classToDelete.id);
      setShowDeleteConfirm(false);
      setClassToDelete(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete class");
    }
  }

  async function handleViewStudents(cls: ClassInfo) {
    setSelectedClass(cls);
    setShowStudentsModal(true);
    setLoadingStudents(true);
    try {
      const students = await getClassStudents(cls.id);
      setClassStudents(students);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load students");
    } finally {
      setLoadingStudents(false);
    }
  }

  if (loading && classes.length === 0) {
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
          <h1 className="page-title">Classes</h1>
          <p className="page-subtitle">Manage class schedules and enrollments</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus />
          Add Class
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
              placeholder="Search by name, code, or subject..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <select
            className="filter-select"
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Classes</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
        </div>

        {/* Classes Table */}
        <div className="card">
          <div className="table-container">
            {paginatedClasses.length === 0 ? (
              <div className="empty-state">
                <BookOpen />
                <p className="empty-state-title">No classes found</p>
                <p className="empty-state-text">
                  {searchTerm || activeFilter
                    ? "Try adjusting your search or filters"
                    : "Create your first class to get started"}
                </p>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Class</th>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th>Room</th>
                    <th>Students</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedClasses.map((cls) => (
                    <tr key={cls.id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{cls.name}</div>
                        <div
                          style={{
                            fontSize: "var(--font-size-xs)",
                            color: "var(--color-gray-500)",
                          }}
                        >
                          {cls.class_code}
                        </div>
                      </td>
                      <td>{cls.subject || "-"}</td>
                      <td>{getTeacherName(cls.teacher_id)}</td>
                      <td>{cls.room || "-"}</td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleViewStudents(cls)}
                          style={{ gap: "var(--space-1)" }}
                        >
                          <Users style={{ width: 14, height: 14 }} />
                          {cls.enrolled_count} / {cls.max_students}
                        </button>
                      </td>
                      <td>
                        <span
                          className={`badge badge-${cls.is_active ? "active" : "inactive"}`}
                        >
                          {cls.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleOpenModal(cls)}
                            title="Edit"
                          >
                            <Edit2 />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDeleteClick(cls)}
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
                {Math.min(currentPage * ITEMS_PER_PAGE, filteredClasses.length)} of{" "}
                {filteredClasses.length} classes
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
                {editingClass ? "Edit Class" : "Add New Class"}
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
                        setFormData({
                          ...formData,
                          max_students: parseInt(e.target.value) || 30,
                        })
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
                    placeholder="e.g., Mathematics 101"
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
                      placeholder="e.g., Room 101"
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
                    <option value="">Select a teacher</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.first_name} {teacher.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Class description..."
                    rows={3}
                  />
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
                  {saving ? "Saving..." : editingClass ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && classToDelete && (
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
                Are you sure you want to delete <strong>{classToDelete.name}</strong>?
                This action will mark the class as inactive.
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

      {/* View Students Modal */}
      {showStudentsModal && selectedClass && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: "600px" }}>
            <div className="modal-header">
              <h2 className="modal-title">
                Students in {selectedClass.name}
              </h2>
              <button
                className="modal-close"
                onClick={() => setShowStudentsModal(false)}
              >
                <X />
              </button>
            </div>
            <div className="modal-body">
              {loadingStudents ? (
                <div className="loading">
                  <div className="loading-spinner" />
                </div>
              ) : classStudents.length === 0 ? (
                <div className="empty-state">
                  <Users />
                  <p className="empty-state-title">No students enrolled</p>
                  <p className="empty-state-text">
                    This class doesn't have any enrolled students yet.
                  </p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Student ID</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map((student) => (
                        <tr key={student.id}>
                          <td>
                            {student.first_name} {student.last_name}
                          </td>
                          <td>{student.student_id}</td>
                          <td>{student.grade || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowStudentsModal(false)}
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
