import { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_worklist_tasks, list_worklist_grouped_by_client, list_clients, list_projects, update_worklist_task_status } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, Client, Project, TaskType, TaskStatus, SortBy, Order, WorklistGroupedClient, WorklistGroupedProject } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';

type ViewMode = 'flat' | 'grouped';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>('flat');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<TaskType[]>([]);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [sortBy, setSortBy] = useState<SortBy>('assigned_at');
  const [order, setOrder] = useState<Order>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [grouped, setGrouped] = useState<WorklistGroupedClient[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [collapsedClients, setCollapsedClients] = useState<Record<string, boolean>>({});
  const [collapsedProjects, setCollapsedProjects] = useState<Record<string, boolean>>({});

  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { const t = setTimeout(() => setDebouncedSearch(search), 250); return () => clearTimeout(t); }, [search]);
  useEffect(() => { list_clients().then(setClients).catch(() => {}); list_projects({ page_size: 100 }).then(r => setProjects(r.items)).catch(() => {}); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const params: WorklistTaskListParams = useMemo(() => ({
    search: debouncedSearch || undefined,
    client_id: selectedClientIds.length ? selectedClientIds : undefined,
    project_id: selectedProjectIds.length ? selectedProjectIds : undefined,
    task_type: selectedTaskTypes.length ? selectedTaskTypes : undefined,
    status: statusFilter || undefined,
    sort_by: sortBy, order, page, page_size: pageSize,
  }), [debouncedSearch, selectedClientIds, selectedProjectIds, selectedTaskTypes, statusFilter, sortBy, order, page, pageSize]);

  const loadFlat = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); setError(null);
    try {
      const r = await list_worklist_tasks(params);
      setTasks(r.items); setTotalItems(r.pagination.total_items); setTotalPages(r.pagination.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { if (!silent) setLoading(false); }
  }, [params]);

  const loadGrouped = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); setError(null);
    try {
      const r = await list_worklist_grouped_by_client({
        search: debouncedSearch || undefined,
        client_id: selectedClientIds.length ? selectedClientIds : undefined,
        project_id: selectedProjectIds.length ? selectedProjectIds : undefined,
        task_type: selectedTaskTypes.length ? selectedTaskTypes : undefined,
        page, page_size: pageSize,
      });
      setGrouped(r.clients); setTotalItems(r.total_tasks); setTotalClients(r.total_clients); setTotalPages(r.pagination.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { if (!silent) setLoading(false); }
  }, [debouncedSearch, selectedClientIds, selectedProjectIds, selectedTaskTypes, page, pageSize]);

  useEffect(() => { if (viewMode === 'flat') loadFlat(); else loadGrouped(); }, [viewMode, loadFlat, loadGrouped]);

  useEffect(() => {
    const id = setInterval(() => { if (viewMode === 'flat') loadFlat(true); else loadGrouped(true); }, 60000);
    return () => clearInterval(id);
  }, [viewMode, loadFlat, loadGrouped]);

  const handleSort = (col: SortBy) => {
    if (sortBy === col) setOrder(o => o === 'asc' ? 'desc' : 'asc'); else { setSortBy(col); setOrder('asc'); }
    setPage(1);
  };

  const toggleStatus = async (task: WorklistTask) => {
    setPendingTaskId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
      const updated = await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
      setGrouped(gs => gs.map(c => ({
        ...c,
        projects: c.projects.map(p => ({
          ...p,
          tasks: p.tasks.map(t => t.id === updated.id ? updated : t),
        })),
      })));
      setToast(`Task ${updated.status === 'Completed' ? 'completed' : 'reopened'}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setPendingTaskId(null); }
  };

  const handleApplyFilters = () => { setPage(1); setFilterOpen(false); };
  const handleClearFilters = () => { setSelectedClientIds([]); setSelectedProjectIds([]); setSelectedTaskTypes([]); setStatusFilter(''); };
  const filterCount = selectedClientIds.length + selectedProjectIds.length + selectedTaskTypes.length + (statusFilter ? 1 : 0);

  const allClientsSelected = clients.length > 0 && selectedClientIds.length === clients.length;
  const allProjectsSelected = projects.length > 0 && selectedProjectIds.length === projects.length;
  const allTaskTypesSelected = selectedTaskTypes.length === TASK_TYPE_OPTIONS.length;

  const toggleAllClients = () => setSelectedClientIds(allClientsSelected ? [] : clients.map(c => c.id));
  const toggleAllProjects = () => setSelectedProjectIds(allProjectsSelected ? [] : projects.map(p => p.id));
  const toggleAllTaskTypes = () => setSelectedTaskTypes(allTaskTypesSelected ? [] : [...TASK_TYPE_OPTIONS]);

  const taskTypeDot = (t: TaskType) => t === 'Review' ? 'task-dot--review' : t === 'Approval' ? 'task-dot--approval' : 'task-dot--input';
  const isFiltering = !!debouncedSearch || filterCount > 0;

  const renderFlatRow = (task: WorklistTask) => (
    <div className="table-row" key={task.id}>
      <div className="cell cell--strong">{task.client_name}</div>
      <div className="cell">{task.project_name}</div>
      <div className="cell">{task.step_name}</div>
      <div className="cell-task">
        <span className={`task-dot ${taskTypeDot(task.task_type)}`} />
        <span className="task-label">{task.task_type}</span>
      </div>
      <div className="cell-status">
        {task.status === 'Pending' ? (
          <button className="btn-mark" onClick={() => toggleStatus(task)} disabled={pendingTaskId === task.id}>
            {pendingTaskId === task.id ? 'Updating…' : 'Mark as Completed'}
          </button>
        ) : (
          <button className="pill-completed" onClick={() => toggleStatus(task)} disabled={pendingTaskId === task.id}>
            <img src={`${BASE}/icons/svg-114.svg`} alt="check" />
            <span>Completed</span>
          </button>
        )}
      </div>
    </div>
  );

  const renderGroupedTaskRow = (task: WorklistTask) => (
    <div className="grouped-task-row" key={task.id}>
      <div className="grouped-task-row__step" title={task.step_name}>{task.step_name}</div>
      <div className="grouped-task-row__task">
        <span className={`task-dot ${taskTypeDot(task.task_type)}`} />
        <span className="task-label">{task.task_type}</span>
      </div>
      <div className="grouped-task-row__status">
        {task.status === 'Pending' ? (
          <button className="btn-mark" onClick={() => toggleStatus(task)} disabled={pendingTaskId === task.id}>
            {pendingTaskId === task.id ? 'Updating…' : 'Mark as Completed'}
          </button>
        ) : (
          <button className="pill-completed" onClick={() => toggleStatus(task)} disabled={pendingTaskId === task.id}>
            <img src={`${BASE}/icons/svg-114.svg`} alt="check" />
            <span>Completed</span>
          </button>
        )}
      </div>
      <div className="grouped-task-row__action" />
    </div>
  );

  const renderGroupedProject = (proj: WorklistGroupedProject) => {
    const collapsed = collapsedProjects[proj.project_id] === true;
    return (
      <div key={proj.project_id}>
        <button
          className="grouped-project__header"
          onClick={() => setCollapsedProjects(s => ({ ...s, [proj.project_id]: !collapsed }))}
        >
          <img
            src={`${BASE}/icons/svg-109.svg`}
            alt="toggle"
            className={`grouped-project__chev ${collapsed ? 'grouped-project__chev--closed' : 'grouped-project__chev--open'}`}
            style={{ width: 14, height: 14 }}
          />
          <span className="grouped-project__name">{proj.project_name}</span>
          <span className="grouped-project__meta">{proj.step_count} step{proj.step_count !== 1 ? 's' : ''} · {proj.task_count} task{proj.task_count !== 1 ? 's' : ''}</span>
        </button>
        {!collapsed && (
          <>
            <div className="grouped-subhead">
              <div className="grouped-subhead__col">Step</div>
              <div className="grouped-subhead__col">Task</div>
              <div className="grouped-subhead__col">Status</div>
              <div />
            </div>
            {proj.tasks.map(renderGroupedTaskRow)}
          </>
        )}
      </div>
    );
  };

  const renderGroupedClient = (client: WorklistGroupedClient) => {
    const collapsed = collapsedClients[client.client_id] === true;
    return (
      <div className="grouped-client" key={client.client_id}>
        <button
          className="grouped-client__header"
          onClick={() => setCollapsedClients(s => ({ ...s, [client.client_id]: !collapsed }))}
        >
          <img
            src={`${BASE}/icons/svg-109.svg`}
            alt="toggle"
            className={`grouped-client__chev ${collapsed ? 'grouped-client__chev--closed' : 'grouped-client__chev--open'}`}
            style={{ width: 16, height: 16 }}
          />
          <span className="grouped-client__name">{client.client_name}</span>
          <span className="grouped-client__meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
        </button>
        {!collapsed && client.projects.map(renderGroupedProject)}
      </div>
    );
  };

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">My Worklist</h1>
        <p className="page__subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="toolbar">
        <div className="search-input">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" />
          <input type="text" placeholder="Search clients, projects or steps..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <button className={`icon-btn-44 ${filterOpen || filterCount > 0 ? 'icon-btn-44--active' : ''}`} onClick={() => setFilterOpen(o => !o)} aria-label="filter">
          <img src={`${BASE}/icons/svg-108.svg`} alt="filter" />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle__btn ${viewMode === 'flat' ? 'view-toggle__btn--active' : ''}`} onClick={() => setViewMode('flat')} aria-label="list view">
            <img src={`${BASE}/icons/svg-107.svg`} alt="list" />
          </button>
          <div className="view-toggle__divider" />
          <button className={`view-toggle__btn ${viewMode === 'grouped' ? 'view-toggle__btn--active' : ''}`} onClick={() => setViewMode('grouped')} aria-label="grouped view">
            <img src={`${BASE}/icons/svg-108.svg`} alt="grouped" />
          </button>
        </div>

        {filterOpen && (
          <>
            <div className="filter-popover-backdrop" onClick={() => setFilterOpen(false)} />
            <div className="filter-popover" role="dialog" aria-label="Filters">
              <div className="filter-popover__header">
                <div className="filter-popover__title">Filters</div>
              </div>
              <div className="filter-popover__cols">
                <div>
                  <div className="filter-popover__col-title">Client</div>
                  <div className="filter-popover__opts">
                    <label className="filter-popover__check">
                      <input type="checkbox" checked={allClientsSelected} onChange={toggleAllClients} />
                      <span>All</span>
                    </label>
                    {clients.map(c => (
                      <label key={c.id} className="filter-popover__check">
                        <input type="checkbox" checked={selectedClientIds.includes(c.id)}
                          onChange={e => setSelectedClientIds(s => e.target.checked ? [...s, c.id] : s.filter(x => x !== c.id))} />
                        <span>{c.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="filter-popover__col-title">Project</div>
                  <div className="filter-popover__opts">
                    <label className="filter-popover__check">
                      <input type="checkbox" checked={allProjectsSelected} onChange={toggleAllProjects} />
                      <span>All</span>
                    </label>
                    {projects.map(p => (
                      <label key={p.id} className="filter-popover__check">
                        <input type="checkbox" checked={selectedProjectIds.includes(p.id)}
                          onChange={e => setSelectedProjectIds(s => e.target.checked ? [...s, p.id] : s.filter(x => x !== p.id))} />
                        <span>{p.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="filter-popover__col-title">Task</div>
                  <div className="filter-popover__opts">
                    <label className="filter-popover__check">
                      <input type="checkbox" checked={allTaskTypesSelected} onChange={toggleAllTaskTypes} />
                      <span>All</span>
                    </label>
                    {TASK_TYPE_OPTIONS.map(t => (
                      <label key={t} className="filter-popover__check">
                        <input type="checkbox" checked={selectedTaskTypes.includes(t)}
                          onChange={e => setSelectedTaskTypes(s => e.target.checked ? [...s, t] : s.filter(x => x !== t))} />
                        <span>{t}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="filter-popover__footer">
                <button className="filter-popover__clear" onClick={handleClearFilters}>Clear All</button>
                <button className="filter-popover__apply" onClick={handleApplyFilters}>Apply({filterCount})</button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="table-card">
        {viewMode === 'flat' && (
          <div className="table-head">
            <button className="table-head__col" onClick={() => handleSort('client_name')}>
              <span>Client</span>
            </button>
            <button className="table-head__col" onClick={() => handleSort('project_name')}>
              <span>Project</span>
            </button>
            <button className="table-head__col" onClick={() => handleSort('step_name')}>
              <span>Step</span>
            </button>
            <button className="table-head__col" onClick={() => handleSort('task_type')}>
              <span>Task</span>
            </button>
            <div className="table-head__col table-head__col--static"><span>Status</span></div>
          </div>
        )}

        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div className="skeleton-row" key={i}>
              <div className="skeleton-cell" /><div className="skeleton-cell" /><div className="skeleton-cell" /><div className="skeleton-cell" /><div className="skeleton-cell" />
            </div>
          ))
        ) : error ? (
          <div className="state-block">
            <h3>Unable to load tasks</h3>
            <p>Please try again.</p>
            <button onClick={() => viewMode === 'flat' ? loadFlat() : loadGrouped()}>Retry</button>
          </div>
        ) : viewMode === 'flat' ? (
          tasks.length === 0 ? (
            <div className="state-block">
              <h3>{isFiltering ? 'No matching tasks found' : 'No tasks pending'}</h3>
              <p>{isFiltering ? 'Try adjusting your filters or search.' : 'You are all caught up.'}</p>
            </div>
          ) : tasks.map(renderFlatRow)
        ) : (
          grouped.length === 0 ? (
            <div className="state-block">
              <h3>{isFiltering ? 'No matching tasks found' : 'No tasks pending'}</h3>
              <p>{isFiltering ? 'Try adjusting your filters or search.' : 'You are all caught up.'}</p>
            </div>
          ) : grouped.map(renderGroupedClient)
        )}
      </div>

      <div className="pagination-row">
        <div className="pagination-info">
          {viewMode === 'grouped' ? (
            <span className="results-text">{totalItems} task{totalItems !== 1 ? 's' : ''} across {totalClients} client{totalClients !== 1 ? 's' : ''}</span>
          ) : (
            <span className="results-text">Showing {totalItems === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalItems)} of {totalItems} results</span>
          )}
          <div className="per-page">
            <span>{viewMode === 'grouped' ? 'Clients per page' : 'Results per page'}</span>
            <select className="per-page__select" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
            </select>
          </div>
        </div>
        {totalPages > 1 && (
          <div className="pagination-controls">
            <button className={`pg-btn ${page === 1 ? 'pg-btn--disabled' : ''}`} disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))} aria-label="previous">‹</button>
            {Array.from({ length: Math.max(1, totalPages) }).slice(0, 5).map((_, i) => {
              const n = i + 1;
              return <button key={n} className={`pg-btn ${page === n ? 'pg-btn--active' : ''}`} onClick={() => setPage(n)}>{n}</button>;
            })}
            <button className={`pg-btn ${page >= totalPages ? 'pg-btn--disabled' : ''}`} disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} aria-label="next">›</button>
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
      <span style={{ display: 'none' }} onClick={() => navigate('/worklist')} />
    </div>
  );
}