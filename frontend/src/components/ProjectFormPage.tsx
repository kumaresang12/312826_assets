import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  getProject,
  createProject,
  updateProject,
  deleteProject,
  getUsers,
} from "../api-client";
import type {
  ProjectWithDetails,
  ProjectCreate,
  ProjectUpdate,
  UserWithProjects,
  ProjectStatus,
} from "../types";
import Avatar from "./Avatar";
import ConfirmModal from "./ConfirmModal";

// Simple chevron down icon
const ChevronDownIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    style={{ flexShrink: 0 }}
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

interface FormData {
  name: string;
  description: string;
  status: ProjectStatus;
  due_date: string;
  member_ids: string[];
}

export default function ProjectFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    description: "",
    status: "planning",
    due_date: "",
    member_ids: [],
  });
  const [project, setProject] = useState<ProjectWithDetails | null>(null);
  const [users, setUsers] = useState<UserWithProjects[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [errors, setErrors] = useState<{ name?: string }>({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const usersData = await getUsers();
        // Filter out pending users
        setUsers(usersData.filter((u) => u.status === "active"));

        if (isEdit && id) {
          const projectData = await getProject(id);
          setProject(projectData);
          setFormData({
            name: projectData.name,
            description: projectData.description || "",
            status: projectData.status,
            due_date: projectData.due_date,
            member_ids: projectData.members.map((m) => m.id),
          });
        }
      } catch (error) {
        console.error("Failed to load data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, isEdit]);

  const validate = (): boolean => {
    const newErrors: { name?: string } = {};
    if (!formData.name.trim()) {
      newErrors.name = "Project name is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        const updateData: ProjectUpdate = {
          name: formData.name,
          description: formData.description || null,
          status: formData.status,
          due_date: formData.due_date,
          member_ids: formData.member_ids,
        };
        await updateProject(id, updateData);
      } else {
        const createData: ProjectCreate = {
          name: formData.name,
          description: formData.description || null,
          status: formData.status,
          due_date: formData.due_date,
          member_ids: formData.member_ids,
        };
        await createProject(createData);
      }
      navigate("/projects");
    } catch (error) {
      console.error("Failed to save project:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteProject(id);
      navigate("/projects");
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
  };

  const getInitials = (name: string): string => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const selectedMembers = users.filter((u) =>
    formData.member_ids.includes(u.id)
  );
  const availableMembers = users.filter(
    (u) => !formData.member_ids.includes(u.id)
  );

  const addMember = (userId: string) => {
    setFormData((prev) => ({
      ...prev,
      member_ids: [...prev.member_ids, userId],
    }));
    setShowMemberDropdown(false);
  };

  const removeMember = (userId: string) => {
    setFormData((prev) => ({
      ...prev,
      member_ids: prev.member_ids.filter((memberId) => memberId !== userId),
    }));
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <>
      {/* Breadcrumb header */}
      <div className="form-breadcrumb">
        <Link to="/projects" className="form-breadcrumb-item">
          Projects
        </Link>
        <span className="form-breadcrumb-item">/</span>
        <span className="form-breadcrumb-item current">
          {isEdit ? `Edit — ${project?.name || ""}` : "Create"}
        </span>
      </div>

      {/* Form content */}
      <div className="form-content">
        <form onSubmit={handleSubmit} className="form-card full">
          <div className="form-card-header">
            <h2 className="form-card-title">Project details</h2>
            <div className="form-card-tabs">
              <span className={`form-tab ${isEdit ? "active" : ""}`}>
                Update
              </span>
              <span className={`form-tab ${!isEdit ? "active" : ""}`}>
                Create
              </span>
            </div>
          </div>

          <div className="form-card-body">
            {/* Project name */}
            <div className="form-group">
              <label className="form-label">
                Project name <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                style={{
                  borderColor: errors.name ? "#EF4444" : undefined,
                }}
              />
              {errors.name && (
                <span style={{ color: "#EF4444", fontSize: "12px" }}>
                  {errors.name}
                </span>
              )}
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
              />
            </div>

            {/* Status and Due date */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="form-select-wrapper">
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as ProjectStatus,
                      })
                    }
                  >
                    <option value="on_track">On track</option>
                    <option value="at_risk">At risk</option>
                    <option value="overdue">Overdue</option>
                    <option value="planning">Planning</option>
                  </select>
                  <span className="form-select-arrow">
                    <ChevronDownIcon />
                  </span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due date</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.due_date}
                  onChange={(e) =>
                    setFormData({ ...formData, due_date: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Members */}
            <div className="form-group">
              <label className="form-label">Members</label>
              <div className="members-field" style={{ position: "relative" }}>
                {selectedMembers.map((member) => (
                  <Avatar
                    key={member.id}
                    initials={getInitials(member.full_name)}
                    color={member.avatar_color}
                    size="md"
                    style={{ cursor: "pointer" }}
                  />
                ))}
                <button
                  type="button"
                  className="members-field-add"
                  onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                >
                  +
                </button>
                <span
                  className="members-field-text"
                  onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                >
                  Add member…
                </span>

                {/* Member dropdown */}
                {showMemberDropdown && availableMembers.length > 0 && (
                  <div className="member-dropdown">
                    {availableMembers.map((user) => (
                      <div
                        key={user.id}
                        className="member-dropdown-item"
                        onClick={() => addMember(user.id)}
                      >
                        <Avatar
                          initials={getInitials(user.full_name)}
                          color={user.avatar_color}
                          size="md"
                        />
                        <div>
                          <div className="member-dropdown-name">
                            {user.full_name}
                          </div>
                          <div className="member-dropdown-email">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Show selected members as removable chips */}
              {selectedMembers.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    marginTop: "8px",
                    flexWrap: "wrap",
                  }}
                >
                  {selectedMembers.map((member) => (
                    <span
                      key={member.id}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "4px 8px",
                        background: "#F3F4F6",
                        borderRadius: "4px",
                        fontSize: "12px",
                      }}
                    >
                      {member.full_name}
                      <button
                        type="button"
                        onClick={() => removeMember(member.id)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#9CA3AF",
                          cursor: "pointer",
                          padding: "0",
                          marginLeft: "4px",
                        }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Task summary (edit mode only) */}
            {isEdit && project && (
              <div className="task-summary">
                <span className="task-summary-label">Task summary</span>
                <div className="task-summary-stats">
                  <span className="task-summary-stat">
                    {project.completed_tasks} completed
                  </span>
                  <span className="task-summary-stat">
                    {project.in_progress_tasks} in progress
                  </span>
                  <span className="task-summary-stat overdue">
                    {project.overdue_tasks} overdue
                  </span>
                </div>
                <div className="task-summary-progress">
                  <div
                    className="task-summary-progress-fill"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Danger zone (edit mode only) */}
            {isEdit && (
              <div className="danger-zone">
                <div className="danger-zone-content">
                  <span className="danger-zone-title">Danger zone</span>
                  <span className="danger-zone-text">
                    Deleting this project will permanently remove all tasks and
                    data.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setDeleteModal(true)}
                  style={{ padding: "6px 20px" }}
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          <div className="form-card-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/projects")}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : isEdit ? "Save changes" : "Create"}
            </button>
          </div>
        </form>
      </div>

      {/* Delete confirmation modal */}
      <ConfirmModal
        open={deleteModal}
        title="Delete Project"
        message={`Are you sure you want to delete "${project?.name}"? This will permanently remove all tasks and data.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(false)}
        danger
      />
    </>
  );
}
