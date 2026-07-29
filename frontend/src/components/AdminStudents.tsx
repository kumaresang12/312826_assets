import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Users,
} from "lucide-react";
import type { Student, StudentCreate, StudentUpdate } from "../types";
import {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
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

export default function AdminStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<StudentCreate>({
    student_id: "",
    first_name: "",
    last_name: "",
    email: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Fetch students
  useEffect(() => {
    fetchStudents();
  }, [search, showInactive]);

  async function fetchStudents() {
    setLoading(true);
    try {
      const response = await getStudents(search || undefined, !showInactive);
      if (response.success) {
        setStudents(response.data);
      }
    } catch (err) {
      console.error("Error fetching students:", err);
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingStudent(null);
    setFormData({
      student_id: "",
      first_name: "",
      last_name: "",
      email: "",
    });
    setError("");
    setIsModalOpen(true);
  }

  function openEditModal(student: Student) {
    setEditingStudent(student);
    setFormData({
      student_id: student.student_id,
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email || "",
    });
    setError("");
    setIsModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (editingStudent) {
        const updateData: StudentUpdate = {
          student_id: formData.student_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email || undefined,
        };
        const response = await updateStudent(editingStudent.id, updateData);
        if (!response.success) {
          setError("Failed to update student");
          return;
        }
      } else {
        const response = await createStudent(formData);
        if (!response.success) {
          setError("Failed to create student");
          return;
        }
      }

      setIsModalOpen(false);
      fetchStudents();
    } catch (err) {
      console.error("Error saving student:", err);
      setError("An error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(student: Student) {
    if (
      !confirm(
        `Are you sure you want to deactivate ${student.first_name} ${student.last_name}?`
      )
    ) {
      return;
    }

    try {
      await deleteStudent(student.id);
      fetchStudents();
    } catch (err) {
      console.error("Error deleting student:", err);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student records</p>
      </div>

      {/* Actions */}
      <div className="card mb-6">
        <div
          className="flex items-center justify-between"
          style={{ flexWrap: "wrap", gap: "var(--spacing-4)" }}
        >
          <div className="flex gap-3" style={{ flex: 1 }}>
            <div style={{ position: "relative", flex: 1, maxWidth: 400 }}>
              <Search
                size={16}
                style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--color-gray-400)",
                }}
              />
              <input
                type="text"
                className="form-input"
                placeholder="Search students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: 36 }}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
              />
              Show inactive
            </label>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            Add Student
          </button>
        </div>
      </div>

      {/* Students Table */}
      <div className="card">
        {loading ? (
          <div className="empty-state">
            <div className="spinner" style={{ margin: "0 auto" }} />
            <p>Loading students...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            <Users className="empty-state-icon" size={48} />
            <h3 className="empty-state-title">No students found</h3>
            <p>
              {search
                ? "No students match your search"
                : "Add your first student to get started"}
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th style={{ width: 100 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>{student.student_id}</td>
                    <td>
                      {student.first_name} {student.last_name}
                    </td>
                    <td>{student.email || "-"}</td>
                    <td>
                      <span
                        className={`badge ${student.is_active ? "badge-present" : "badge-absent"}`}
                      >
                        {student.is_active ? "Active" : "Inactive"}
                      </span>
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
                        {student.is_active && (
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => handleDelete(student)}
                            title="Deactivate"
                            style={{ color: "var(--color-error-600)" }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingStudent ? "Edit Student" : "Add Student"}
      >
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error" style={{ marginBottom: 16 }}>
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Student ID *</label>
              <input
                type="text"
                className="form-input"
                value={formData.student_id}
                onChange={(e) =>
                  setFormData({ ...formData, student_id: e.target.value })
                }
                placeholder="e.g., S001"
                required
              />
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
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="student@school.edu"
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsModalOpen(false)}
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
              ) : editingStudent ? (
                "Update"
              ) : (
                "Create"
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
