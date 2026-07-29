import { useState, useEffect } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Users,
  BookOpen,
  UserPlus,
} from "lucide-react";
import type { Class, ClassCreate, ClassUpdate, Student, User } from "../types";
import {
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getClassStudentsList,
  getStudents,
  assignStudentsToClass,
  removeStudentFromClass,
} from "../api-client";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function AdminClasses() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInactive, setShowInactive] = useState(false);

  // Class form modal state
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [classFormData, setClassFormData] = useState<ClassCreate>({
    name: "",
    grade: "",
    section: "",
    academic_year: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Students modal state
  const [isStudentsModalOpen, setIsStudentsModalOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Fetch classes
  useEffect(() => {
    fetchClasses();
  }, [showInactive]);

  async function fetchClasses() {
    setLoading(true);
    try {
      const response = await getClasses(!showInactive);
      if (response.success) {
        setClasses(response.data);
      }
    } catch (err) {
      console.error("Error fetching classes:", err);
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingClass(null);
    const currentYear = new Date().getFullYear();
    setClassFormData({
      name: "",
      grade: "",
      section: "",
      academic_year: `${currentYear}-${(currentYear + 1).toString().slice(-2)}`,
    });
    setError("");
    setIsClassModalOpen(true);
  }

  function openEditModal(cls: Class) {
    setEditingClass(cls);
    setClassFormData({
      name: cls.name,
      grade: cls.grade,
      section: cls.section || "",
      academic_year: cls.academic_year,
    });
    setError("");
    setIsClassModalOpen(true);
  }

  async function handleClassSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (editingClass) {
        const updateData: ClassUpdate = {
          name: classFormData.name,
          grade: classFormData.grade,
          section: classFormData.section || undefined,
          academic_year: classFormData.academic_year,
        };
        const response = await updateClass(editingClass.id, updateData);
        if (!response.success) {
          setError("Failed to update class");
          return;
        }
      } else {
        const response = await createClass(classFormData);
        if (!response.success) {
          setError("Failed to create class");
          return;
        }
      }

      setIsClassModalOpen(false);
      fetchClasses();
    } catch (err) {
      console.error("Error saving class:", err);
      setError("An error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteClass(cls: Class) {
    if (
      !confirm(
        `Are you sure you want to deactivate ${cls.name}?`
      )
    ) {
      return;
    }

    try {
      await deleteClass(cls.id);
      fetchClasses();
    } catch (err) {
      console.error("Error deleting class:", err);
    }
  }

  async function openStudentsModal(cls: Class) {
    setSelectedClass(cls);
    setLoadingStudents(true);
    setIsStudentsModalOpen(true);
    setSelectedStudentIds([]);

    try {
      const [classStudentsRes, allStudentsRes] = await Promise.all([
        getClassStudentsList(cls.id),
        getStudents(undefined, true),
      ]);

      if (classStudentsRes.success) {
        setClassStudents(classStudentsRes.data);
      }
      if (allStudentsRes.success) {
        setAllStudents(allStudentsRes.data);
      }
    } catch (err) {
      console.error("Error fetching students:", err);
    } finally {
      setLoadingStudents(false);
    }
  }

  async function handleAddStudents() {
    if (!selectedClass || selectedStudentIds.length === 0) return;

    try {
      await assignStudentsToClass(selectedClass.id, {
        student_ids: selectedStudentIds,
      });
      setSelectedStudentIds([]);
      // Refresh class students
      const response = await getClassStudentsList(selectedClass.id);
      if (response.success) {
        setClassStudents(response.data);
      }
      fetchClasses(); // Refresh class list to update student counts
    } catch (err) {
      console.error("Error adding students:", err);
    }
  }

  async function handleRemoveStudent(studentId: string) {
    if (!selectedClass) return;

    if (!confirm("Remove this student from the class?")) return;

    try {
      await removeStudentFromClass(selectedClass.id, studentId);
      // Refresh class students
      const response = await getClassStudentsList(selectedClass.id);
      if (response.success) {
        setClassStudents(response.data);
      }
      fetchClasses();
    } catch (err) {
      console.error("Error removing student:", err);
    }
  }

  // Get students not in the current class
  const availableStudents = allStudents.filter(
    (s) => !classStudents.find((cs) => cs.id === s.id)
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage class records and student enrollment</p>
      </div>

      {/* Actions */}
      <div className="card mb-6">
        <div
          className="flex items-center justify-between"
          style={{ flexWrap: "wrap", gap: "var(--spacing-4)" }}
        >
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
            />
            Show inactive
          </label>
          <button className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            Add Class
          </button>
        </div>
      </div>

      {/* Classes Grid */}
      {loading ? (
        <div className="card">
          <div className="empty-state">
            <div className="spinner" style={{ margin: "0 auto" }} />
            <p>Loading classes...</p>
          </div>
        </div>
      ) : classes.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <BookOpen className="empty-state-icon" size={48} />
            <h3 className="empty-state-title">No classes found</h3>
            <p>Add your first class to get started</p>
          </div>
        </div>
      ) : (
        <div className="classes-grid">
          {classes.map((cls) => (
            <div key={cls.id} className="class-card">
              <div className="class-card-header">
                <h3 className="class-card-title">{cls.name}</h3>
                <span
                  className={`badge ${cls.is_active ? "badge-present" : "badge-absent"}`}
                >
                  {cls.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="class-card-body">
                <div className="class-card-info">
                  <span>Grade: {cls.grade}</span>
                  {cls.section && <span>Section: {cls.section}</span>}
                  <span>Year: {cls.academic_year}</span>
                </div>
                <div className="class-card-stats">
                  <Users size={16} />
                  <span>{cls.student_count || 0} students</span>
                </div>
              </div>
              <div className="class-card-actions">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => openStudentsModal(cls)}
                >
                  <Users size={14} />
                  Manage Students
                </button>
                <button
                  className="btn btn-ghost btn-icon btn-sm"
                  onClick={() => openEditModal(cls)}
                  title="Edit"
                >
                  <Edit2 size={16} />
                </button>
                {cls.is_active && (
                  <button
                    className="btn btn-ghost btn-icon btn-sm"
                    onClick={() => handleDeleteClass(cls)}
                    title="Deactivate"
                    style={{ color: "var(--color-error-600)" }}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Class Modal */}
      <Modal
        isOpen={isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        title={editingClass ? "Edit Class" : "Add Class"}
      >
        <form onSubmit={handleClassSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error" style={{ marginBottom: 16 }}>
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Class Name *</label>
              <input
                type="text"
                className="form-input"
                value={classFormData.name}
                onChange={(e) =>
                  setClassFormData({ ...classFormData, name: e.target.value })
                }
                placeholder="e.g., Mathematics 101"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Grade *</label>
                <input
                  type="text"
                  className="form-input"
                  value={classFormData.grade}
                  onChange={(e) =>
                    setClassFormData({ ...classFormData, grade: e.target.value })
                  }
                  placeholder="e.g., 9th"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Section</label>
                <input
                  type="text"
                  className="form-input"
                  value={classFormData.section}
                  onChange={(e) =>
                    setClassFormData({ ...classFormData, section: e.target.value })
                  }
                  placeholder="e.g., A"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Academic Year *</label>
              <input
                type="text"
                className="form-input"
                value={classFormData.academic_year}
                onChange={(e) =>
                  setClassFormData({ ...classFormData, academic_year: e.target.value })
                }
                placeholder="e.g., 2024-25"
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsClassModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <span className="spinner" />
              ) : editingClass ? (
                "Update"
              ) : (
                "Create"
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Students Modal */}
      <Modal
        isOpen={isStudentsModalOpen}
        onClose={() => setIsStudentsModalOpen(false)}
        title={`Students in ${selectedClass?.name || ""}`}
      >
        <div className="modal-body">
          {loadingStudents ? (
            <div className="empty-state" style={{ padding: "var(--spacing-6)" }}>
              <div className="spinner" style={{ margin: "0 auto" }} />
              <p>Loading students...</p>
            </div>
          ) : (
            <>
              {/* Add students section */}
              {availableStudents.length > 0 && (
                <div style={{ marginBottom: "var(--spacing-6)" }}>
                  <h4 className="text-sm font-medium" style={{ marginBottom: "var(--spacing-2)" }}>
                    Add Students
                  </h4>
                  <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
                    <select
                      className="form-select"
                      style={{ flex: 1, minWidth: 200 }}
                      multiple
                      size={4}
                      value={selectedStudentIds}
                      onChange={(e) => {
                        const selected = Array.from(
                          e.target.selectedOptions,
                          (opt) => opt.value
                        );
                        setSelectedStudentIds(selected);
                      }}
                    >
                      {availableStudents.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.student_id} - {student.first_name} {student.last_name}
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn btn-primary"
                      onClick={handleAddStudents}
                      disabled={selectedStudentIds.length === 0}
                    >
                      <UserPlus size={16} />
                      Add Selected
                    </button>
                  </div>
                  <p className="text-xs text-muted" style={{ marginTop: "var(--spacing-1)" }}>
                    Hold Ctrl/Cmd to select multiple students
                  </p>
                </div>
              )}

              {/* Current students list */}
              <h4 className="text-sm font-medium" style={{ marginBottom: "var(--spacing-2)" }}>
                Enrolled Students ({classStudents.length})
              </h4>
              {classStudents.length === 0 ? (
                <div className="empty-state" style={{ padding: "var(--spacing-4)" }}>
                  <p>No students enrolled in this class</p>
                </div>
              ) : (
                <div className="table-container" style={{ maxHeight: 300, overflow: "auto" }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th style={{ width: 60 }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map((student) => (
                        <tr key={student.id}>
                          <td>{student.student_id}</td>
                          <td>
                            {student.first_name} {student.last_name}
                          </td>
                          <td>
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => handleRemoveStudent(student.id)}
                              title="Remove from class"
                              style={{ color: "var(--color-error-600)" }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          <button
            className="btn btn-secondary"
            onClick={() => setIsStudentsModalOpen(false)}
          >
            Close
          </button>
        </div>
      </Modal>
    </div>
  );
}
