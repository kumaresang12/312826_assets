import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getProjects, getProjectStats, deleteProject } from "../api-client";
import type { ProjectWithStats, ProjectStats } from "../types";
import { SearchInput } from "./SearchInput";
import { StatusBadge } from "./StatusBadge";
import { AvatarStack } from "./Avatar";
import { ProgressBar } from "./ProgressBar";
import { ConfirmDialog } from "./ConfirmDialog";

// Get color based on project status for progress bar
function getProgressColor(status: string): string {
  const colors: Record<string, string> = {
    on_track: "#6366F1",
    at_risk: "#F472B6",
    overdue: "#EF4444",
    planning: "#FBBF24",
  };
  return colors[status] || "#6366F1";
}

// Format date as "MMM DD, YYYY"
function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Check if date is overdue
function isDateOverdue(dateStr: string, status: string): boolean {
  if (status === "overdue" || status === "at_risk") {
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  }
  return false;
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (searchTerm?: string) => {
    try {
      const [projectsData, statsData] = await Promise.all([
        getProjects(searchTerm),
        getProjectStats(),
      ]);
      setProjects(projectsData);
      setStats(statsData);
      setError(null);
    } catch (err) {
      setError("Failed to load projects");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      loadData(search || undefined);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, loadData]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteProject(deleteId);
      setDeleteId(null);
      loadData(search || undefined);
    } catch (err) {
      console.error(err);
      setError("Failed to delete project");
    }
  };

  if (loading) {
    return <div className="loading">Loading projects...</div>;
  }

  return (
    <div className="app-content" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Header */}
      <header className="page-header">
        <h1 className="page-title">Projects</h1>
        <div className="page-header-actions">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="🔍 Search projects…"
          />
          <Link to="/projects/new" className="btn btn-primary">
            + New project
          </Link>
        </div>
      </header>

      {error && (
        <div style={{ padding: "16px", color: "#EF4444" }}>{error}</div>
      )}

      {/* Table */}
      <div className="table-container" style={{ flex: 1, overflow: "auto" }}>
        <table className="table">
          <thead>
            <tr>
              <th>NAME</th>
              <th>STATUS</th>
              <th>DUE DATE</th>
              <th>MEMBERS</th>
              <th>TASKS</th>
              <th>PROGRESS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td>
                  <div className="cell-with-icon">
                    <div
                      className="cell-icon"
                      style={{ backgroundColor: getProgressColor(project.status) }}
                    />
                    <span>{project.name}</span>
                  </div>
                </td>
                <td>
                  <StatusBadge status={project.status} />
                </td>
                <td>
                  <span
                    style={{
                      color: isDateOverdue(project.due_date, project.status)
                        ? "#EF4444"
                        : "#374151",
                    }}
                  >
                    {formatDate(project.due_date)}
                  </span>
                </td>
                <td>
                  <AvatarStack members={project.members} max={3} />
                </td>
                <td>
                  <span style={{ color: "#6B7280", fontSize: "12px" }}>
                    {project.task_summary.completed} / {project.task_summary.total}
                  </span>
                </td>
                <td>
                  <ProgressBar
                    percent={project.progress_percent}
                    color={getProgressColor(project.status)}
                  />
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      className="table-action edit"
                      onClick={() => navigate(`/projects/${project.id}/edit`)}
                    >
                      Edit
                    </button>
                    <button
                      className="table-action delete"
                      onClick={() => setDeleteId(project.id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Add row */}
        <div className="add-row">
          <Link to="/projects/new" className="add-row-text">
            + Add a project
          </Link>
        </div>
      </div>

      {/* Stats Footer */}
      {stats && (
        <footer className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total projects</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">On track</span>
            <span className="stat-value on-track">{stats.on_track}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">At risk</span>
            <span className="stat-value at-risk">{stats.at_risk}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Planning</span>
            <span className="stat-value planning">{stats.planning}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Overdue</span>
            <span className="stat-value overdue">{stats.overdue}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value primary">{stats.total_tasks}</span>
          </div>
        </footer>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <ConfirmDialog
          title="Delete Project"
          message="Are you sure you want to delete this project? This action cannot be undone and all associated tasks will be removed."
          confirmLabel="Delete"
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
          danger
        />
      )}
    </div>
  );
}
