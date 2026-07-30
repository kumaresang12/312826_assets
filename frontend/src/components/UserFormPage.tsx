import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type {
  User,
  UserRole,
  UserStatus,
  Project,
  CreateUserRequest,
  UpdateUserRequest,
} from "../types";
import {
  getUser,
  getProjects,
  createUser,
  updateUser,
  deleteUser,
} from "../api-client";

// Available avatar colors
const AVATAR_COLORS = [
  "#6366F1",
  "#818CF8",
  "#F472B6",
  "#34D399",
  "#60A5FA",
  "#A78BFA",
  "#F97316",
  "#10B981",
  "#EF4444",
  "#8B5CF6",
  "#FBBF24",
];

// Get status badge style
function getStatusBadgeClass(status: string): string {
  const classes: Record<string, string> = {
    on_track: "on-track",
    at_risk: "at-risk",
    overdue: "overdue",
    planning: "planning",
  };
  return classes[status] || "planning";
}

// Status label
function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    on_track: "On track",
    at_risk: "At risk",
    overdue: "Overdue",
    planning: "Planning",
  };
  return labels[status] || status;
}

// Get initials from name
function getInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0]?.slice(0, 2).toUpperCase() || "??";
}

// Avatar preview component
function AvatarPreview({
  name,
  color,
}: {
  name: string;
  color: string;
}) {
  return (
    <div
      className="avatar avatar-lg"
      style={{ backgroundColor: color, marginRight: "8px" }}
    >
      {getInitials(name || "New User")}
    </div>
  );
}

