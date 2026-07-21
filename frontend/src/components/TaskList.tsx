import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTasks } from "../api-client";
import type { Task, TaskFilters } from "../types";
import { BASE } from "../api-client";

export default function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid" | "calendar">("list");

  useEffect(() => {
    getTasks()
      .then(setTasks)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const filters: TaskFilters = {};
      if (search) filters.search = search;
      getTasks(filters).then(setTasks);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [search]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleDateString("en-US", { month: "short" });
    const day = date.getDate();
    return `${month} ${day}`;
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  if (loading) {
    return (
      <div className="list-layout">
        <Sidebar />
        <div className="list-layout__content">
          <div className="loading">Loading tasks...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="list-layout">
      <Sidebar />
      <div className="list-layout__content">
        {/* Header */}
        <div className="header" style={{ paddingTop: "24px" }}>
          <div className="header__title">Active issues</div>
          <div className="header__controls">
            <div className="search-input search-input--wide">
              <img
                src={`${BASE}/icons/search-1.svg`}
                alt="Search"
                width="24"
                height="24"
                className="search-input__icon"
              />
              <input
                type="text"
                className="search-input__field"
                placeholder="Search tickets..."
                value={search}
                onChange={handleSearchChange}
              />
            </div>
            <button className="filter-button">
              <img
                src={`${BASE}/icons/filter.svg`}
                alt="Filter"
                width="24"
                height="24"
                className="filter-button__icon"
              />
              Filter
            </button>
            <div className="segmented-control">
              <button
                className={`segmented-control__item ${viewMode === "list" ? "segmented-control__item--active" : ""}`}
                onClick={() => setViewMode("list")}
              >
                <img
                  src={`${BASE}/icons/list.svg`}
                  alt="List"
                  width="24"
                  height="24"
                  className="segmented-control__icon"
                />
              </button>
              <button
                className={`segmented-control__item ${viewMode === "grid" ? "segmented-control__item--active" : ""}`}
                onClick={() => setViewMode("grid")}
              >
                <img
                  src={`${BASE}/icons/grid.svg`}
                  alt="Grid"
                  width="24"
                  height="24"
                  className="segmented-control__icon"
                />
              </button>
              <button
                className={`segmented-control__item ${viewMode === "calendar" ? "segmented-control__item--active" : ""}`}
                onClick={() => setViewMode("calendar")}
              >
                <img
                  src={`${BASE}/icons/calendar.svg`}
                  alt="Calendar"
                  width="24"
                  height="24"
                  className="segmented-control__icon"
                />
              </button>
            </div>
          </div>
        </div>

        {/* Task Table */}
        <div className="task-table">
          <div className="task-table__header">
            <div className="task-table__header-cell task-table__header-cell--task">
              Task
            </div>
            <div className="task-table__header-cell task-table__header-cell--title">
              Title
            </div>
            <div className="task-table__header-cell task-table__header-cell--project">
              Project
            </div>
            <div className="task-table__header-cell task-table__header-cell--priority">
              Priority
            </div>
            <div className="task-table__header-cell task-table__header-cell--date">
              Date
            </div>
            <div className="task-table__header-cell task-table__header-cell--owner">
              Owner
            </div>
            <div className="task-table__header-cell task-table__header-cell--actions" />
          </div>

          {tasks.length === 0 ? (
            <div className="empty-state">No tasks found</div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="task-table__row">
                <div className="task-table__cell task-table__cell--task">
                  {task.task_key}
                </div>
                <div className="task-table__cell task-table__cell--title">
                  {task.title}
                </div>
                <div className="task-table__cell task-table__cell--project">
                  <span className="tag">{task.project}</span>
                </div>
                <div className="task-table__cell task-table__cell--priority">
                  <span className="tag">{task.priority}</span>
                </div>
                <div className="task-table__cell task-table__cell--date">
                  {formatDate(task.due_date)}
                </div>
                <div className="task-table__cell task-table__cell--owner">
                  <div className="avatar" />
                </div>
                <div className="task-table__cell task-table__cell--actions">
                  <button className="icon-button">
                    <img
                      src={`${BASE}/icons/more-horizontal-2.svg`}
                      alt="More options"
                      width="24"
                      height="24"
                      className="icon-button__img"
                    />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function Sidebar() {
  return (
    <div className="sidebar">
      <Link to="/" className="sidebar__title" style={{ textDecoration: "none" }}>
        Task app
      </Link>
      <div className="sidebar__menu">
        <Link to="/tasks" className="sidebar__menu-item sidebar__menu-item--active">
          <img
            src={`${BASE}/icons/logo-placeholder.svg`}
            alt=""
            width="24"
            height="24"
            className="sidebar__menu-icon"
          />
          Active issues
        </Link>
        <Link to="/" className="sidebar__menu-item">
          <img
            src={`${BASE}/icons/logo-placeholder.svg`}
            alt=""
            width="24"
            height="24"
            className="sidebar__menu-icon"
          />
          Dashboard
        </Link>
        <div className="sidebar__menu-item">
          <img
            src={`${BASE}/icons/logo-placeholder.svg`}
            alt=""
            width="24"
            height="24"
            className="sidebar__menu-icon"
          />
          Menu item
        </div>
        <div className="sidebar__menu-item">
          <img
            src={`${BASE}/icons/logo-placeholder.svg`}
            alt=""
            width="24"
            height="24"
            className="sidebar__menu-icon"
          />
          Menu item
        </div>
        <div className="sidebar__menu-item">
          <img
            src={`${BASE}/icons/logo-placeholder.svg`}
            alt=""
            width="24"
            height="24"
            className="sidebar__menu-icon"
          />
          Menu item
        </div>
      </div>
    </div>
  );
}
