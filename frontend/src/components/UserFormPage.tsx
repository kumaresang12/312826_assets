import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { User, UserCreate, UserUpdate, Project, UserRole, UserStatus } from "../types";
import { getUser, createUser, updateUser, deleteUser, getProjects, updateUserProjects } from "../api-client";

const AVATAR_COLORS = [
  "#818CF8",
  "#F472B6",
  "#34D399",
  "#FBBF24",
  "#60A5FA",
  "#F87171",
];

const STATUS_OPTIONS: { value: UserStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
];

function getStatusClass(status: string): string {
  return status;
}

function UserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [showRemoveModal, setShowRemoveModal] = useState(false);

  // Form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("member");
  const [status, setStatus] = useState<UserStatus>("active");
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [assignedProjectIds, setAssignedProjectIds] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const projectsData = await getProjects();
      setAllProjects(projectsData.projects);

      if (isEdit && id) {
        const userData = await getUser(id);
        setUser(userData);
        setFullName(userData.full_name);
        setEmail(userData.email);
        setRole(userData.role);
        setStatus(userData.status);
        setAvatarColor(userData.avatar_color);
        setAssignedProjectIds(userData.project_ids);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      alert("Full name is required");
      return;
    }
    if (!email.trim()) {
      alert("Email is required");
      return;
    }
    // Basic email validation
    if (!email.includes("@")) {
      alert("Please enter a valid email address");
      return;
    }

    setSaving(true);
    try {
      if (isEdit && id) {
        const data: UserUpdate = {
          full_name: fullName,
          email,
          role,
          status,
          avatar_color: avatarColor,
        };
        await updateUser(id, data);
        // Update project assignments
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
        // Assign projects to new user
        if (assignedProjectIds.length > 0) {
          await updateUserProjects(newUser.id, assignedProjectIds);
        }
      }
      navigate("/users");
    } catch (error) {
      console.error("Failed to save user:", error);
      alert("Failed to save user");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (!id) return;
    try {
      await deleteUser(id);
      navigate("/users");
    } catch (error) {
      console.error("Failed to remove user:", error);
    }
  }

  function toggleProject(projectId: string) {
    setAssignedProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  }

  function getAssignedProjects() {
    return allProjects.filter((p) => assignedProjectIds.includes(p.id));
  }

  function getTotalTasksAssigned(): number {
    const assignedProjects = getAssignedProjects();
    return assignedProjects.reduce(
      (sum, p) => sum + p.task_summary.total,
      0
    );
  }

  if (loading) {
    return (
      <div className="form-page">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  const assignedProjects = getAssignedProjects();

  return (
    <div className="form-page" style={{ backgroundColor: "#F9FAFB" }}>
      {/* Header */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          marginLeft: "-24px",
          marginRight: "-24px",
          marginTop: "-24px",
          padding: "20px 40px",
          borderBottom: "1px solid #E5E7EB",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div className="form-breadcrumb" style={{ marginBottom: 0 }}>
            <Link to="/users">Users</Link>
            <span>/</span>
            <strong style={{ color: "#111827" }}>
              {isEdit ? "Edit user" : "Add user"}
            </strong>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <span
              style={{
                padding: "6px 16px",
                borderRadius: "4px",
                fontSize: "12px",
                backgroundColor: !isEdit ? "#EEF2FF" : "#F3F4F6",
                color: !isEdit ? "#6366F1" : "#9CA3AF",
              }}
            >
              Add
            </span>
            <span
              style={{
                padding: "6px 16px",
                borderRadius: "4px",
                fontSize: "12px",
                backgroundColor: isEdit ? "#EEF2FF" : "#F3F4F6",
                color: isEdit ? "#6366F1" : "#9CA3AF",
              }}
            >
              Edit
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "24px" }}>
        {/* Left Column - User Details */}
        <div style={{ width: "560px" }}>
          <form onSubmit={handleSubmit}>
            <div className="form-card">
              <div
                style={{
                  paddingBottom: "12px",
                  borderBottom: "1px solid #E5E7EB",
                  marginBottom: "16px",
                }}
              >
                <h2 className="form-card-title" style={{ marginBottom: 0 }}>
                  User details
                </h2>
              </div>

              <div className="form-group">
                <label className="form-label required">Full name</label>
                <input
                  type="text"
                  className="form-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  style={{
                    height: "42px",
                    borderWidth: "2px",
                    borderColor: fullName ? "#6366F1" : "#D1D5DB",
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  style={{ height: "42px", borderWidth: "2px" }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    type="button"
                    onClick={() => setRole("admin")}
                    style={{
                      flex: 1,
                      height: "42px",
                      borderRadius: "4px",
                      border: `2px solid ${role === "admin" ? "#6366F1" : "#E5E7EB"}`,
                      backgroundColor:
                        role === "admin" ? "#EEF2FF" : "#FFFFFF",
                      color: role === "admin" ? "#4338CA" : "#6B7280",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("member")}
                    style={{
                      flex: 1,
                      height: "42px",
                      borderRadius: "4px",
                      border: `2px solid ${role === "member" ? "#6366F1" : "#E5E7EB"}`,
                      backgroundColor:
                        role === "member" ? "#EEF2FF" : "#FFFFFF",
                      color: role === "member" ? "#4338CA" : "#6B7280",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Member
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as UserStatus)}
                  style={{ height: "42px", borderWidth: "2px" }}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Avatar color</label>
                <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setAvatarColor(color)}
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "50%",
                        backgroundColor: color,
                        border:
                          avatarColor === color
                            ? "2px solid #6366F1"
                            : "none",
                        cursor: "pointer",
                        outline:
                          avatarColor === color
                            ? "2px solid white"
                            : "none",
                        outlineOffset: "-3px",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Remove User (Edit mode only) */}
              {isEdit && user?.status !== "pending" && (
                <div
                  style={{
                    backgroundColor: "#FFF1F2",
                    border: "1px solid #FCA5A5",
                    borderRadius: "4px",
                    padding: "12px 16px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: "16px",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 700,
                        color: "#991B1B",
                        marginBottom: "4px",
                      }}
                    >
                      Remove user
                    </div>
                    <div style={{ fontSize: "12px", color: "#9CA3AF" }}>
                      This will revoke access and unassign all projects.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRemoveModal(true)}
                    className="btn-danger"
                    style={{ height: "28px", fontSize: "12px", padding: "0 12px" }}
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Actions */}
              <div className="form-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate("/users")}
                  style={{ minWidth: "88px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={saving}
                  style={{ minWidth: "120px" }}
                >
                  {saving ? "Saving..." : "Save user"}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Right Column - Assign Projects */}
        <div style={{ flex: 1 }}>
          <div className="form-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingBottom: "12px",
                borderBottom: "1px solid #E5E7EB",
                marginBottom: "16px",
              }}
            >
              <h2 className="form-card-title" style={{ marginBottom: 0 }}>
                Assign projects
              </h2>
              <span style={{ fontSize: "12px", color: "#9CA3AF" }}>
                {assignedProjectIds.length} of {allProjects.length} assigned
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {allProjects.map((project) => {
                const isAssigned = assignedProjectIds.includes(project.id);
                return (
                  <div
                    key={project.id}
                    onClick={() => toggleProject(project.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "12px 16px",
                      borderRadius: "4px",
                      border: `1px solid ${isAssigned ? "#86EFAC" : "#E5E7EB"}`,
                      backgroundColor: isAssigned ? "#F0FDF4" : "#FFFFFF",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        width: "14px",
                        height: "14px",
                        borderRadius: "4px",
                        backgroundColor:
                          project.status === "on_track"
                            ? "#6366F1"
                            : project.status === "at_risk"
                              ? "#F472B6"
                              : project.status === "planning"
                                ? "#FBBF24"
                                : "#34D399",
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          fontSize: "13px",
                          color: isAssigned ? "#111827" : "#9CA3AF",
                        }}
                      >
                        {project.name}
                      </div>
                    </div>
                    <span
                      className={`status-badge ${getStatusClass(project.status.replace("_", "-"))}`}
                      style={{
                        opacity: isAssigned ? 1 : 0.5,
                        fontSize: "11px",
                        padding: "4px 8px",
                      }}
                    >
                      {project.status === "on_track"
                        ? "On track"
                        : project.status === "at_risk"
                          ? "At risk"
                          : project.status === "overdue"
                            ? "Overdue"
                            : "Planning"}
                    </span>
                    <span
                      style={{
                        fontSize: "12px",
                        color: isAssigned ? "#9CA3AF" : "#D1D5DB",
                        minWidth: "80px",
                      }}
                    >
                      {project.due_date
                        ? new Date(project.due_date).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric", year: "numeric" }
                          )
                        : "—"}
                    </span>
                    <span
                      style={{
                        fontSize: "12px",
                        color: isAssigned ? "#9CA3AF" : "#D1D5DB",
                        minWidth: "70px",
                      }}
                    >
                      {project.task_summary.completed}/{project.task_summary.total} tasks
                    </span>
                    <div
                      style={{
                        width: "44px",
                        height: "24px",
                        borderRadius: "12px",
                        backgroundColor: isAssigned ? "#6366F1" : "#E5E7EB",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: isAssigned ? "flex-end" : "flex-start",
                        padding: "2px",
                      }}
                    >
                      <div
                        style={{
                          width: "20px",
                          height: "20px",
                          borderRadius: "50%",
                          backgroundColor: "#FFFFFF",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary */}
            <div
              style={{
                backgroundColor: "#F9FAFB",
                border: "1px solid #E5E7EB",
                borderRadius: "4px",
                padding: "12px 16px",
                marginTop: "24px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "8px",
                }}
              >
                <span style={{ fontSize: "12px", color: "#6B7280" }}>
                  Assigned to
                </span>
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    color: "#111827",
                  }}
                >
                  {assignedProjects.length > 0
                    ? assignedProjects.map((p) => p.name).join(", ")
                    : "None"}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "12px", color: "#6B7280" }}>
                  Total tasks assigned
                </span>
                <span
                  style={{
                    fontSize: "20px",
                    fontWeight: 700,
                    color: "#6366F1",
                  }}
                >
                  {getTotalTasksAssigned()}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="form-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => navigate("/users")}
                style={{ minWidth: "88px" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="btn-primary"
                disabled={saving}
                style={{ minWidth: "108px" }}
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Remove Modal */}
      {showRemoveModal && (
        <div className="modal-overlay" onClick={() => setShowRemoveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Remove User</h2>
            <p className="modal-text">
              This will revoke access and unassign all projects. Are you sure?
            </p>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setShowRemoveModal(false)}
              >
                Cancel
              </button>
              <button className="btn-danger" onClick={handleRemove}>
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserFormPage;
