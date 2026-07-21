import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  getUser,
  getAssignableProjects,
  getUserProjects,
  createUser,
  updateUser,
  updateUserProjects,
  deleteUser,
} from "../api-client";
import type { UserCreate, UserUpdate, UserRole, UserStatus, ProjectAssignment } from "../types";
import { StatusBadge } from "./StatusBadge";
import { ConfirmDialog } from "./ConfirmDialog";

const avatarColors = [
  "#818CF8", // purple
  "#F472B6", // pink
  "#34D399", // green
  "#FBBF24", // yellow
  "#60A5FA", // blue
  "#F87171", // red
];

// Status display values from design
const projectStatusColors: Record<string, string> = {
  on_track: "#34D399",
  at_risk: "#FBBF24",
  overdue: "#EF4444",
  planning: "#9CA3AF",
};

export function UserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [allProjects, setAllProjects] = useState<ProjectAssignment[]>([]);

  // Form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("member");
  const [status, setStatus] = useState<UserStatus>("active");
  const [avatarColor, setAvatarColor] = useState(avatarColors[0]);
  const [assignedProjectIds, setAssignedProjectIds] = useState<string[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const projects = await getAssignableProjects();
        setAllProjects(projects);

        if (id) {
          const userData = await getUser(id);
          const userProjects = await getUserProjects(id);
          setFullName(userData.full_name);
          setEmail(userData.email);
          setRole(userData.role);
          setStatus(userData.status);
          setAvatarColor(userData.avatar_color);
          setAssignedProjectIds(userProjects);
        }
      } catch (err) {
        setError("Failed to load data");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const toggleProject = (projectId: string) => {
    setAssignedProjectIds(prev =>
      prev.includes(projectId)
        ? prev.filter(id => id !== projectId)
        : [...prev, projectId]
    );
  };

  const selectedProjects = allProjects.filter(p => assignedProjectIds.includes(p.id));
  const totalTasks = selectedProjects.reduce((sum, p) => sum + p.total_tasks, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError("Full name is required");
      return;
    }
    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      if (isEditMode && id) {
        const data: UserUpdate = {
          full_name: fullName,
          email,
          role,
          status,
          avatar_color: avatarColor,
        };
        await updateUser(id, data);
        await updateUserProjects(id, assignedProjectIds);
      } else {
        const data: UserCreate = {
          full_name: fullName,
          email,
          role,
          status,
          avatar_color: avatarColor,
        };
        const newUser = await createUser(data);
        await updateUserProjects(newUser.id, assignedProjectIds);
      }
      navigate("/users");
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Failed to save user";
      setError(errorMessage);
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteUser(id);
      navigate("/users");
    } catch (err) {
      setError("Failed to delete user");
      console.error(err);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="form-page">
      {/* Header */}
      <header className="form-header">
        <div className="breadcrumb">
          <Link to="/users" className="breadcrumb-link">Users</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">
            {isEditMode ? "Edit user" : "Add user"}
          </span>
        </div>

        <div className="form-header-tabs">
          <button className={`form-header-tab ${!isEditMode ? "active" : ""}`}>
            Add
          </button>
          <button className={`form-header-tab ${isEditMode ? "active" : ""}`}>
            Edit
          </button>
        </div>
      </header>

      {error && (
        <div style={{ padding: "16px 40px", color: "#EF4444" }}>{error}</div>
      )}

      {/* Form Content */}
      <div className="form-content">
        {/* Left Panel - User Details */}
        <div className="form-panel details-panel">
          <div className="form-panel-header">
            <h2 className="form-panel-title">User details</h2>
          </div>

          <form onSubmit={handleSubmit} id="user-form">
            <div className="form-panel-body">
              <div className="form-group">
                <label className="form-label">Full name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <div className="radio-group">
                  <div
                    className={`radio-option ${role === "admin" ? "selected" : ""}`}
                    onClick={() => setRole("admin")}
                  >
                    Admin
                  </div>
                  <div
                    className={`radio-option ${role === "member" ? "selected" : ""}`}
                    onClick={() => setRole("member")}
                  >
                    Member
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as UserStatus)}
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Avatar color</label>
                <div className="color-picker">
                  {avatarColors.map((color) => (
                    <div
                      key={color}
                      className={`color-option ${avatarColor === color ? "selected" : ""}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setAvatarColor(color)}
                    />
                  ))}
                </div>
              </div>

              {/* Remove User (edit mode only) */}
              {isEditMode && (
                <div className="danger-zone">
                  <div className="danger-zone-text">
                    <h4>Remove user</h4>
                    <p>This will revoke access and unassign all projects.</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="form-panel-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate("/users")}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save user"}
              </button>
            </div>
          </form>
        </div>

        {/* Right Panel - Assign Projects */}
        <div className="form-panel assignment-panel">
          <div className="form-panel-header">
            <h2 className="form-panel-title">Assign projects</h2>
            <span className="assignment-count">
              {assignedProjectIds.length} of {allProjects.length} assigned
            </span>
          </div>

          <div className="form-panel-body" style={{ padding: 0 }}>
            <div className="assignment-list">
              {allProjects.map((project) => {
                const isSelected = assignedProjectIds.includes(project.id);
                return (
                  <div
                    key={project.id}
                    className={`assignment-item ${isSelected ? "selected" : ""}`}
                    onClick={() => toggleProject(project.id)}
                  >
                    <div
                      className="assignment-item-dot"
                      style={{
                        backgroundColor: isSelected
                          ? projectStatusColors[project.status] || "#6366F1"
                          : "#9CA3AF",
                      }}
                    />
                    <div className="assignment-item-info">
                      <span className={`assignment-item-name ${!isSelected ? "muted" : ""}`}>
                        {project.name}
                      </span>
                    </div>
                    <div className="assignment-item-meta">
                      <div className="assignment-item-status">
                        <StatusBadge status={isSelected ? project.status as "on_track" : "planning"} />
                      </div>
                      <span className={`assignment-item-date ${!isSelected ? "muted" : ""}`}>
                        {new Date(project.due_date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                      <span className={`assignment-item-tasks ${!isSelected ? "muted" : ""}`}>
                        {project.completed_tasks}/{project.total_tasks} tasks
                      </span>
                    </div>
                    <div
                      className={`assignment-toggle ${isSelected ? "on" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleProject(project.id);
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Assignment Summary */}
            <div className="assignment-summary">
              <div className="assignment-summary-left">
                <span className="assignment-summary-label">Assigned to</span>
                <span className="assignment-summary-value">
                  {selectedProjects.length > 0
                    ? selectedProjects.map(p => p.name).join(", ")
                    : "No projects assigned"}
                </span>
              </div>
              <div className="assignment-summary-right">
                <span className="assignment-total-label">Total tasks assigned</span>
                <div className="assignment-total-value">{totalTasks}</div>
              </div>
            </div>
          </div>

          <div className="form-panel-footer">
            <div className="form-panel-footer-right">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate("/users")}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="user-form"
                className="btn btn-primary"
                disabled={saving}
                style={{ marginLeft: "12px" }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <ConfirmDialog
          title="Remove User"
          message="Are you sure you want to remove this user? They will be unassigned from all projects and their access will be revoked."
          confirmLabel="Remove"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
          danger
        />
      )}
    </div>
  );
}
