import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getProjects,
  getProjectStats,
  deleteProject,
} from "../api-client";
import type { ProjectWithDetails, ProjectStats } from "../types";
import Avatar from "./Avatar";
import StatusBadge from "./StatusBadge";
import ConfirmModal from "./ConfirmModal";

// Simple search icon
const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<{
    open: boolean;
    projectId: string;
    projectName: string;
  }>({ open: false, projectId: "", projectName: "" });

  const loadData = useCallback(async (searchQuery?: string) => {
    try {
      const [projectsData, statsData] = await Promise.all([
        getProjects(searchQuery),
        getProjectStats(),
      ]);
      setProjects(projectsData);
      setStats(statsData);
    } catch (error) {
      console.error("Failed to load projects:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadData(search || undefined);
    }, 200);
    return () => clearTimeout(timeoutId);
  }, [search, loadData]);

  const handleDelete = async () => {
    try {
      await deleteProject(deleteModal.projectId);
      setDeleteModal({ open: false, projectId: "", projectName: "" });
      loadData(search || undefined);
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const isOverdue = (project: ProjectWithDetails) => {
    return project.status === "overdue" || project.status === "at_risk";
  };

  return (
    <>
      {/* Header */}
      <header className="app-header">
        <h1 className="page-title">Projects</h1>
        <div className="header-actions">
          <div style={{ position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#9CA3AF",
                display: "flex",
              }}
            >
              <SearchIcon />
            </span>
            <input
              type="text"
              className="search-input"
              placeholder="Search projects…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: "32px" }}
            />
          </div>
          <Link to="/projects/new" className="btn btn-primary">
            + New project
          </Link>
        </div>
      </header>

      {/* Content */}
      <div className="app-content">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <div className="table-container">
            {/* Table Header */}
            <div
              className="table-header"
              style={{
                gridTemplateColumns:
                  "280px 80px 100px 100px 80px 140px 100px",
              }}
            >
              <div>NAME</div>
              <div>STATUS</div>
              <div>DUE DATE</div>
              <div>MEMBERS</div>
              <div>TASKS</div>
              <div>PROGRESS</div>
              <div>ACTIONS</div>
            </div>

            {/* Table Body */}
            <div className="table-body">
              {projects.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-state-text">
                    {search
                      ? `No projects found matching "${search}"`
                      : "No projects yet"}
                  </p>
                </div>
              ) : (
                projects.map((project) => (
                  <div
                    key={project.id}
                    className="table-row"
                    style={{
                      gridTemplateColumns:
                        "280px 80px 100px 100px 80px 140px 100px",
                    }}
                  >
                    {/* Name */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <div
                        className="project-dot"
                        style={{
                          background:
                            project.members[0]?.avatar_color || "#6366F1",
                        }}
                      />
                      <span style={{ fontSize: "13px", color: "#111827" }}>
                        {project.name}
                      </span>
                    </div>

                    {/* Status */}
                    <div>
                      <StatusBadge status={project.status} />
                    </div>

                    {/* Due Date */}
                    <div
                      className={`date-cell ${
                        isOverdue(project) ? "overdue" : ""
                      }`}
                    >
                      {formatDate(project.due_date)}
                    </div>

                    {/* Members */}
                    <div className="avatar-group">
                      {project.members.slice(0, 3).map((member, idx) => (
                        <Avatar
                          key={member.id}
                          initials={member.initials}
                          color={member.avatar_color}
                          size="sm"
                          style={{ zIndex: 3 - idx }}
                        />
                      ))}
                      {project.members.length > 3 && (
                        <span className="avatar-overflow">
                          +{project.members.length - 3}
                        </span>
                      )}
                    </div>

                    {/* Tasks */}
                    <div className="task-count">
                      {project.completed_tasks} / {project.total_tasks}
                    </div>

                    {/* Progress */}
                    <div className="progress-bar">
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${project.progress}%`,
                            background:
                              project.members[0]?.avatar_color || "#6366F1",
                          }}
                        />
                      </div>
                      <span className="progress-text">{project.progress}%</span>
                    </div>

                    {/* Actions */}
                    <div className="actions-cell">
                      <button
                        className="btn-text"
                        onClick={() =>
                          navigate(`/projects/${project.id}/edit`)
                        }
                      >
                        Edit
                      </button>
                      <button
                        className="btn-text-danger"
                        onClick={() =>
                          setDeleteModal({
                            open: true,
                            projectId: project.id,
                            projectName: project.name,
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}

              {/* Add project row */}
              <div
                className="table-add-row"
                onClick={() => navigate("/projects/new")}
              >
                + Add a project
              </div>
            </div>

            {/* Footer Stats */}
            {stats && (
              <div className="table-footer">
                <div className="stat-item">
                  <span className="stat-label">Total projects</span>
                  <span className="stat-value">{stats.total_projects}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">On track</span>
                  <span className="stat-value success">{stats.on_track}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">At risk</span>
                  <span className="stat-value warning">{stats.at_risk}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Planning</span>
                  <span className="stat-value muted">{stats.planning}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Overdue</span>
                  <span className="stat-value error">{stats.overdue}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Total tasks</span>
                  <span className="stat-value primary">{stats.total_tasks}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      <ConfirmModal
        open={deleteModal.open}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteModal.projectName}"? This will permanently remove all tasks and data.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() =>
          setDeleteModal({ open: false, projectId: "", projectName: "" })
        }
        danger
      />
    </>
  );
}
