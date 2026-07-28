import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getProjects,
  updateUserProjects,
} from "../api-client";
import type {
  UserWithProjects,
  UserCreate,
  UserUpdate,
  ProjectWithDetails,
  UserRole,
  UserStatus,
} from "../types";
import ConfirmModal from "./ConfirmModal";
import StatusBadge from "./StatusBadge";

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

// Simple check icon
const CheckIcon = () => (
  <svg
    width="10"
    height="10"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#FFFFFF"
    strokeWidth="3"
    style={{ flexShrink: 0 }}
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

interface FormData {
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  project_ids: string[];
}

const AVATAR_COLORS = [
  "#818CF8", // purple
  "#F472B6", // pink
  "#34D399", // teal
  "#FBBF24", // amber
  "#60A5FA", // blue
  "#F87171", // red
];

export default function UserFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [formData, setFormData] = useState<FormData>({
    full_name: "",
    email: "",
    role: "member",
    status: "active",
    avatar_color: AVATAR_COLORS[0],
    project_ids: [],
  });
  const [user, setUser] = useState<UserWithProjects | null>(null);
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [errors, setErrors] = useState<{
    full_name?: string;
    email?: string;
  }>({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const projectsData = await getProjects();
        setProjects(projectsData);

        if (isEdit && id) {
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
      } catch (error) {
        console.error("Failed to load data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, isEdit]);

  const validate = (): boolean => {
    const newErrors: { full_name?: string; email?: string } = {};
    if (!formData.full_name.trim()) {
      newErrors.full_name = "Full name is required";
    }
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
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
        const updateData: UserUpdate = {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatar_color: formData.avatar_color,
        };
        await updateUser(id, updateData);
        await updateUserProjects(id, formData.project_ids);
      } else {
        const createData: UserCreate = {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatar_color: formData.avatar_color,
        };
        const newUser = await createUser(createData);
        if (formData.project_ids.length > 0) {
          await updateUserProjects(newUser.id, formData.project_ids);
        }
      }
      navigate("/users");
    } catch (error) {
      console.error("Failed to save user:", error);
      if (error instanceof Error && error.message.includes("already exists")) {
        setErrors({ email: "A user with this email already exists" });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteUser(id);
      navigate("/users");
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  const toggleProject = (projectId: string) => {
    setFormData((prev) => ({
      ...prev,
      project_ids: prev.project_ids.includes(projectId)
        ? prev.project_ids.filter((pId) => pId !== projectId)
        : [...prev.project_ids, projectId],
    }));
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const assignedCount = formData.project_ids.length;
  const totalCount = projects.length;

  const selectedProjectNames = projects
    .filter((p) => formData.project_ids.includes(p.id))
    .map((p) => p.name)
    .join(", ");

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <>
      {/* Breadcrumb header */}
      <div className="form-breadcrumb">
        <Link to="/users" className="form-breadcrumb-item">
          Users
        </Link>
        <span className="form-breadcrumb-item">/</span>
        <span className="form-breadcrumb-item current">
          {isEdit ? "Edit user" : "Add user"}
        </span>
      </div>

      {/* Form content */}
      <div className="form-content">
        {/* Left panel - User details */}
        <form onSubmit={handleSubmit} className="form-card narrow">
          <div className="form-card-header">
            <h2 className="form-card-title">User details</h2>
          </div>

          <div className="form-card-body">
            {/* Full name */}
            <div className="form-group">
              <label className="form-label">
                Full name <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                value={formData.full_name}
                onChange={(e) =>
                  setFormData({ ...formData, full_name: e.target.value })
                }
                style={{
                  borderColor: errors.full_name ? "#EF4444" : undefined,
                }}
              />
              {errors.full_name && (
                <span style={{ color: "#EF4444", fontSize: "12px" }}>
                  {errors.full_name}
                </span>
              )}
            </div>

            {/* Email */}
            <div className="form-group">
              <label className="form-label">
                Email <span className="required">*</span>
              </label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                style={{
                  borderColor: errors.email ? "#EF4444" : undefined,
                }}
              />
              {errors.email && (
                <span style={{ color: "#EF4444", fontSize: "12px" }}>
                  {errors.email}
                </span>
              )}
            </div>

            {/* Role */}
            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="form-radio-group">
                <button
                  type="button"
                  className={`form-radio-option ${
                    formData.role === "admin" ? "selected" : ""
                  }`}
                  onClick={() => setFormData({ ...formData, role: "admin" })}
                >
                  Admin
                </button>
                <button
                  type="button"
                  className={`form-radio-option ${
                    formData.role === "member" ? "selected" : ""
                  }`}
                  onClick={() => setFormData({ ...formData, role: "member" })}
                >
                  Member
                </button>
              </div>
            </div>

            {/* Status */}
            <div className="form-group">
              <label className="form-label">Status</label>
              <div className="form-select-wrapper">
                <select
                  className="form-select"
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      status: e.target.value as UserStatus,
                    })
                  }
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                </select>
                <span className="form-select-arrow">
                  <ChevronDownIcon />
                </span>
              </div>
            </div>

            {/* Avatar color */}
            <div className="form-group">
              <label className="form-label">Avatar color</label>
              <div className="color-picker">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`color-option ${
                      formData.avatar_color === color ? "selected" : ""
                    }`}
                    style={{ background: color }}
                    onClick={() =>
                      setFormData({ ...formData, avatar_color: color })
                    }
                  />
                ))}
              </div>
            </div>

            {/* Remove user (edit mode only) */}
            {isEdit && (
              <div className="danger-zone">
                <div className="danger-zone-content">
                  <span className="danger-zone-title">Remove user</span>
                  <span className="danger-zone-text">
                    This will revoke access and unassign all projects.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setDeleteModal(true)}
                  style={{ padding: "4px 16px", fontSize: "12px" }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="form-card-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/users")}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save user"}
            </button>
          </div>
        </form>

        {/* Right panel - Assign projects */}
        <div className="form-card wide">
          <div className="form-card-header">
            <h2 className="form-card-title">Assign projects</h2>
            <span style={{ fontSize: "12px", color: "#9CA3AF" }}>
              {assignedCount} of {totalCount} assigned
            </span>
          </div>

          <div className="form-card-body" style={{ padding: 0 }}>
            <div className="project-assignment-list">
              {projects.map((project) => {
                const isSelected = formData.project_ids.includes(project.id);
                return (
                  <div
                    key={project.id}
                    className={`project-assignment-item ${
                      isSelected ? "selected" : ""
                    }`}
                    onClick={() => toggleProject(project.id)}
                  >
                    <div className="project-assignment-checkbox">
                      {isSelected && <CheckIcon />}
                    </div>
                    <div className="project-assignment-content">
                      <span className="project-assignment-name">
                        {project.name}
                      </span>
                      <StatusBadge status={project.status} />
                      <span className="project-assignment-meta">
                        {formatDate(project.due_date)}
                      </span>
                      <span className="project-assignment-meta">
                        {project.completed_tasks}/{project.total_tasks} tasks
                      </span>
                    </div>
                    <div className="project-assignment-toggle" />
                  </div>
                );
              })}
            </div>

            {/* Assignment summary */}
            {isEdit && (
              <div
                className="assignment-summary"
                style={{ margin: "16px 24px" }}
              >
                <div className="assignment-summary-left">
                  <span className="assignment-summary-label">Assigned to</span>
                  <span className="assignment-summary-value">
                    {selectedProjectNames || "No projects assigned"}
                  </span>
                </div>
                <div className="assignment-summary-right">
                  <span className="assignment-summary-label">
                    Total tasks assigned
                  </span>
                  <span className="assignment-summary-count">
                    {user?.task_count || 0}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="form-card-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/users")}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </div>

      {/* Delete confirmation modal */}
      <ConfirmModal
        open={deleteModal}
        title="Remove User"
        message={`Are you sure you want to remove ${user?.full_name}? This will revoke access and unassign all projects.`}
        confirmLabel="Remove"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(false)}
        danger
      />
    </>
  );
}
