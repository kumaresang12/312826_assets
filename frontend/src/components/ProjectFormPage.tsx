import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Calendar } from "lucide-react";
import {
  getProject,
  getUsers,
  createProject,
  updateProject,
  deleteProject,
} from "../api-client";
import type { ProjectWithStats, UserWithStats, ProjectCreate, ProjectUpdate, ProjectStatus } from "../types";
import { Avatar } from "./Avatar";
import { ConfirmDialog } from "./ConfirmDialog";

function getInitials(name: string): string {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
}

export function ProjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showMemberSelect, setShowMemberSelect] = useState(false);

  const [allUsers, setAllUsers] = useState<UserWithStats[]>([]);
  const [project, setProject] = useState<ProjectWithStats | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("planning");
  const [dueDate, setDueDate] = useState("");
  const [memberIds, setMemberIds] = useState<string[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const users = await getUsers();
        setAllUsers(users);

        if (id) {
          const projectData = await getProject(id);
          setProject(projectData);
          setName(projectData.name);
          setDescription(projectData.description || "");
          setStatus(projectData.status);
          setDueDate(projectData.due_date);
          setMemberIds(projectData.members.map(m => m.user_id));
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

  const selectedMembers = allUsers.filter(u => memberIds.includes(u.id));
  const availableUsers = allUsers.filter(u => !memberIds.includes(u.id));

  const handleAddMember = (userId: string) => {
    setMemberIds(prev => [...prev, userId]);
    setShowMemberSelect(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Project name is required");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      if (isEditMode && id) {
        const data: ProjectUpdate = {
          name,
          description: description || undefined,
          status,
          due_date: dueDate,
          member_ids: memberIds,
        };
        await updateProject(id, data);
      } else {
        const data: ProjectCreate = {
          name,
          description: description || undefined,
          status,
          due_date: dueDate,
          member_ids: memberIds,
        };
        await createProject(data);
      }
      navigate("/projects");
    } catch (err) {
      setError("Failed to save project");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteProject(id);
      navigate("/projects");
    } catch (err) {
      setError("Failed to delete project");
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
          <Link to="/projects" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">
            {isEditMode ? `Edit — ${project?.name}` : "Create project"}
          </span>
        </div>

        <div className="form-header-tabs">
          <button className={`form-header-tab ${isEditMode ? "active" : ""}`}>
            Update
          </button>
          <button className={`form-header-tab ${!isEditMode ? "active" : ""}`}>
            Create
          </button>
        </div>
      </header>

      {error && (
        <div style={{ padding: "16px 40px", color: "#EF4444" }}>{error}</div>
      )}

      {/* Form Content */}
      <div className="form-content">
        <div className="form-panel details-panel">
          <div className="form-panel-header">
            <h2 className="form-panel-title">Project details</h2>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-panel-body">
              <div className="form-group">
                <label className="form-label">Project name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter project name"
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input form-textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter project description"
                  maxLength={500}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  >
                    <option value="planning">Planning</option>
                    <option value="on_track">On track</option>
                    <option value="at_risk">At risk</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Due date</label>
                  <div className="date-input-wrapper">
                    <input
                      type="date"
                      className="form-input"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required
                    />
                    <Calendar size={14} className="date-input-icon" />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Members</label>
                <div className="members-field user-select-wrapper">
                  <div className="members-list">
                    {selectedMembers.map((user) => (
                      <Avatar
                        key={user.id}
                        initials={getInitials(user.full_name)}
                        color={user.avatar_color}
                        size="md"
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    className="add-member-btn"
                    onClick={() => setShowMemberSelect(!showMemberSelect)}
                  >
                    +
                  </button>
                  <span className="add-member-text">Add member…</span>

                  {showMemberSelect && availableUsers.length > 0 && (
                    <div className="user-select-dropdown">
                      {availableUsers.map((user) => (
                        <div
                          key={user.id}
                          className="user-select-option"
                          onClick={() => handleAddMember(user.id)}
                        >
                          <Avatar
                            initials={getInitials(user.full_name)}
                            color={user.avatar_color}
                            size="sm"
                          />
                          <span>{user.full_name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Task Summary (edit mode only) */}
              {isEditMode && project && (
                <div className="task-summary">
                  <div className="task-summary-label">Task summary</div>
                  <div className="task-summary-stats">
                    <span className="task-summary-stat">
                      {project.task_summary.completed} completed
                    </span>
                    <span className="task-summary-stat">
                      {project.task_summary.in_progress} in progress
                    </span>
                    <span className="task-summary-stat overdue">
                      {project.task_summary.overdue} overdue
                    </span>
                  </div>
                  <div className="task-summary-bar">
                    <div
                      className="task-summary-bar-fill"
                      style={{ width: `${project.progress_percent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Danger Zone (edit mode only) */}
              {isEditMode && (
                <div className="danger-zone">
                  <div className="danger-zone-text">
                    <h4>Danger zone</h4>
                    <p>Deleting this project will permanently remove all tasks and data.</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>

            <div className="form-panel-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate("/projects")}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={saving}
              >
                {saving ? "Saving..." : isEditMode ? "Save changes" : "Create project"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <ConfirmDialog
          title="Delete Project"
          message="Are you sure you want to delete this project? This action cannot be undone and all associated tasks will be removed."
          confirmLabel="Delete"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
          danger
        />
      )}
    </div>
  );
}
