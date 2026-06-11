import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { list_worklist_tasks, update_worklist_task_status, list_clients, list_projects } from '../api-client';
import type {
  WorklistTask, WorklistListParams, TaskType, TaskStatus,
  ViewMode, SortBy, Order, Client, Project, WorklistGroup
} from '../types';
import { TASK_TYPE_OPTIONS, TASK_STATUS_OPTIONS } from '../types';

const ICON = (n: string) => `${import.meta.env.BASE_URL}icons/${n}`;

const SORTABLE_COLS: { key: SortBy; label: string; width: string }[] = [
  { key: 'client_name', label: 'Client', width: '14%' },
  { key: 'project_name', label: 'Project', width: '22%' },
  { key: 'step_name', label: 'Step', width: '28%' },
  { key: 'task_type', label: 'Task', width: '14%' },
];

function TaskTypePill({ type }: { type: TaskType }) {
  const dotClass =
    type === 'Review' ? 'task-pill__dot--review' :
    type === 'Approval' ? 'task-pill__dot--approval' :
    'task-pill__dot--input';
  return (
    <span className="task-pill">
      <span className={`task-pill__dot ${dotClass}`} />
      <span>{type}</span>
    </span>
  );
}

function StatusToggle({ status, pending, onClick }: { status: TaskStatus; pending: boolean; onClick: () => void }) {
  if (status === 'Completed') {
    return (
      <button className="status-btn status-btn--completed" onClick={onClick} disabled={pending}>
        <span>{pending ? '...' : 'Completed'}</span>
        <span className="status-btn__check">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 8 7 12 13 4" />
          </svg>
        </span>
      </button>
    );
  }
  return (
    <button className="status-btn" onClick={onClick} disabled={pending}>
      {pending ? '...' : 'Mark as Completed'}
    </button>
  );
}

interface ClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}
interface ProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

