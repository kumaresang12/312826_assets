import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Plus } from "lucide-react";
import type { Project, ProjectsSummary } from "../types";
import { getProjects, getProjectsSummary, deleteProject } from "../api-client";

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const statusClass = status.replace("_", "-");
  const statusLabels: Record<string, string> = {
    on_track: "On track",
    at_risk: "At risk",
    overdue: "Overdue",
    planning: "Planning",
  };
  return (
    <span className={`status-badge ${statusClass}`}>
      {statusLabels[status] || status}
    </span>
  );
}

// Avatar component
function Avatar({
  initials,
  color,
  size = "default",
}: {
  initials: string;
  color: string;
  size?: "default" | "lg";
}) {
  return (
    <div
      className={`avatar ${size === "lg" ? "avatar-lg" : ""}`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  );
}

// Progress bar component
function ProgressBar({
  percentage,
  color,
}: {
  percentage: number;
  color: string;
}) {
  return (
    <div className="progress-bar">
      <div className="progress-bar-track">
        <div
          className="progress-bar-fill"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
      <span className="progress-bar-label">{percentage}%</span>
    </div>
  );
}

// Get progress bar color based on status
function getProgressColor(status: string): string {
  const colors: Record<string, string> = {
    on_track: "#6366F1",
    at_risk: "#F472B6",
    overdue: "#EF4444",
    planning: "#FBBF24",
  };
  return colors[status] || "#6366F1";
}

// Delete confirmation modal
function DeleteModal({
  projectName,
  onConfirm,
  onCancel,
}: {
  projectName: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">Delete Project</h3>
        <p className="modal-text">
          Are you sure you want to delete "{projectName}"? This action cannot be
          undone and will remove all associated tasks.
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

function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [summary, setSummary] = useState<ProjectsSummary | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteModalProject, setDeleteModalProject] = useState<Project | null>(
    null
  );

  useEffect(() => {
    loadData();
  }, [searchQuery]);

  async function loadData() {
    try {
      setLoading(true);
      const [projectsData, summaryData] = await Promise.all([
        getProjects(searchQuery || undefined),
        getProjectsSummary(),
      ]);
      setProjects(projectsData.projects);
      setSummary(summaryData);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteModalProject) return;
    try {
      await deleteProject(deleteModalProject.id);
      setDeleteModalProject(null);
      loadData();
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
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

  function isDateOverdue(dateStr: string | null, status: string): boolean {
    if (!dateStr || status === "overdue") return status === "overdue";
    return new Date(dateStr) < new Date();
  }

  return (
    <>
      {/* Header */}
      <header className="page-header">
        <h1 className="page-header-title">Projects</h1>
        <div className="page-header-actions">
          <div className="search-input">
            <Search size={14} className="search-input-icon" />
            <input
              type="text"
              placeholder="Search projects…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/projects/new" className="btn btn-primary">
            <Plus size={14} />
            New project
          </Link>
        </div>
      </header>

      {/* Table */}
      <div className="data-table-container projects-table">
        {/* Table Header */}
        <div className="data-table-header">
          <div className="data-table-header-cell col-name">NAME</div>
          <div className="data-table-header-cell col-status">STATUS</div>
          <div className="data-table-header-cell col-due-date">DUE DATE</div>
          <div className="data-table-header-cell col-members">MEMBERS</div>
          <div className="data-table-header-cell col-tasks">TASKS</div>
          <div className="data-table-header-cell col-progress">PROGRESS</div>
          <div className="data-table-header-cell col-actions">ACTIONS</div>
        </div>

        {/* Table Body */}
        <div className="data-table-body">
          {loading ? (
            <div
              className="data-table-row"
              style={{ justifyContent: "center" }}
            >
              <span className="text-muted">Loading...</span>
            </div>
          ) : projects.length === 0 ? (
            <div
              className="data-table-row"
              style={{ justifyContent: "center" }}
            >
              <span className="text-muted">No projects found</span>
            </div>
          ) : (
            projects.map((project) => (
              <div key={project.id} className="data-table-row">
                {/* Name */}
                <div className="data-table-cell col-name">
                  <div className="project-name-cell">
                    <div
                      className="project-icon"
                      style={{
                        backgroundColor: getProgressColor(project.status),
                      }}
                    />
                    {project.name}
                  </div>
                </div>

                {/* Status */}
                <div className="data-table-cell col-status">
                  <StatusBadge status={project.status} />
                </div>

                {/* Due Date */}
                <div className="data-table-cell col-due-date">
                  <span
                    style={{
                      color: isDateOverdue(project.due_date, project.status)
                        ? "#EF4444"
                        : "#374151",
                    }}
                  >
                    {formatDate(project.due_date)}
                  </span>
                </div>

                {/* Members */}
                <div className="data-table-cell col-members">
                  <div className="avatar-group">
                    {project.members.slice(0, 3).map((member) => (
                      <Avatar
                        key={member.id}
                        initials={member.initials}
                        color={member.avatar_color}
                      />
                    ))}
                    {project.members.length > 3 && (
                      <span className="avatar-overflow">
                        +{project.members.length - 3}
                      </span>
                    )}
                  </div>
                </div>

                {/* Tasks */}
                <div className="data-table-cell col-tasks text-muted">
                  {project.completed_task_count} / {project.task_count}
                </div>

                {/* Progress */}
                <div className="data-table-cell col-progress">
                  <ProgressBar
                    percentage={project.progress_percentage}
                    color={getProgressColor(project.status)}
                  />
                </div>

                {/* Actions */}
                <div className="data-table-cell col-actions">
                  <button
                    className="btn btn-text"
                    onClick={() => navigate(`/projects/${project.id}/edit`)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-text-danger ml-2"
                    onClick={() => setDeleteModalProject(project)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}

          {/* Add row */}
          <div
            className="data-table-add-row"
            onClick={() => navigate("/projects/new")}
          >
            + Add a project
          </div>
        </div>
      </div>

      {/* Summary Footer */}
      {summary && (
        <footer className="summary-bar">
          <div className="summary-item">
            <span className="summary-label">Total projects</span>
            <span className="summary-value">{summary.total_projects}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">On track</span>
            <span className="summary-value on-track">{summary.on_track}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">At risk</span>
            <span className="summary-value at-risk">{summary.at_risk}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Planning</span>
            <span className="summary-value planning">{summary.planning}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Overdue</span>
            <span className="summary-value overdue">{summary.overdue}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Total tasks</span>
            <span className="summary-value primary">{summary.total_tasks}</span>
          </div>
        </footer>
      )}

      {/* Delete Modal */}
      {deleteModalProject && (
        <DeleteModal
          projectName={deleteModalProject.name}
          onConfirm={handleDelete}
          onCancel={() => setDeleteModalProject(null)}
        />
      )}
    </>
  );
}

export default ProjectsPage;
