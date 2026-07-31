import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Plus } from "lucide-react";
import type { Project, ProjectStats, ProjectStatus } from "../types";
import { getProjects, deleteProject } from "../api-client";

const STATUS_COLORS: Record<ProjectStatus, string> = {
  on_track: "#6366F1",
  at_risk: "#F472B6",
  overdue: "#EF4444",
  planning: "#FBBF24",
};

const PROJECT_COLORS: Record<string, string> = {
  "Website Redesign Q3": "#6366F1",
  "Mobile App v2": "#F472B6",
  "Q3 Marketing Campaign": "#34D399",
  "Brand Refresh": "#FBBF24",
  "API Integration v3": "#60A5FA",
  "Customer Portal Redesign": "#A78BFA",
  "Data Analytics Dashboard": "#F97316",
  "Onboarding Revamp": "#10B981",
  "Security Audit 2026": "#EF4444",
  "Internal Tools Platform": "#8B5CF6",
};

function getProjectColor(name: string): string {
  return PROJECT_COLORS[name] || "#6366F1";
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

function isOverdue(dateStr: string | null, status: ProjectStatus): boolean {
  if (!dateStr || status === "overdue") return status === "overdue";
  const date = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today && status !== "on_track";
}

function getStatusClass(status: ProjectStatus): string {
  return status.replace("_", "-");
}

function getProgressColor(status: ProjectStatus): string {
  return STATUS_COLORS[status] || "#6366F1";
}

function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, [search]);

  async function loadProjects() {
    try {
      const data = await getProjects(search || undefined);
      setProjects(data.projects);
      setStats(data.stats);
    } catch (error) {
      console.error("Failed to load projects:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteProject(id);
      setDeleteId(null);
      loadProjects();
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Projects</h1>
        <div className="page-actions">
          <div style={{ position: "relative" }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#9CA3AF",
              }}
            />
            <input
              type="text"
              className="search-input"
              placeholder="Search projects…"
              value={search}
              onChange={handleSearchChange}
              style={{ paddingLeft: "32px" }}
            />
          </div>
          <Link to="/projects/new" className="btn-primary">
            <Plus size={14} />
            New project
          </Link>
        </div>
      </header>

      <div className="table-container">
        {loading ? (
          <div className="loading">Loading projects...</div>
        ) : (
          <table className="data-table">
            <thead className="table-header">
              <tr className="table-header-row">
                <th className="table-header-cell" style={{ width: "25%" }}>
                  NAME
                </th>
                <th className="table-header-cell" style={{ width: "10%" }}>
                  STATUS
                </th>
                <th className="table-header-cell" style={{ width: "12%" }}>
                  DUE DATE
                </th>
                <th className="table-header-cell" style={{ width: "13%" }}>
                  MEMBERS
                </th>
                <th className="table-header-cell" style={{ width: "10%" }}>
                  TASKS
                </th>
                <th className="table-header-cell" style={{ width: "15%" }}>
                  PROGRESS
                </th>
                <th className="table-header-cell" style={{ width: "15%" }}>
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id} className="table-body-row">
                  <td className="table-body-cell">
                    <div className="cell-with-icon">
                      <div
                        className="cell-icon"
                        style={{
                          backgroundColor: getProjectColor(project.name),
                        }}
                      />
                      <span className="cell-name">{project.name}</span>
                    </div>
                  </td>
                  <td className="table-body-cell">
                    <span
                      className={`status-badge ${getStatusClass(project.status)}`}
                    >
                      {project.status === "on_track"
                        ? "On track"
                        : project.status === "at_risk"
                          ? "At risk"
                          : project.status === "overdue"
                            ? "Overdue"
                            : "Planning"}
                    </span>
                  </td>
                  <td className="table-body-cell">
                    <span
                      className={`date-text ${isOverdue(project.due_date, project.status) ? "overdue" : ""}`}
                    >
                      {formatDate(project.due_date)}
                    </span>
                  </td>
                  <td className="table-body-cell">
                    <div className="avatar-group">
                      {project.members.slice(0, 3).map((member, idx) => (
                        <div
                          key={member.id}
                          className="avatar"
                          style={{
                            backgroundColor: member.avatar_color,
                            zIndex: 10 - idx,
                          }}
                          title={member.full_name}
                        >
                          {member.initials}
                        </div>
                      ))}
                      {project.members.length > 3 && (
                        <span className="avatar-overflow">
                          +{project.members.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="table-body-cell">
                    <span className="task-count">
                      {project.task_summary.completed} /{" "}
                      {project.task_summary.total}
                    </span>
                  </td>
                  <td className="table-body-cell">
                    <div className="progress-container">
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${project.progress}%`,
                            backgroundColor: getProgressColor(project.status),
                          }}
                        />
                      </div>
                      <span className="progress-text">{project.progress}%</span>
                    </div>
                  </td>
                  <td className="table-body-cell">
                    <div className="actions-cell">
                      <button
                        className="action-link edit"
                        onClick={() => navigate(`/projects/${project.id}/edit`)}
                      >
                        Edit
                      </button>
                      <button
                        className="action-link delete"
                        onClick={() => setDeleteId(project.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              <tr className="table-body-row add-row">
                <td
                  className="table-body-cell add-row-text"
                  colSpan={7}
                  onClick={() => navigate("/projects/new")}
                >
                  + Add a project
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {stats && (
        <footer className="table-footer">
          <div className="footer-stats">
            <div className="footer-stat">
              <span className="footer-stat-label">Total projects</span>
              <span className="footer-stat-value">{stats.total}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">On track</span>
              <span className="footer-stat-value on-track">{stats.on_track}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">At risk</span>
              <span className="footer-stat-value at-risk">{stats.at_risk}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">Planning</span>
              <span className="footer-stat-value planning">{stats.planning}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">Overdue</span>
              <span className="footer-stat-value overdue">{stats.overdue}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">Total tasks</span>
              <span className="footer-stat-value primary">
                {stats.total_tasks}
              </span>
            </div>
          </div>
        </footer>
      )}

      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Delete Project</h2>
            <p className="modal-text">
              Are you sure you want to delete this project? This will
              permanently remove all tasks and data.
            </p>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setDeleteId(null)}
              >
                Cancel
              </button>
              <button
                className="btn-danger"
                onClick={() => handleDelete(deleteId)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ProjectsPage;