function buildGroupsFromTasks(tasks: WorklistTask[], serverGroups?: WorklistGroup[] | null): ClientGroup[] {
  const taskById = new Map(tasks.map(t => [t.id, t]));

  if (serverGroups && serverGroups.length > 0) {
    return serverGroups.map(cg => ({
      client_id: cg.client_id,
      client_name: cg.client_name,
      project_count: cg.project_count,
      task_count: cg.task_count,
      projects: cg.projects.map(pg => ({
        project_id: pg.project_id,
        project_name: pg.project_name,
        step_count: pg.step_count,
        task_count: pg.task_count,
        tasks: pg.task_ids.map(id => taskById.get(id)).filter((t): t is WorklistTask => !!t),
      })),
    }));
  }

  const clientMap = new Map<string, ClientGroup>();
  for (const t of tasks) {
    let cg = clientMap.get(t.client_id);
    if (!cg) {
      cg = { client_id: t.client_id, client_name: t.client_name, project_count: 0, task_count: 0, projects: [] };
      clientMap.set(t.client_id, cg);
    }
    let pg = cg.projects.find(p => p.project_id === t.project_id);
    if (!pg) {
      pg = { project_id: t.project_id, project_name: t.project_name, step_count: 0, task_count: 0, tasks: [] };
      cg.projects.push(pg);
      cg.project_count++;
    }
    pg.tasks.push(t);
    pg.task_count++;
    cg.task_count++;
  }
  for (const cg of clientMap.values()) {
    for (const pg of cg.projects) {
      pg.step_count = new Set(pg.tasks.map(t => t.step_id)).size;
    }
  }
  return Array.from(clientMap.values());
}

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [groups, setGroups] = useState<WorklistGroup[] | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<WorklistListParams>({
    view: 'list', sort_by: 'assigned_at', order: 'desc', page: 1, page_size: 10,
  });
  const [searchInput, setSearchInput] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showFilter, setShowFilter] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [draftFilters, setDraftFilters] = useState<{
    client_id: string[]; project_id: string[];
    task_type: TaskType[]; status: TaskStatus[];
  }>({ client_id: [], project_id: [], task_type: [], status: [] });
  const [collapsedClients, setCollapsedClients] = useState<Set<string>>(new Set());
  const [collapsedProjects, setCollapsedProjects] = useState<Set<string>>(new Set());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);
  const filterBtnRef = useRef<HTMLButtonElement | null>(null);

  const load = useCallback(async (p: WorklistListParams) => {
    setLoading(true); setError(null);
    try {
      const res = await list_worklist_tasks(p);
      setTasks(res.items);
      setGroups(res.groups ?? null);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(params); }, [params, load]);

  useEffect(() => {
    const id = setInterval(() => { load(params); }, 60000);
    return () => clearInterval(id);
  }, [params, load]);

  useEffect(() => {
    list_clients().then(setClients).catch(() => {});
    list_projects({ page_size: 50 }).then(r => setProjects(r.items)).catch(() => {});
  }, []);

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 2500); return () => clearTimeout(t); }
  }, [toast]);

  useEffect(() => {
    if (!showFilter) return;
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        filterPopoverRef.current && !filterPopoverRef.current.contains(target) &&
        filterBtnRef.current && !filterBtnRef.current.contains(target)
      ) {
        setShowFilter(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [showFilter]);

  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setParams(p => ({ ...p, search: val || undefined, page: 1 }));
    }, 300);
  };

  const handleSort = (col: SortBy) => {
    setParams(p => {
      const newOrder: Order = (p.sort_by === col && p.order === 'asc') ? 'desc' : 'asc';
      return { ...p, sort_by: col, order: newOrder, page: 1 };
    });
  };

  const handleViewToggle = (v: ViewMode) => setParams(p => ({ ...p, view: v, page: 1 }));

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    setPendingId(task.id);
    try {
      const updated = await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      setToast(newStatus === 'Completed' ? 'Task completed' : 'Task reopened');
    } catch (e) { setToast((e as Error).message); }
    finally { setPendingId(null); }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > pagination.total_pages) return;
    setParams(p => ({ ...p, page: newPage }));
  };

  const handlePageSize = (size: number) => setParams(p => ({ ...p, page_size: size, page: 1 }));

  const openFilters = () => {
    setDraftFilters({
      client_id: params.client_id || [],
      project_id: params.project_id || [],
      task_type: params.task_type || [],
      status: params.status || [],
    });
    setShowFilter(s => !s);
  };

  const applyFilters = () => {
    setParams(p => ({
      ...p,
      client_id: draftFilters.client_id.length ? draftFilters.client_id : undefined,
      project_id: draftFilters.project_id.length ? draftFilters.project_id : undefined,
      task_type: draftFilters.task_type.length ? draftFilters.task_type : undefined,
      status: draftFilters.status.length ? draftFilters.status : undefined,
      page: 1,
    }));
    setShowFilter(false);
  };

  const clearFilters = () => {
    setDraftFilters({ client_id: [], project_id: [], task_type: [], status: [] });
  };

  const filterCount =
    (params.client_id?.length || 0) + (params.project_id?.length || 0) +
    (params.task_type?.length || 0) + (params.status?.length || 0);

  const draftCount =
    draftFilters.client_id.length + draftFilters.project_id.length +
    draftFilters.task_type.length + draftFilters.status.length;

  const start = pagination.total_items === 0 ? 0 : (pagination.page - 1) * pagination.page_size + 1;
  const end = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  const toggleArr = <T extends string>(arr: T[], v: T): T[] =>
    arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];

  const toggleSet = (set: Set<string>, id: string): Set<string> => {
    const ns = new Set(set);
    if (ns.has(id)) ns.delete(id); else ns.add(id);
    return ns;
  };

  const allClientsSelected = clients.length > 0 && draftFilters.client_id.length === 0;
  const allProjectsSelected = projects.length > 0 && draftFilters.project_id.length === 0;
  const allTasksSelected = draftFilters.task_type.length === 0;

  const toggleAllClients = () => {
    setDraftFilters(d => ({ ...d, client_id: [] }));
  };
  const toggleAllProjects = () => {
    setDraftFilters(d => ({ ...d, project_id: [] }));
  };
  const toggleAllTasks = () => {
    setDraftFilters(d => ({ ...d, task_type: [] }));
  };

  const clientGroups = useMemo(
    () => buildGroupsFromTasks(tasks, groups),
    [tasks, groups]
  );

  const isGrouped = params.view === 'grouped';

  const totalClientCount = clientGroups.length;

  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-header__title">My Worklist</h1>
        <p className="worklist-header__subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="worklist-toolbar">
        <div className="worklist-search">
          <span className="worklist-search__icon">
            <img src={ICON('svg-106.svg')} alt="search" style={{ width: 16, height: 16 }} />
          </span>
          <input
            className="worklist-search__input"
            placeholder="Search clients, projects or steps..."
            value={searchInput}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="worklist-filter-anchor">
          <button
            ref={filterBtnRef}
            className={`worklist-filter-btn ${showFilter ? 'worklist-filter-btn--active' : ''}`}
            onClick={openFilters}
            aria-label="Filter">
            <img src={ICON('svg-107.svg')} alt="filter" style={{ width: 18, height: 18 }} />
            {filterCount > 0 && (
              <span className="worklist-filter-badge">{filterCount}</span>
            )}
          </button>

          {showFilter && (
            <div className="filter-popover" ref={filterPopoverRef}>
              <div className="filter-popover__title">Filters</div>

              <div className="filter-popover__columns">
                <div className="filter-popover__col">
                  <div className="filter-popover__col-title">CLIENT</div>
                  <label className="filter-popover__check">
                    <input type="checkbox"
                           checked={allClientsSelected}
                           onChange={toggleAllClients} />
                    <span>All</span>
                  </label>
                  {clients.map(c => (
                    <label key={c.id} className="filter-popover__check">
                      <input type="checkbox"
                             checked={draftFilters.client_id.includes(c.id)}
                             onChange={() => setDraftFilters(d => ({ ...d, client_id: toggleArr(d.client_id, c.id) }))} />
                      <span>{c.name}</span>
                    </label>
                  ))}
                </div>

                <div className="filter-popover__col">
                  <div className="filter-popover__col-title">PROJECT</div>
                  <label className="filter-popover__check">
                    <input type="checkbox"
                           checked={allProjectsSelected}
                           onChange={toggleAllProjects} />
                    <span>All</span>
                  </label>
                  {projects.map(p => (
                    <label key={p.id} className="filter-popover__check">
                      <input type="checkbox"
                             checked={draftFilters.project_id.includes(p.id)}
                             onChange={() => setDraftFilters(d => ({ ...d, project_id: toggleArr(d.project_id, p.id) }))} />
                      <span>{p.name}</span>
                    </label>
                  ))}
                </div>

                <div className="filter-popover__col">
                  <div className="filter-popover__col-title">TASK</div>
                  <label className="filter-popover__check">
                    <input type="checkbox"
                           checked={allTasksSelected}
                           onChange={toggleAllTasks} />
                    <span>All</span>
                  </label>
                  {TASK_TYPE_OPTIONS.map(t => (
                    <label key={t} className="filter-popover__check">
                      <input type="checkbox"
                             checked={draftFilters.task_type.includes(t)}
                             onChange={() => setDraftFilters(d => ({ ...d, task_type: toggleArr(d.task_type, t) }))} />
                      <span>{t}</span>
                    </label>
                  ))}
                  <div className="filter-popover__col-title" style={{ marginTop: 16 }}>STATUS</div>
                  {TASK_STATUS_OPTIONS.map(s => (
                    <label key={s} className="filter-popover__check">
                      <input type="checkbox"
                             checked={draftFilters.status.includes(s)}
                             onChange={() => setDraftFilters(d => ({ ...d, status: toggleArr(d.status, s) }))} />
                      <span>{s}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="filter-popover__footer">
                <button className="filter-popover__clear" onClick={clearFilters}>Clear All</button>
                <button className="filter-popover__apply" onClick={applyFilters}>
                  Apply({draftCount})
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="worklist-viewtoggle">
          <button
            className={`worklist-viewtoggle__btn ${params.view === 'list' ? 'worklist-viewtoggle__btn--active' : ''}`}
            onClick={() => handleViewToggle('list')} aria-label="List view">
            <img src={ICON('svg-107.svg')} alt="list" style={{ width: 16, height: 16 }} />
          </button>
          <button
            className={`worklist-viewtoggle__btn ${params.view === 'grouped' ? 'worklist-viewtoggle__btn--active' : ''}`}
            onClick={() => handleViewToggle('grouped')} aria-label="Grouped view">
            <img src={ICON('svg-108.svg')} alt="grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>

      {error && (
        <div className="error-state">
          <span>Unable to load tasks. Please try again.</span>
          <button className="retry-btn" onClick={() => load(params)}>Retry</button>
        </div>
      )}

      {!isGrouped && (
        <div className="worklist-card">
          <div className="worklist-table__header">
            {SORTABLE_COLS.map(c => (
              <button key={c.key} className="worklist-th" onClick={() => handleSort(c.key)}
                      style={{ flex: `0 0 ${c.width}` }}>
                {c.label}
                <img src={ICON('svg-109.svg')} alt="sort" className="worklist-th__icon" />
              </button>
            ))}
            <div className="worklist-col-status worklist-th" style={{ cursor: 'default' }}>Status</div>
            <div className="worklist-col-action" />
          </div>

          {loading && tasks.length === 0 && Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="skeleton-row">
              <div className="skeleton-cell" style={{ flex: '0 0 14%' }} />
              <div className="skeleton-cell" style={{ flex: '0 0 22%' }} />
              <div className="skeleton-cell" style={{ flex: '0 0 28%' }} />
              <div className="skeleton-cell" style={{ flex: '0 0 14%' }} />
              <div className="skeleton-cell" style={{ flex: '0 0 18%' }} />
              <div className="skeleton-cell" style={{ flex: '0 0 4%' }} />
            </div>
          ))}

          {!loading && tasks.length === 0 && !error && (
            <div className="empty-state">
              <p style={{ color: 'var(--color-primary)', fontSize: 14 }}>
                {filterCount > 0 || params.search ? 'No matching tasks found' : 'No tasks pending'}
              </p>
            </div>
          )}

          {tasks.map(t => (
            <div key={t.id} className="worklist-table__row">
              <div className="worklist-col-client worklist-cell--strong">{t.client_name}</div>
              <div className="worklist-col-project worklist-cell--muted">{t.project_name}</div>
              <div className="worklist-col-step worklist-cell--muted">{t.step_name}</div>
              <div className="worklist-col-task"><TaskTypePill type={t.task_type} /></div>
              <div className="worklist-col-status">
                <StatusToggle status={t.status} pending={pendingId === t.id} onClick={() => handleStatusToggle(t)} />
              </div>
              <div className="worklist-col-action">
                <button className="row-action-btn" aria-label="Open">
                  <span style={{ fontSize: 18 }}>+</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isGrouped && (
        <div className="worklist-card">
          {!loading && clientGroups.length === 0 && !error && (
            <div className="empty-state">
              <p style={{ color: 'var(--color-primary)', fontSize: 14 }}>
                {filterCount > 0 || params.search ? 'No matching tasks found' : 'No tasks pending'}
              </p>
            </div>
          )}

          {clientGroups.map(cg => {
            const clientCollapsed = collapsedClients.has(cg.client_id);
            return (
              <div key={cg.client_id} className="wg-group">
                <button
                  className="wg-client-row"
                  onClick={() => setCollapsedClients(s => toggleSet(s, cg.client_id))}
                  aria-expanded={!clientCollapsed}>
                  <img
                    src={ICON('svg-109.svg')}
                    alt="toggle"
                    className={`wg-chev ${clientCollapsed ? 'wg-chev--collapsed' : ''}`}
                    style={{ width: 16, height: 16 }}
                  />
                  <span className="wg-client-name">{cg.client_name}</span>
                  <span className="wg-meta">
                    {cg.project_count} {cg.project_count === 1 ? 'project' : 'projects'} · {cg.task_count} {cg.task_count === 1 ? 'task' : 'tasks'}
                  </span>
                </button>

                {!clientCollapsed && cg.projects.map(pg => {
                  const projectCollapsed = collapsedProjects.has(pg.project_id);
                  return (
                    <div key={pg.project_id}>
                      <button
                        className="wg-project-row"
                        onClick={() => setCollapsedProjects(s => toggleSet(s, pg.project_id))}
                        aria-expanded={!projectCollapsed}>
                        <img
                          src={ICON('svg-109.svg')}
                          alt="toggle"
                          className={`wg-chev--sm ${projectCollapsed ? 'wg-chev--collapsed' : ''}`}
                          style={{ width: 14, height: 14 }}
                        />
                        <span className="wg-project-name">{pg.project_name}</span>
                        <span className="wg-meta">
                          {pg.step_count} {pg.step_count === 1 ? 'step' : 'steps'} · {pg.task_count} {pg.task_count === 1 ? 'task' : 'tasks'}
                        </span>
                      </button>

                      {!projectCollapsed && (
                        <>
                          <div className="wg-subheader">
                            <div className="wg-subheader__col wg-col-step">Step</div>
                            <div className="wg-subheader__col wg-col-task">Task</div>
                            <div className="wg-subheader__col wg-col-status">Status</div>
                            <div className="wg-col-spacer" />
                          </div>
                          {pg.tasks.map(t => (
                            <div key={t.id} className="wg-task-row">
                              <div className="wg-col-step wg-step-name">{t.step_name}</div>
                              <div className="wg-col-task"><TaskTypePill type={t.task_type} /></div>
                              <div className="wg-col-status">
                                <StatusToggle
                                  status={t.status}
                                  pending={pendingId === t.id}
                                  onClick={() => handleStatusToggle(t)}
                                />
                              </div>
                              <div className="wg-col-spacer" />
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      <div className="worklist-pagination">
        <div className="worklist-pagination__left">
          {isGrouped ? (
            <>
              <span>{pagination.total_items} tasks across {totalClientCount} {totalClientCount === 1 ? 'client' : 'clients'}</span>
              <div className="worklist-pagination__pp">
                <span>Clients per page</span>
                <select className="worklist-pp-select"
                        value={pagination.page_size}
                        onChange={(e) => handlePageSize(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <span>
                {pagination.total_items === 0
                  ? 'No results'
                  : `Showing ${start}–${end} of ${pagination.total_items} results`}
              </span>
              <div className="worklist-pagination__pp">
                <span>Results per page</span>
                <select className="worklist-pp-select"
                        value={pagination.page_size}
                        onChange={(e) => handlePageSize(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </>
          )}
        </div>

        {!isGrouped && (
          <div className="worklist-pagination__right">
            <button className="pagination-btn"
                    disabled={pagination.page <= 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                    aria-label="Previous">
              <img src={ICON('svg-125.svg')} alt="prev" style={{ width: 16, height: 16 }} />
            </button>
            {Array.from({ length: Math.max(1, pagination.total_pages) }).slice(0, 5).map((_, i) => {
              const pageNum = i + 1;
              return (
                <button key={pageNum}
                        className={`pagination-btn ${pagination.page === pageNum ? 'pagination-btn--active' : ''}`}
                        onClick={() => handlePageChange(pageNum)}>
                  {pageNum}
                </button>
              );
            })}
            <button className="pagination-btn"
                    disabled={pagination.page >= pagination.total_pages}
                    onClick={() => handlePageChange(pagination.page + 1)}
                    aria-label="Next">
              <img src={ICON('svg-126.svg')} alt="next" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}