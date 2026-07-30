import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import type {
  Project,
  ProjectStatus,
  TaskSummary,
  User,
  CreateProjectRequest,
  UpdateProjectRequest,
} from "../types";
import {
  getProject,
  getProjectTaskSummary,
  getUsers,
  createProject,
  updateProject,
  deleteProject,
} from "../api-client";

// Available project statuses
const PROJECT_STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: "on_track", label: "On track" },
  { value: "at_risk", label: "At risk" },
  { value: "overdue", label: "Overdue" },
  { value: "planning", label: "Planning" },
];

// Avatar component
function Avatar({
  initials,
  color,
}: {
  initials: string;
  color: string;
}) {
  return (
    <div className="avatar" style={{ backgroundColor: color }}>
      {initials}
    </div>
  );
}

// Get initials from name
function getInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0]?.slice(0, 2).toUpperCase() || "??";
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
        <h3 className="modal-title">Delete Project</h3>
        <p className="modal-text">
          Are you sure you want to delete this project? This action cannot be
          undone and will permanently remove all tasks and data.
        </p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// Member selection modal
function MemberSelectModal({
  users,
  selectedIds,
  onSelect,
  onClose,
}: {
  users: User[];
  selectedIds: string[];
  onSelect: (userId: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxHeight: "400px", overflow: "auto" }}
      >
        <h3 className="modal-title">Add Member</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {users
            .filter((u) => u.status === "active" && !selectedIds.includes(u.id))
            .map((user) => (
              <div
                key={user.id}
                className="user-cell"
                style={{ cursor: "pointer", padding: "8px", borderRadius: "4px" }}
                onClick={() => {
                  onSelect(user.id);
                  onClose();
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = "#F9FAFB")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = "transparent")
                }
              >
                <Avatar
                  initials={getInitials(user.full_name)}
                  color={user.avatar_color}
                />
                <div className="user-cell-info">
                  <span className="user-cell-name">{user.full_name}</span>
                  <span className="user-cell-email">{user.email}</span>
                </div>
              </div>
            ))}
        </div>
        <div className="modal-actions" style={{ marginTop: "16px" }}>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

interface FormData {
  name: string;
  description: string;
  status: ProjectStatus;
  due_date: string;
  member_ids: string[];
}

function ProjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    description: "",
    status: "planning",
    due_date: "",
    member_ids: [],
  });

  const [project, setProject] = useState<Project | null>(null);
  const [taskSummary, setTaskSummary] = useState<TaskSummary | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      // Always load users
      const usersData = await getUsers();
      setAllUsers(usersData.users);

      if (isEditMode && id) {
        const [projectData, summaryData] = await Promise.all([
          getProject(id),
          getProjectTaskSummary(id),
        ]);
        setProject(projectData);
        setTaskSummary(summaryData);

        setFormData({
          name: projectData.name,
          description: projectData.description || "",
          status: projectData.status,
          due_date: projectData.due_date || "",
          member_ids: projectData.members.map((m) => m.id),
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

    if (!formData.name.trim()) {
      setError("Project name is required");
      return;
    }

    try {
      setSaving(true);
      setError(null);

      if (isEditMode && id) {
        const updateData: UpdateProjectRequest = {
          name: formData.name,
          description: formData.description || null,
          status: formData.status,
          due_date: formData.due_date || null,
          member_ids: formData.member_ids,
        };
        await updateProject(id, updateData);
      } else {
        const createData: CreateProjectRequest = {
          name: formData.name,
          description: formData.description || null,
          status: formData.status,
          due_date: formData.due_date || null,
          member_ids: formData.member_ids,
        };
        await createProject(createData);
      }

      navigate("/projects");
    } catch (err) {
      console.error("Failed to save project:", err);
      setError("Failed to save project");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    try {
      await deleteProject(id);
      navigate("/projects");
    } catch (err) {
      console.error("Failed to delete project:", err);
      setError("Failed to delete project");
    }
  }

  function handleAddMember(userId: string) {
    if (!formData.member_ids.includes(userId)) {
      setFormData((prev) => ({
        ...prev,
        member_ids: [...prev.member_ids, userId],
      }));
    }
  }

  // Get user objects for selected member IDs
  const selectedMembers = allUsers.filter((u) =>
    formData.member_ids.includes(u.id)
  );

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

  return (
    <div className="form-page">
      {/* Breadcrumb */}
      <div className="form-breadcrumb">
        <Link to="/projects" className="form-breadcrumb-link">
          Projects
        </Link>
        <span className="form-breadcrumb-separator">/</span>
        <span className="form-breadcrumb-current">
          {isEditMode ? `Edit — ${project?.name || ""}` : "Create"}
        </span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-container">
          {/* Main form */}
          <div className="form-main">
            <div className="form-card">
              <div className="form-card-header">
                <h2 className="form-card-title">Project details</h2>
                <div className="form-card-tabs">
                  <span
                    className={`form-card-tab ${isEditMode ? "active" : ""}`}
                  >
                    Update
                  </span>
                  <span
                    className={`form-card-tab ${!isEditMode ? "active" : ""}`}
                  >
                    Create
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
                  Project name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Enter project name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Enter project description"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        status: e.target.value as ProjectStatus,
                      }))
                    }
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Due date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.due_date}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        due_date: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Members</label>
                <div className="members-list">
                  {selectedMembers.map((member) => (
                    <div key={member.id} className="member-chip">
                      <Avatar
                        initials={getInitials(member.full_name)}
                        color={member.avatar_color}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    className="add-member-btn"
                    onClick={() => setShowMemberModal(true)}
                  >
                    <Plus size={12} />
                    Add member…
                  </button>
                </div>
              </div>

              {/* Task summary (edit mode only) */}
              {isEditMode && taskSummary && (
                <div className="form-group">
                  <label className="form-label">Task summary</label>
                  <div className="task-summary">
                    <div className="task-summary-item">
                      <span className="task-summary-value completed">
                        {taskSummary.completed} completed
                      </span>
                    </div>
                    <div className="task-summary-item">
                      <span className="task-summary-value in-progress">
                        {taskSummary.in_progress} in progress
                      </span>
                    </div>
                    <div className="task-summary-item">
                      <span className="task-summary-value overdue">
                        {taskSummary.overdue} overdue
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Danger zone (edit mode only) */}
            {isEditMode && (
              <div className="danger-zone">
                <div className="danger-zone-header">Danger zone</div>
                <p className="danger-zone-text">
                  Deleting this project will permanently remove all tasks and
                  data.
                </p>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setShowDeleteModal(true)}
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Form actions */}
        <div className="form-actions">
          <Link to="/projects" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving
              ? "Saving..."
              : isEditMode
                ? "Save changes"
                : "Create"}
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

      {/* Member Selection Modal */}
      {showMemberModal && (
        <MemberSelectModal
          users={allUsers}
          selectedIds={formData.member_ids}
          onSelect={handleAddMember}
          onClose={() => setShowMemberModal(false)}
        />
      )}
    </div>
  );
}

export default ProjectFormPage;
