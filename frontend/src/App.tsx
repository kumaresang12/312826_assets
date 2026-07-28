import { useEffect, useMemo, useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { Bell, ChevronLeft, ChevronRight, Filter, Grid2X2, LayoutList, MessageSquare, Search, Settings } from "lucide-react";
import { BASE, filterWorklist, getUserProfile, getWorklist, updateTaskStatus } from "./api-client";
import type { ClientGroup, FlatWorklistResponse, ProjectGroup, Task, TaskStatus, User, WorklistFilterRequest, WorklistTask } from "./types";

interface FilterState {
  clients: string[];
  projects: string[];
  steps: string[];
  tasks: string[];
  statuses: TaskStatus[];
}

interface ToastState {
  message: string;
  tone: "success" | "error";
}

const STATUS_OPTIONS: TaskStatus[] = ["Review", "Mark as Completed", "Approval", "Completed", "Input Required"];
const EMPTY_FILTERS: FilterState = { clients: [], projects: [], steps: [], tasks: [], statuses: [] };
const PAGE_SIZE_OPTIONS = [10, 20, 50];

function plural(count: number, singular: string, pluralLabel: string): string {
  return `${count} ${count === 1 ? singular : pluralLabel}`;
}

function flattenClients(clients: ClientGroup[]): WorklistTask[] {
  return clients.flatMap((client) =>
    client.projects.flatMap((project) =>
      project.steps.flatMap((step) =>
        step.tasks.map((task) => ({
          id: task.id,
          step_id: step.id,
          step_name: step.name,
          project_id: project.id,
          project_name: project.name,
          client_id: client.id,
          client_name: client.name,
          name: task.name,
          status: task.status,
          created_at: task.created_at,
          updated_at: task.updated_at,
        })),
      ),
    ),
  );
}

function filterRows(rows: WorklistTask[], filters: FilterState): WorklistTask[] {
  return rows.filter((row) => {
    const clientMatch = filters.clients.length === 0 || filters.clients.includes(row.client_name);
    const projectMatch = filters.projects.length === 0 || filters.projects.includes(row.project_name);
    const stepMatch = filters.steps.length === 0 || filters.steps.includes(row.step_name);
    const taskMatch = filters.tasks.length === 0 || filters.tasks.includes(row.name);
    const statusMatch = filters.statuses.length === 0 || filters.statuses.includes(row.status);
    return clientMatch && projectMatch && stepMatch && taskMatch && statusMatch;
  });
}

function activeFilterCount(filters: FilterState): number {
  return filters.clients.length + filters.projects.length + filters.steps.length + filters.tasks.length + filters.statuses.length;
}

function uniqueValues(rows: WorklistTask[], key: keyof WorklistTask): string[] {
  return Array.from(new Set(rows.map((row) => String(row[key]))));
}

function statusDotClass(status: TaskStatus): string {
  if (status === "Completed") return "status-dot status-dot--completed";
  if (status === "Approval") return "status-dot status-dot--approval";
  if (status === "Input Required") return "status-dot status-dot--input";
  return "status-dot status-dot--review";
}

function Header(): JSX.Element {
  return (
    <header className="topbar">
      <Link className="brand" to="/worklist" aria-label="REINVENTION.AI home">
        <img src={`${BASE}/icons/vector-14.svg`} width="25" height="26" alt="" className="brand-mark" />
        <span className="brand-divider" />
        <img src={`${BASE}/icons/group-2061.svg`} width="24" height="24" alt="" className="brand-orbit" />
        <span className="brand-wordmark">REINVENTION.AI</span>
      </Link>
      <div className="topbar-actions" aria-label="Global actions">
        <button className="icon-button" type="button" aria-label="Search">
          <Search size={20} />
        </button>
        <button className="icon-button" type="button" aria-label="Settings">
          <Settings size={20} />
        </button>
        <button className="icon-button icon-button--notification" type="button" aria-label="Notifications">
          <Bell size={20} />
        </button>
      </div>
    </header>
  );
}

function Sidebar({ user }: { user: User | null }): JSX.Element {
  const navItems = [
    { label: "Dashboard", to: "/dashboard", icon: `${BASE}/icons/svg-34.svg` },
    { label: "Worklist", to: "/worklist", icon: `${BASE}/icons/svg-35.svg`, active: true },
    { label: "Marketplace", to: "/marketplace", icon: `${BASE}/icons/svg-36.svg` },
    { label: "Projects", to: "/projects", icon: `${BASE}/icons/svg-37.svg` },
    { label: "Favorites", to: "/favorites", icon: `${BASE}/icons/svg-38.svg` },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Link className="new-chat" to="/chat/new">
          <span className="starter-icon" />
          <span>New Chat</span>
        </Link>
        <nav className="primary-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link className={`nav-link ${item.active ? "nav-link--active" : ""}`} to={item.to} key={item.label}>
              <span className="nav-icon-wrap">
                <img src={item.icon} width="22" height="22" alt="" className="nav-icon" />
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-section">
          <button className="section-title" type="button">Projects</button>
          <Link className="sub-link" to="/projects/create">
            <img src={`${BASE}/icons/svg-40.svg`} width="18" height="18" alt="" className="sub-icon" />
            <span>Create Project</span>
          </Link>
          {["Technology Rein…", "Technology Reinve…", "Technology Reinve…"].map((label) => (
            <Link className="sub-link" to="/projects" key={label}>
              <img src={`${BASE}/icons/svg-41.svg`} width="18" height="18" alt="" className="sub-icon" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
        <div className="sidebar-section">
          <button className="section-title" type="button">Recent Chats</button>
          <Link className="sub-link" to="/chat/new">
            <MessageSquare size={18} />
            <span>Start new chat</span>
          </Link>
          {["Technology Reinve…", "Technology Reinve…", "Technology Reinve…"].map((label) => (
            <Link className="sub-link" to="/chat" key={label}>
              <MessageSquare size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </div>
        <div className="sidebar-section sidebar-section--compact">
          <Link className="section-title section-title--link" to="/archives">Archives</Link>
        </div>
      </div>
      <div className="profile-card">
        <div className="avatar" aria-hidden="true">MH</div>
        <div className="profile-copy">
          <strong>{user?.name ?? "Matthew Hogger"}</strong>
          <span>{user?.role ?? "Solution Architect"}</span>
        </div>
      </div>
    </aside>
  );
}

function StatusControl({ task, onStatusChange }: { task: Task | WorklistTask; onStatusChange: (taskId: string, status: TaskStatus) => void }): JSX.Element {
  const isComplete = task.status === "Completed";
  return (
    <div className="status-cell">
      <span className={statusDotClass(task.status)} />
      <span className="status-label">{task.name}</span>
      <button
        className={isComplete ? "status-action status-action--complete" : "status-action"}
        type="button"
        onClick={() => onStatusChange(task.id, isComplete ? "Review" : "Completed")}
      >
        {isComplete ? "Completed" : "Mark as Completed"}
      </button>
    </div>
  );
}

function HierarchyView({ clients, onStatusChange }: { clients: ClientGroup[]; onStatusChange: (taskId: string, status: TaskStatus) => void }): JSX.Element {
  const [collapsedClients, setCollapsedClients] = useState<Set<string>>(new Set());
  const [collapsedProjects, setCollapsedProjects] = useState<Set<string>>(new Set());

  const toggleClient = (id: string) => {
    setCollapsedClients((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleProject = (id: string) => {
    setCollapsedProjects((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (clients.length === 0) {
    return <div className="empty-state">No tasks assigned to you</div>;
  }

  return (
    <section className="hierarchy-card" aria-label="Grouped worklist">
      {clients.map((client) => {
        const clientCollapsed = collapsedClients.has(client.id);
        return (
          <div className="client-block" key={client.id}>
            <button className="client-row" type="button" onClick={() => toggleClient(client.id)} title={client.name}>
              <img src={`${BASE}/icons/svg-3.svg`} width="16" height="16" alt="" className={clientCollapsed ? "chevron chevron--closed" : "chevron"} />
              <strong>{client.name}</strong>
              <span>{plural(client.project_count, "project", "projects")} · {plural(client.task_count, "task", "tasks")}</span>
            </button>
            {!clientCollapsed && client.projects.map((project) => {
              const projectCollapsed = collapsedProjects.has(project.id);
              return (
                <div className="project-block" key={project.id}>
                  <button className="project-row" type="button" onClick={() => toggleProject(project.id)} title={project.name}>
                    <img src={`${BASE}/icons/svg-4.svg`} width="14" height="14" alt="" className={projectCollapsed ? "chevron chevron--closed" : "chevron"} />
                    <strong>{project.name}</strong>
                    <span>{plural(project.step_count, "step", "steps")} · {plural(project.task_count, "task", "tasks")}</span>
                  </button>
                  {!projectCollapsed && <ProjectTable project={project} onStatusChange={onStatusChange} />}
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}

function ProjectTable({ project, onStatusChange }: { project: ProjectGroup; onStatusChange: (taskId: string, status: TaskStatus) => void }): JSX.Element {
  const rows = project.steps.flatMap((step) => step.tasks.map((task) => ({ stepName: step.name, task })));
  return (
    <div className="project-table" role="table" aria-label={`${project.name} tasks`}>
      <div className="project-table__head" role="row">
        <span role="columnheader">Step</span>
        <span role="columnheader">Task</span>
        <span role="columnheader">Status</span>
      </div>
      {rows.map(({ stepName, task }) => (
        <div className="project-table__row" role="row" key={task.id}>
          <span className="truncate" title={stepName}>{stepName}</span>
          <span className="task-status-name"><span className={statusDotClass(task.name as TaskStatus)} />{task.name}</span>
          <StatusControl task={task} onStatusChange={onStatusChange} />
        </div>
      ))}
    </div>
  );
}

function FlatTable({ rows, page, pageSize, onStatusChange }: { rows: WorklistTask[]; page: number; pageSize: number; onStatusChange: (taskId: string, status: TaskStatus) => void }): JSX.Element {
  const start = (page - 1) * pageSize;
  const visible = rows.slice(start, start + pageSize);
  return (
    <section className="flat-card" aria-label="Filtered worklist results">
      <div className="flat-head">
        <button type="button">Client</button>
        <button type="button">Project</button>
        <button type="button">Step</button>
        <button type="button">Task</button>
        <span>Status</span>
      </div>
      {visible.map((row) => (
        <div className="flat-row" key={row.id}>
          <strong className="truncate" title={row.client_name}>{row.client_name}</strong>
          <span className="truncate" title={row.project_name}>{row.project_name}</span>
          <span className="truncate" title={row.step_name}>{row.step_name}</span>
          <span className="task-status-name"><span className={statusDotClass(row.name as TaskStatus)} />{row.name}</span>
          <StatusControl task={row} onStatusChange={onStatusChange} />
        </div>
      ))}
      {visible.length === 0 && <div className="empty-state empty-state--table">No tasks match the selected filters</div>}
    </section>
  );
}

function FilterPanel({ rows, draft, setDraft, onApply, onClear }: { rows: WorklistTask[]; draft: FilterState; setDraft: (next: FilterState) => void; onApply: () => void; onClear: () => void }): JSX.Element {
  const clientOptions = ["Blue Wave", "Apex Global", "Meridian Corp", "NovaTech", "Quantum Ltd"];
  const projectOptions = uniqueValues(rows, "project_name").slice(0, 4);
  const stepOptions = uniqueValues(rows, "step_name").slice(0, 4);
  const taskOptions = ["Review", "Approval", "Input Required"];
  const count = activeFilterCount(draft);

  const toggleString = (field: "clients" | "projects" | "steps" | "tasks", value: string) => {
    const current = draft[field];
    setDraft({ ...draft, [field]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value] });
  };

  const toggleStatus = (value: TaskStatus) => {
    const current = draft.statuses;
    setDraft({ ...draft, statuses: current.includes(value) ? current.filter((item) => item !== value) : [...current, value] });
  };

  const renderGroup = (title: string, options: string[], selected: string[], onToggle: (value: string) => void) => (
    <div className="filter-group">
      <label className="filter-group-title">{title}</label>
      <label className="check-row">
        <input type="checkbox" checked={selected.length === 0} onChange={() => setDraft({ ...draft, [title.toLowerCase() + "s"]: [] })} />
        <span>All</span>
      </label>
      {options.map((option) => (
        <label className="check-row" key={option}>
          <input type="checkbox" checked={selected.includes(option)} onChange={() => onToggle(option)} />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );

  return (
    <aside className="filter-panel" aria-label="Filters">
      <h3>Filters</h3>
      <div className="filter-panel-body">
        {renderGroup("Client", clientOptions, draft.clients, (value) => toggleString("clients", value))}
        {renderGroup("Project", projectOptions, draft.projects, (value) => toggleString("projects", value))}
        {renderGroup("Step", stepOptions, draft.steps, (value) => toggleString("steps", value))}
        {renderGroup("Task", taskOptions, draft.tasks, (value) => toggleString("tasks", value))}
        <div className="filter-group filter-group--status">
          <label className="filter-group-title">Status</label>
          <label className="check-row">
            <input type="checkbox" checked={draft.statuses.length === 0} onChange={() => setDraft({ ...draft, statuses: [] })} />
            <span>All</span>
          </label>
          {STATUS_OPTIONS.map((option) => (
            <label className="check-row" key={option}>
              <input type="checkbox" checked={draft.statuses.includes(option)} onChange={() => toggleStatus(option)} />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="filter-panel-actions">
        <button className="clear-button" type="button" onClick={onClear}>Clear All</button>
        <button className="apply-button" type="button" onClick={onApply}>Apply({count})</button>
      </div>
    </aside>
  );
}

function Pagination({ total, page, pageSize, onPageChange, pageSizeLabel, onPageSizeChange }: { total: number; page: number; pageSize: number; onPageChange: (page: number) => void; pageSizeLabel: string; onPageSizeChange: (size: number) => void }): JSX.Element {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return (
    <div className="pagination-bar">
      <div className="pagination-summary">
        <span>{pageSizeLabel === "Clients per page" ? `${total} tasks across 5 clients` : `Showing ${start}–${end} of ${total} results`}</span>
        <label>
          <span>{pageSizeLabel}</span>
          <select value={pageSize} onChange={(event: { target: { value: string } }) => onPageSizeChange(Number(event.target.value))}>
            {PAGE_SIZE_OPTIONS.map((size) => <option value={size} key={size}>{size}</option>)}
          </select>
        </label>
      </div>
      {pageSizeLabel !== "Clients per page" && total > pageSize && (
        <div className="page-buttons" aria-label="Pagination">
          <button type="button" disabled={page === 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
            <button className={number === page ? "page-active" : ""} type="button" onClick={() => onPageChange(number)} key={number}>{number}</button>
          ))}
          <button type="button" disabled={page === pageCount} onClick={() => onPageChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}

function WorklistScreen(): JSX.Element {
  const [user, setUser] = useState<User | null>(null);
  const [clients, setClients] = useState<ClientGroup[]>([]);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [flatPageSize, setFlatPageSize] = useState(10);
  const [flatPage, setFlatPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [draftFilters, setDraftFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getUserProfile().then((profile) => {
      if (active) setUser(profile);
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      setLoading(true);
      getWorklist(search)
        .then((response) => {
          if (active) setClients(response.clients);
        })
        .catch(() => {
          if (active) setToast({ message: "Unable to load worklist", tone: "error" });
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 160);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const allRows = useMemo(() => flattenClients(clients), [clients]);
  const filteredRows = useMemo(() => filterRows(allRows, appliedFilters), [allRows, appliedFilters]);
  const showFlat = isFilterOpen || activeFilterCount(appliedFilters) > 0;
  const visibleClients = clients.slice(0, pageSize);
  const noResults = search.trim().length > 0 && allRows.length === 0;

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    const previous = clients;
    setClients((current) => current.map((client) => ({
      ...client,
      projects: client.projects.map((project) => ({
        ...project,
        steps: project.steps.map((step) => ({
          ...step,
          tasks: step.tasks.map((task) => (task.id === taskId ? { ...task, status } : task)),
        })),
      })),
    })));
    try {
      await updateTaskStatus(taskId, { status });
      setToast({ message: "Status updated", tone: "success" });
    } catch {
      setClients(previous);
      setToast({ message: "Status update failed", tone: "error" });
    }
  };

  const handleApplyFilters = async () => {
    setAppliedFilters(draftFilters);
    setFlatPage(1);
    const payload: WorklistFilterRequest = { ...draftFilters, page: 1, page_size: flatPageSize };
    try {
      const response: FlatWorklistResponse = await filterWorklist(payload);
      if (response.total === 0) setToast({ message: "No tasks match the selected filters", tone: "error" });
    } catch {
      setToast({ message: "Filter request failed", tone: "error" });
    }
  };

  const handleClearFilters = () => {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setFlatPage(1);
  };

  return (
    <div className="app-shell">
      <Header />
      <Sidebar user={user} />
      <main className="main-content">
        <section className="page-heading">
          <h1>My Worklist</h1>
          <p>Tasks assigned to you across all projects</p>
        </section>
        <section className="toolbar" aria-label="Worklist tools">
          <label className="search-field">
            <Search size={16} />
            <input value={search} onChange={(event: { target: { value: string } }) => setSearch(event.target.value)} placeholder="Search clients, projects or steps..." />
          </label>
          <button className={`toolbar-button ${isFilterOpen ? "toolbar-button--active" : ""}`} type="button" onClick={() => setIsFilterOpen((open) => !open)} aria-label="Open filters">
            <Filter size={18} />
          </button>
          <div className="view-toggle" aria-label="View options">
            <button type="button" className={showFlat ? "view-toggle__active" : ""} onClick={() => setIsFilterOpen(true)} aria-label="List view"><LayoutList size={16} /></button>
            <button type="button" className={!showFlat ? "view-toggle__active" : ""} onClick={() => setIsFilterOpen(false)} aria-label="Grouped view"><Grid2X2 size={16} /></button>
          </div>
        </section>
        {loading && <div className="loading-line" />}
        {noResults && <div className="empty-state">No results found for '{search}'</div>}
        {!noResults && showFlat ? (
          <FlatTable rows={filteredRows} page={flatPage} pageSize={flatPageSize} onStatusChange={handleStatusChange} />
        ) : (
          !noResults && <HierarchyView clients={visibleClients} onStatusChange={handleStatusChange} />
        )}
        <Pagination
          total={showFlat ? filteredRows.length : allRows.length}
          page={flatPage}
          pageSize={showFlat ? flatPageSize : pageSize}
          onPageChange={setFlatPage}
          pageSizeLabel={showFlat ? "Results per page" : "Clients per page"}
          onPageSizeChange={showFlat ? setFlatPageSize : setPageSize}
        />
        <footer className="page-footer">© 2026 Accenture. All rights reserved.</footer>
      </main>
      {isFilterOpen && (
        <FilterPanel rows={allRows} draft={draftFilters} setDraft={setDraftFilters} onApply={handleApplyFilters} onClear={handleClearFilters} />
      )}
      <Link className="ai-chat" to="/chat" aria-label="AI Chat"><MessageSquare size={26} /></Link>
      {toast && <div className={`toast toast--${toast.tone}`} role="status">{toast.message}</div>}
    </div>
  );
}

function App(): JSX.Element {
  return (
    <Routes>
      <Route path="/" element={<WorklistScreen />} />
      <Route path="/worklist" element={<WorklistScreen />} />
      <Route path="*" element={<WorklistScreen />} />
    </Routes>
  );
}

export default App;
