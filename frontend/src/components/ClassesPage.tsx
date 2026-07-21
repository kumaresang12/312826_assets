import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  X,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getClass,
  getTeachers,
  getStudents,
  enrollStudent,
  removeStudentFromClass,
} from "../api-client";
import type { Class, ClassCreate, ClassUpdate, ClassWithStudents, User, Student } from "../types";

const PAGE_SIZE = 10;

function ClassesPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<keyof Class>("class_code");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [showModal, setShowModal] = useState(false);
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [selectedClass, setSelectedClass] = useState<ClassWithStudents | null>(null);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [formData, setFormData] = useState<ClassCreate>({
    class_code: "",
    name: "",
    subject: "",
    room: "",
    teacher_id: "",
    max_students: 30,
  });
  const [formError, setFormError] = useState<string | null>(null);

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const data = await getClasses({
        search: searchQuery || undefined,
        is_active: true,
      });
      setClasses(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load classes");
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const data = await getTeachers();
      setTeachers(data);
    } catch (err) {
      console.error("Failed to load teachers:", err);
    }
  };

  useEffect(() => {
    fetchClasses();
    fetchTeachers();
  }, [searchQuery]);

  const handleSort = (field: keyof Class) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const sortedClasses = [...classes].sort((a, b) => {
    const aVal = a[sortField] ?? "";
    const bVal = b[sortField] ?? "";
    const comparison = String(aVal).localeCompare(String(bVal));
    return sortDir === "asc" ? comparison : -comparison;
  });

  const totalPages = Math.ceil(sortedClasses.length / PAGE_SIZE);
  const paginatedClasses = sortedClasses.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const getTeacherName = (teacherId: string | null) => {
    if (!teacherId) return "Unassigned";
    const teacher = teachers.find((t) => t.id === teacherId);
    return teacher ? `${teacher.first_name} ${teacher.last_name}` : "Unknown";
  };

  const openModal = (cls?: Class) => {
    if (cls) {
      setEditingClass(cls);
      setFormData({
        class_code: cls.class_code,
        name: cls.name,
        subject: cls.subject || "",
        room: cls.room || "",
        teacher_id: cls.teacher_id || "",
        max_students: cls.max_students,
      });
    } else {
      setEditingClass(null);
      setFormData({
        class_code: "",
        name: "",
        subject: "",
        room: "",
        teacher_id: "",
        max_students: 30,
      });
    }
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingClass(null);
    setFormError(null);
  };

  const openStudentsModal = async (cls: Class) => {
    try {
      const classWithStudents = await getClass(cls.id);
      setSelectedClass(classWithStudents);
      const students = await getStudents({ status: "ACTIVE" });
      setAllStudents(students);
      setSelectedStudentId("");
      setShowStudentsModal(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load class details");
    }
  };

  const closeStudentsModal = () => {
    setShowStudentsModal(false);
    setSelectedClass(null);
    setAllStudents([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    try {
      if (editingClass) {
        const updateData: ClassUpdate = {
          class_code: formData.class_code,
          name: formData.name,
          subject: formData.subject || undefined,
          room: formData.room || undefined,
          teacher_id: formData.teacher_id || undefined,
          max_students: formData.max_students,
        };
        await updateClass(editingClass.id, updateData);
      } else {
        await createClass(formData);
      }
      closeModal();
      fetchClasses();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save class");
    }
  };

  const handleDelete = async (cls: Class) => {
    if (!confirm(`Are you sure you want to delete ${cls.name}?`)) {
      return;
    }

    try {
      await deleteClass(cls.id);
      fetchClasses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete class");
    }
  };

  const handleEnrollStudent = async () => {
    if (!selectedClass || !selectedStudentId) return;

    try {
      await enrollStudent(selectedClass.id, {
        student_id: selectedStudentId,
        class_id: selectedClass.id,
      });
      const updatedClass = await getClass(selectedClass.id);
      setSelectedClass(updatedClass);
      setSelectedStudentId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to enroll student");
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!selectedClass) return;
    if (!confirm("Are you sure you want to remove this student from the class?")) {
      return;
    }

    try {
      await removeStudentFromClass(selectedClass.id, studentId);
      const updatedClass = await getClass(selectedClass.id);
      setSelectedClass(updatedClass);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove student");
    }
  };

  const availableStudents = allStudents.filter(
    (student) => !selectedClass?.students.some((s) => s.id === student.id)
  );

  if (loading && classes.length === 0) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      {error && (
        <div className="alert error">
          <AlertTriangle className="alert-icon" />
          <div className="alert-content">
            <div className="alert-message">{error}</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters-bar">
        <div className="filter-group" style={{ flex: 1, maxWidth: "300px" }}>
          <label>Search</label>
          <div className="search-input-wrapper">
            <Search className="search-icon" />
            <input
              type="text"
              className="form-input"
              placeholder="Search by class code, name, or subject..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        <div className="filter-group" style={{ marginLeft: "auto" }}>
          <label>&nbsp;</label>
          <button className="btn btn-primary" onClick={() => openModal()}>
            <Plus size={16} />
            Add Class
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => handleSort("class_code")}>
                  Code {sortField === "class_code" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th className="sortable" onClick={() => handleSort("name")}>
                  Name {sortField === "name" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th className="sortable" onClick={() => handleSort("subject")}>
                  Subject {sortField === "subject" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th>Teacher</th>
                <th className="sortable" onClick={() => handleSort("room")}>
                  Room {sortField === "room" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th>Capacity</th>
                <th style={{ width: "150px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedClasses.map((cls) => (
                <tr key={cls.id}>
                  <td>
                    <strong>{cls.class_code}</strong>
                  </td>
                  <td>{cls.name}</td>
                  <td>{cls.subject || "-"}</td>
                  <td>{getTeacherName(cls.teacher_id)}</td>
                  <td>{cls.room || "-"}</td>
                  <td>{cls.max_students}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-ghost btn-icon sm"
                        onClick={() => openStudentsModal(cls)}
                        title="Manage Students"
                      >
                        <Users size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon sm"
                        onClick={() => openModal(cls)}
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon sm"
                        onClick={() => handleDelete(cls)}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginatedClasses.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "var(--spacing-8)" }}>
                    No classes found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pagination" style={{ padding: "var(--spacing-4) var(--spacing-6)" }}>
            <div className="pagination-info">
              Showing {(currentPage - 1) * PAGE_SIZE + 1} to{" "}
              {Math.min(currentPage * PAGE_SIZE, sortedClasses.length)} of{" "}
              {sortedClasses.length} classes
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let page;
                if (totalPages <= 5) {
                  page = i + 1;
                } else if (currentPage <= 3) {
                  page = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  page = totalPages - 4 + i;
                } else {
                  page = currentPage - 2 + i;
                }
                return (
                  <button
                    key={page}
                    className={`pagination-btn ${currentPage === page ? "active" : ""}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                );
              })}
              <button
                className="pagination-btn"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Class Form Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingClass ? "Edit Class" : "Add Class"}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && (
                  <div className="alert error" style={{ marginBottom: "var(--spacing-4)" }}>
                    <AlertTriangle className="alert-icon" />
                    <div className="alert-message">{formError}</div>
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Class Code</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.class_code}
                      onChange={(e) =>
                        setFormData({ ...formData, class_code: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Subject</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.subject || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label required">Class Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Room</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.room || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, room: e.target.value })
                      }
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
                      min={1}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Teacher</label>
                  <select
                    className="form-input form-select"
                    value={formData.teacher_id || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, teacher_id: e.target.value })
                    }
                  >
                    <option value="">Select Teacher</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.first_name} {teacher.last_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingClass ? "Update" : "Create"} Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Students Management Modal */}
      {showStudentsModal && selectedClass && (
        <div className="modal-overlay" onClick={closeStudentsModal}>
          <div className="modal lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                Manage Students - {selectedClass.name}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={closeStudentsModal}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              {/* Enroll Student */}
              <div style={{ marginBottom: "var(--spacing-6)" }}>
                <h4 style={{ marginBottom: "var(--spacing-3)", fontSize: "var(--font-size-sm)", fontWeight: "var(--font-weight-semibold)" }}>
                  Enroll Student
                </h4>
                <div style={{ display: "flex", gap: "var(--spacing-3)" }}>
                  <select
                    className="form-input form-select"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    style={{ flex: 1 }}
                  >
                    <option value="">Select a student...</option>
                    {availableStudents.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.student_id} - {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                  <button
                    className="btn btn-primary"
                    onClick={handleEnrollStudent}
                    disabled={!selectedStudentId}
                  >
                    <Plus size={16} />
                    Enroll
                  </button>
                </div>
              </div>

              {/* Enrolled Students List */}
              <div>
                <h4 style={{ marginBottom: "var(--spacing-3)", fontSize: "var(--font-size-sm)", fontWeight: "var(--font-weight-semibold)" }}>
                  Enrolled Students ({selectedClass.students.length})
                </h4>
                {selectedClass.students.length > 0 ? (
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Student ID</th>
                          <th>Name</th>
                          <th>Email</th>
                          <th style={{ width: "80px" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedClass.students.map((student) => (
                          <tr key={student.id}>
                            <td>{student.student_id}</td>
                            <td>
                              {student.first_name} {student.last_name}
                            </td>
                            <td>{student.email}</td>
                            <td>
                              <button
                                className="btn btn-ghost btn-icon sm"
                                onClick={() => handleRemoveStudent(student.id)}
                                title="Remove"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: "var(--color-text-secondary)", textAlign: "center", padding: "var(--spacing-6)" }}>
                    No students enrolled in this class yet.
                  </p>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeStudentsModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClassesPage;
