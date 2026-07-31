import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { Project, ProjectCreate, ProjectUpdate, User, ProjectStatus } from "../types";
import { getProject, createProject, updateProject, deleteProject, getUsers } from "../api-client";

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: "on_track", label: "On track" },
  { value: "at_risk", label: "At risk" },
  { value: "overdue", label: "Overdue" },
  { value: "planning", label: "Planning" },
];

function getInitials(name: string): string {
  const parts = name.split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0].substring(0, 2).toUpperCase();
}

function ProjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [project, setProject] = useState<Project | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("planning");
  const [dueDate, setDueDate] = useState("");
  const [memberIds, setMemberIds] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const usersData = await getUsers();
      setAllUsers(usersData.users.filter((u) => u.status === "active"));

      if (isEdit && id) {
        const projectData = await getProject(id);
        setProject(projectData);
        setName(projectData.name);
        setDescription(projectData.description || "");
        setStatus(projectData.status);
        setDueDate(projectData.due_date || "");
        setMemberIds(projectData.members.map((m) => m.id));
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      alert("Project name is required");
      return;
    }

    setSaving(true);
    try {
      if (isEdit && id) {
        const data: ProjectUpdate = {
          name,
          description: description || undefined,
          status,
          due_date: dueDate || undefined,
          member_ids: memberIds,
        };
        await updateProject(id, data);
      } else {
        const data: ProjectCreate = {
          name,
          description: description || undefined,
          status,
          due_date: dueDate || undefined,
          member_ids: memberIds,
        };
        await createProject(data);
      }
      navigate("/projects");
    } catch (error) {
      console.error("Failed to save project:", error);
      alert("Failed to save project");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    try {
      await deleteProject(id);
      navigate("/projects");
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
  }

  function toggleMember(userId: string) {
    setMemberIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function getSelectedMembers() {
    return allUsers.filter((u) => memberIds.includes(u.id));
  }

  function getAvailableMembers() {
    return allUsers.filter((u) => !memberIds.includes(u.id));
  }

  if (loading) {
    return (
      <div className="form-page">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  const selectedMembers = getSelectedMembers();
  const availableMembers = getAvailableMembers();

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
        <div className="form-breadcrumb" style={{ marginBottom: 0 }}>
          <Link to="/projects">Projects</Link>
          <span>/</span>
          <strong style={{ color: "#111827" }}>
            {isEdit && project
              ? `Edit — ${project.name}`
              : "New project"}
          </strong>
        </div>
      </div>

      <div
        style={{
          maxWidth: "800px",
          margin: "0 auto",
        }}
      >
        <form onSubmit={handleSubmit}>
          {/* Main Card */}
          <div className="form-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                paddingBottom: "16px",
                borderBottom: "1px solid #E5E7EB",
              }}
            >
              <h2 className="form-card-title" style={{ marginBottom: 0 }}>
                Project details
              </h2>
              <div style={{ display: "flex", gap: "8px" }}>
                <span
                  style={{
                    padding: "6px 16px",
                    borderRadius: "4px",
                    fontSize: "12px",
                    backgroundColor: isEdit ? "#EEF2FF" : "#F3F4F6",
                    color: isEdit ? "#6366F1" : "#9CA3AF",
                  }}
                >
                  Update
                </span>
                <span
                  style={{
                    padding: "6px 16px",
                    borderRadius: "4px",
                    fontSize: "12px",
                    backgroundColor: !isEdit ? "#EEF2FF" : "#F3F4F6",
                    color: !isEdit ? "#6366F1" : "#9CA3AF",
                  }}
                >
                  Create
                </span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label required">Project name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter project name"
                style={{
                  height: "42px",
                  borderWidth: "2px",
                  borderColor: name ? "#6366F1" : "#D1D5DB",
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter project description"
                rows={3}
                style={{ borderWidth: "2px" }}
              />
            </div>

            <div className="inline-row" style={{ marginBottom: "16px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  style={{ height: "42px", borderWidth: "2px" }}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Due date</label>
                <input
                  type="date"
                  className="date-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  style={{ height: "42px", borderWidth: "2px" }}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Members</label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 12px",
                  border: "2px solid #D1D5DB",
                  borderRadius: "4px",
                  minHeight: "42px",
                  flexWrap: "wrap",
                }}
              >
                {selectedMembers.map((member) => (
                  <div
                    key={member.id}
                    className="avatar lg"
                    style={{ backgroundColor: member.avatar_color }}
                    title={member.full_name}
                  >
                    {getInitials(member.full_name)}
                  </div>
                ))}
                <div style={{ position: "relative" }}>
                  <button
                    type="button"
                    onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                    style={{
                      width: "26px",
                      height: "26px",
                      borderRadius: "50%",
                      backgroundColor: "#F3F4F6",
                      border: "1px dashed #D1D5DB",
                      color: "#9CA3AF",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "14px",
                    }}
                  >
                    +
                  </button>
                  {showMemberDropdown && (
                    <div className="member-dropdown-menu">
                      {availableMembers.length === 0 ? (
                        <div
                          style={{
                            padding: "12px",
                            color: "#9CA3AF",
                            fontSize: "12px",
                          }}
                        >
                          No more members available
                        </div>
                      ) : (
                        availableMembers.map((user) => (
                          <div
                            key={user.id}
                            className="member-dropdown-item"
                            onClick={() => {
                              toggleMember(user.id);
                              setShowMemberDropdown(false);
                            }}
                          >
                            <div
                              className="avatar"
                              style={{ backgroundColor: user.avatar_color }}
                            >
                              {getInitials(user.full_name)}
                            </div>
                            <span>{user.full_name}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
                {selectedMembers.length === 0 && (
                  <span style={{ color: "#9CA3AF", fontSize: "13px" }}>
                    Add member…
                  </span>
                )}
              </div>
              {/* Remove member chips on click */}
              {selectedMembers.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "8px",
                  }}
                >
                  {selectedMembers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleMember(member.id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "4px 8px",
                        backgroundColor: "#F3F4F6",
                        border: "none",
                        borderRadius: "4px",
                        fontSize: "12px",
                        cursor: "pointer",
                      }}
                    >
                      {member.full_name}
                      <span style={{ color: "#9CA3AF" }}>×</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Task Summary (Edit mode only) */}
            {isEdit && project && (
              <div
                style={{
                  backgroundColor: "#F9FAFB",
                  border: "1px solid #E5E7EB",
                  borderRadius: "4px",
                  padding: "12px 16px",
                  marginBottom: "16px",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: "#6B7280",
                    marginBottom: "8px",
                  }}
                >
                  Task summary
                </div>
                <div style={{ display: "flex", gap: "32px" }}>
                  <span style={{ fontSize: "13px", color: "#374151" }}>
                    {project.task_summary.completed} completed
                  </span>
                  <span style={{ fontSize: "13px", color: "#374151" }}>
                    {project.task_summary.in_progress} in progress
                  </span>
                  <span style={{ fontSize: "13px", color: "#EF4444" }}>
                    {project.task_summary.overdue} overdue
                  </span>
                </div>
                <div
                  style={{
                    height: "6px",
                    backgroundColor: "#E5E7EB",
                    borderRadius: "3px",
                    marginTop: "8px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${project.progress}%`,
                      backgroundColor: "#6366F1",
                      borderRadius: "3px",
                    }}
                  />
                </div>
              </div>
            )}

            {/* Danger Zone (Edit mode only) */}
            {isEdit && (
              <div
                style={{
                  backgroundColor: "#FFF1F2",
                  border: "1px solid #FCA5A5",
                  borderRadius: "4px",
                  padding: "12px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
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
                    Danger zone
                  </div>
                  <div style={{ fontSize: "12px", color: "#9CA3AF" }}>
                    Deleting this project will permanently remove all tasks and
                    data.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="btn-danger"
                  style={{ height: "30px", fontSize: "12px" }}
                >
                  Delete
                </button>
              </div>
            )}

            {/* Actions */}
            <div className="form-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => navigate("/projects")}
                style={{ minWidth: "100px" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={saving}
                style={{ minWidth: "152px" }}
              >
                {saving
                  ? "Saving..."
                  : isEdit
                    ? "Save changes"
                    : "Create project"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Delete Project</h2>
            <p className="modal-text">
              Are you sure you want to delete this project? This will
              permanently remove all tasks and data.
            </p>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </button>
              <button className="btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectFormPage;