// Delete confirmation modal
function DeleteModal({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">Remove User</h3>
        <p className="modal-text">
          Are you sure you want to remove this user? This will revoke their
          access and unassign them from all projects.
        </p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}

interface FormData {
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  project_ids: string[];
}

function UserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState<FormData>({
    full_name: "",
    email: "",
    role: "member",
    status: "pending",
    avatar_color: AVATAR_COLORS[0],
    project_ids: [],
  });

  const [, setUser] = useState<User | null>(null);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      // Always load projects
      const projectsData = await getProjects();
      setAllProjects(projectsData.projects);

      if (isEditMode && id) {
        const userData = await getUser(id);
        setUser(userData);

        setFormData({
          full_name: userData.full_name,
          email: userData.email,
          role: userData.role,
          status: userData.status,
          avatar_color: userData.avatar_color,
          project_ids: userData.assigned_projects.map((p) => p.id),
        });
      }
    } catch (err) {
      console.error("Failed to load data:", err);
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formData.full_name.trim()) {
      setError("Full name is required");
      return;
    }

    if (!formData.email.trim()) {
      setError("Email is required");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return;
    }

    try {
      setSaving(true);
      setError(null);

      if (isEditMode && id) {
        const updateData: UpdateUserRequest = {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatar_color: formData.avatar_color,
          project_ids: formData.project_ids,
        };
        await updateUser(id, updateData);
      } else {
        const createData: CreateUserRequest = {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatar_color: formData.avatar_color,
          project_ids: formData.project_ids,
        };
        await createUser(createData);
      }

      navigate("/users");
    } catch (err) {
      console.error("Failed to save user:", err);
      setError("Failed to save user");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    try {
      await deleteUser(id);
      navigate("/users");
    } catch (err) {
      console.error("Failed to delete user:", err);
      setError("Failed to delete user");
    }
  }

  function toggleProjectAssignment(projectId: string) {
    setFormData((prev) => ({
      ...prev,
      project_ids: prev.project_ids.includes(projectId)
        ? prev.project_ids.filter((id) => id !== projectId)
        : [...prev.project_ids, projectId],
    }));
  }

  // Calculate total assigned tasks
  const totalAssignedTasks = allProjects
    .filter((p) => formData.project_ids.includes(p.id))
    .reduce((sum, p) => sum + p.task_count, 0);

  // Get assigned project names
  const assignedProjectNames = allProjects
    .filter((p) => formData.project_ids.includes(p.id))
    .map((p) => p.name)
    .join(", ");

  if (loading) {
    return (
      <div className="form-page">
        <div
          className="form-container"
          style={{ justifyContent: "center", alignItems: "center" }}
        >
          <span className="text-muted">Loading...</span>
        </div>
      </div>
    );
  }

  function formatDate(dateStr: string | null): string {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  return (
    <div className="form-page">
      {/* Breadcrumb */}
      <div className="form-breadcrumb">
        <Link to="/users" className="form-breadcrumb-link">
          Users
        </Link>
        <span className="form-breadcrumb-separator">/</span>
        <span className="form-breadcrumb-current">
          {isEditMode ? "Add / Edit user" : "Add / Edit user"}
        </span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-container">
          {/* Main form */}
          <div className="form-main">
            <div className="form-card">
              <div className="form-card-header">
                <h2 className="form-card-title">User details</h2>
                <div className="form-card-tabs">
                  <span
                    className={`form-card-tab ${!isEditMode ? "active" : ""}`}
                  >
                    Add
                  </span>
                  <span
                    className={`form-card-tab ${isEditMode ? "active" : ""}`}
                  >
                    Edit
                  </span>
                </div>
              </div>

              {error && (
                <div
                  className="text-danger mb-4"
                  style={{ fontSize: "13px" }}
                >
                  {error}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">
                  Full name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      full_name: e.target.value,
                    }))
                  }
                  placeholder="Enter full name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Email <span className="required">*</span>
                </label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="Enter email address"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <div className="radio-group">
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="role"
                      checked={formData.role === "admin"}
                      onChange={() =>
                        setFormData((prev) => ({ ...prev, role: "admin" }))
                      }
                    />
                    <span className="radio-circle" />
                    <span className="radio-label">Admin</span>
                  </label>
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="role"
                      checked={formData.role === "member"}
                      onChange={() =>
                        setFormData((prev) => ({ ...prev, role: "member" }))
                      }
                    />
                    <span className="radio-circle" />
                    <span className="radio-label">Member</span>
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={formData.status}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      status: e.target.value as UserStatus,
                    }))
                  }
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Avatar color</label>
                <div className="flex items-center">
                  <AvatarPreview
                    name={formData.full_name}
                    color={formData.avatar_color}
                  />
                  <div className="color-picker">
                    {AVATAR_COLORS.map((color) => (
                      <div
                        key={color}
                        className={`color-option ${formData.avatar_color === color ? "selected" : ""}`}
                        style={{ backgroundColor: color }}
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, avatar_color: color }))
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Remove user section (edit mode only) */}
            {isEditMode && (
              <div className="danger-zone">
                <div className="danger-zone-header">Remove user</div>
                <p className="danger-zone-text">
                  This will revoke access and unassign all projects.
                </p>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setShowDeleteModal(true)}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Sidebar - Project assignments */}
          <div className="form-sidebar">
            <div className="assignment-panel">
              <div className="assignment-header">
                <h3 className="assignment-title">Assign projects</h3>
                <span className="assignment-count">
                  {formData.project_ids.length} of {allProjects.length} assigned
                </span>
              </div>

              <div className="assignment-list">
                {allProjects.map((project) => {
                  const isAssigned = formData.project_ids.includes(project.id);
                  return (
                    <div
                      key={project.id}
                      className="assignment-item"
                      onClick={() => toggleProjectAssignment(project.id)}
                    >
                      <div
                        className={`assignment-checkbox ${isAssigned ? "checked" : ""}`}
                      />
                      <div className="assignment-info">
                        <div className="assignment-project-name">
                          {project.name}
                        </div>
                        <div className="assignment-meta">
                          <span
                            className={`status-badge ${getStatusBadgeClass(project.status)}`}
                            style={{ padding: "2px 6px", fontSize: "10px" }}
                          >
                            {getStatusLabel(project.status)}
                          </span>
                          <span>{formatDate(project.due_date)}</span>
                          <span>
                            {project.completed_task_count}/{project.task_count}{" "}
                            tasks
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="assignment-summary">
                <div className="assignment-summary-row">
                  <span className="assignment-summary-label">Assigned to</span>
                  <span className="assignment-summary-value">
                    {assignedProjectNames || "None"}
                  </span>
                </div>
                <div className="assignment-summary-row">
                  <span className="assignment-summary-label">
                    Total tasks assigned
                  </span>
                  <span className="assignment-summary-value primary">
                    {totalAssignedTasks}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Form actions */}
        <div className="form-actions">
          <Link to="/users" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save user"}
          </button>
        </div>
      </form>

      {/* Delete Modal */}
      {showDeleteModal && (
        <DeleteModal
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteModal(false)}
        />
      )}
    </div>
  );
}

export default UserFormPage;
