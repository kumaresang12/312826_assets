import { useEffect, useMemo, useRef, useState } from 'react';
import { BASE, get_worklist_filter_options, get_worklist_grouped, get_worklist_tasks, update_worklist_task_status } from '../api-client';
import type { GroupedWorklistResponse, SortBy, SortOrder, TaskStatus, TaskType, WorklistFilterOptions, WorklistTask, WorklistTaskParams } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';

const COLS: { key: SortBy; label: string; width: string }[] = [
  { key: 'client_name', label: 'Client', width: '23%' },
  { key: 'project_name', label: 'Project', width: '23%' },
  { key: 'step_name', label: 'Step', width: '19%' },
  { key: 'task_type', label: 'Task', width: '17%' },
];

function taskDotClass(t: TaskType): string {
  if (t === 'Review') return 'review';
  if (t === 'Approval') return 'approval';
  return 'input';
}

export default function WorklistPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [clientIds, setClientIds] = useState<string[]>([]);
  const [projectIds, setProjectIds] = useState<string[]>([]);
  const [taskTypes, setTaskTypes] = useState<TaskType[]>([]);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [sortBy, setSortBy] = useState<SortBy>('assigned_at');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [grouped, setGrouped] = useState<GroupedWorklistResponse | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [draftClients, setDraftClients] = useState<string[]>([]);
  const [draftProjects, setDraftProjects] = useState<string[]>([]);
  const [draftTypes, setDraftTypes] = useState<TaskType[]>([]);
  const [collapsedClients, setCollapsedClients] = useState<Record<string, boolean>>({});
  const [collapsedProjects, setCollapsedProjects] = useState<Record<string, boolean>>({});
  const initialLoad = useRef(true);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const params = useMemo<WorklistTaskParams>(() => ({
    search: debouncedSearch || undefined,
    client_id: clientIds.length ? clientIds : undefined,
    project_id: projectIds.length ? projectIds : undefined,
    task_type: taskTypes.length ? taskTypes : undefined,
    status: statusFilter || undefined,
    view,
    sort_by: sortBy,
    order,
    page,
    page_size: pageSize,
  }), [debouncedSearch, clientIds, projectIds, taskTypes, statusFilter, view, sortBy, order, page, pageSize]);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      if (view === 'grouped') {
        const r = await get_worklist_grouped({
          search: debouncedSearch || undefined,
          client_id: clientIds.length ? clientIds : undefined,
          project_id: projectIds.length ? projectIds : undefined,
          task_type: taskTypes.length ? taskTypes : undefined,
          status: statusFilter || undefined,
          page, page_size: pageSize,
        });
        setGrouped(r);
        setTotalItems(r.total_tasks);
        setTotalPages(r.pagination.total_pages);
      } else {
        const r = await get_worklist_tasks(params);
        setTasks(r.items);
        setTotalItems(r.pagination.total_items);
        setTotalPages(r.pagination.total_pages);
      }
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      if (!silent) setLoading(false);
      initialLoad.current = false;
    }
  };

  useEffect(() => { load(false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [params]);
  useEffect(() => {
    const i = setInterval(() => load(true), 60000);
    return () => clearInterval(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 2200); return () => clearTimeout(t); }
  }, [toast]);

  const openFilters = async () => {
    setDraftClients(clientIds); setDraftProjects(projectIds); setDraftTypes(taskTypes);
    setFilterOpen(true);
    if (!filterOptions) {
      try { const o = await get_worklist_filter_options(); setFilterOptions(o); }
      catch (e) { setToast((e as Error).message); }
    }
  };

  const handleSort = (k: SortBy) => {
    if (sortBy === k) setOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortBy(k); setOrder('asc'); }
  };

  const handleStatus = async (t: WorklistTask) => {
    const next: TaskStatus = t.status === 'Completed' ? 'Pending' : 'Completed';
    setPendingId(t.id);
    try {
      const u = await update_worklist_task_status(t.id, next);
      setTasks(prev => prev.map(x => x.id === u.id ? u : x));
      if (grouped) {
        setGrouped({
          ...grouped,
          clients: grouped.clients.map(c => ({
            ...c,
            projects: c.projects.map(p => ({
              ...p,
              tasks: p.tasks.map(tk => tk.id === u.id ? u : tk),
            })),
          })),
        });
      }
      setToast(next === 'Completed' ? 'Marked as completed' : 'Marked as pending');
    } catch (e) { setToast((e as Error).message); }
    finally { setPendingId(null); }
  };

  const applyFilters = () => {
    setClientIds(draftClients); setProjectIds(draftProjects); setTaskTypes(draftTypes);
    setPage(1); setFilterOpen(false);
  };
  const clearFilters = () => { setDraftClients([]); setDraftProjects([]); setDraftTypes([]); };

  const allClientsChecked = filterOptions ? draftClients.length === 0 : false;
  const allProjectsChecked = filterOptions ? draftProjects.length === 0 : false;
  const allTasksChecked = draftTypes.length === 0;
  const totalAppliedCount = draftClients.length + draftProjects.length + draftTypes.length;

  const toggleAllClients = () => setDraftClients([]);
  const toggleAllProjects = () => setDraftProjects([]);
  const toggleAllTasks = () => setDraftTypes([]);

  const toggleClient = (id: string) => setCollapsedClients(s => ({ ...s, [id]: !s[id] }));
  const toggleProject = (id: string) => setCollapsedProjects(s => ({ ...s, [id]: !s[id] }));

  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  const visiblePages = useMemo(() => {
    const arr: number[] = [];
    const max = Math.max(1, totalPages);
    for (let i = 1; i <= Math.min(max, 5); i++) arr.push(i);
    return arr;
  }, [totalPages]);

  const totalClients = grouped?.total_clients ?? 0;

  return (
    <div>
      <div className="wl-header">
        <h1 className="wl-title">My Worklist</h1>
        <p className="wl-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="wl-toolbar">
        <div className="wl-search">
          <img src={`${BASE}/icons/svg-48.svg`} alt="search" />
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <button className={`wl-filter-btn ${filterOpen ? 'active' : ''}`} onClick={openFilters} aria-label="Filter">
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" />
        </button>
        <div className="wl-view-toggle">
          <button className={`wl-view-btn ${view === 'flat' ? 'active' : ''}`} onClick={() => { setView('flat'); setPage(1); }} aria-label="List view">
            <img src={`${BASE}/icons/svg-49.svg`} alt="list" />
          </button>
          <div className="wl-view-divider" />
          <button className={`wl-view-btn ${view === 'grouped' ? 'active' : ''}`} onClick={() => { setView('grouped'); setPage(1); }} aria-label="Grouped view">
            <img src={`${BASE}/icons/svg-50.svg`} alt="grouped" />
          </button>
        </div>

        {filterOpen && (
          <>
            <div className="filter-popover-backdrop" onClick={() => setFilterOpen(false)} />
            <div className="filter-popover" role="dialog" aria-label="Filters">
              <div className="filter-popover-header">
                <h3 className="filter-popover-title">Filters</h3>
              </div>
              <div className="filter-popover-cols">
                <div>
                  <div className="filter-col-label">CLIENT</div>
                  <div className="filter-options-list">
                    <label className="filter-option">
                      <input type="checkbox" checked={allClientsChecked} onChange={toggleAllClients} />
                      <span className="filter-option-label">All</span>
                    </label>
                    {(filterOptions?.clients || []).map(c => (
                      <label key={c.id} className="filter-option">
                        <input
                          type="checkbox"
                          checked={draftClients.includes(c.id)}
                          onChange={e => setDraftClients(p => e.target.checked ? [...p, c.id] : p.filter(x => x !== c.id))}
                        />
                        <span className="filter-option-label muted">{c.name}</span>
                      </label>
                    ))}
                    {!filterOptions && <div style={{ color: 'var(--color-primary)', fontSize: 12 }}>Loading…</div>}
                  </div>
                </div>

                <div>
                  <div className="filter-col-label">PROJECT</div>
                  <div className="filter-options-list">
                    <label className="filter-option">
                      <input type="checkbox" checked={allProjectsChecked} onChange={toggleAllProjects} />
                      <span className="filter-option-label">All</span>
                    </label>
                    {(filterOptions?.projects || []).map(p => (
                      <label key={p.id} className="filter-option">
                        <input
                          type="checkbox"
                          checked={draftProjects.includes(p.id)}
                          onChange={e => setDraftProjects(prev => e.target.checked ? [...prev, p.id] : prev.filter(x => x !== p.id))}
                        />
                        <span className="filter-option-label muted">{p.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="filter-col-label">TASK</div>
                  <div className="filter-options-list">
                    <label className="filter-option">
                      <input type="checkbox" checked={allTasksChecked} onChange={toggleAllTasks} />
                      <span className="filter-option-label">All</span>
                    </label>
                    {TASK_TYPE_OPTIONS.map(t => (
                      <label key={t} className="filter-option">
                        <input
                          type="checkbox"
                          checked={draftTypes.includes(t)}
                          onChange={e => setDraftTypes(prev => e.target.checked ? [...prev, t] : prev.filter(x => x !== t))}
                        />
                        <span className="filter-option-label muted">{t}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="filter-popover-footer">
                <button className="filter-clear-btn" onClick={clearFilters}>Clear All</button>
                <button className="filter-apply-btn" onClick={applyFilters}>
                  Apply{totalAppliedCount > 0 ? `(${totalAppliedCount})` : ''}
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {view === 'flat' ? (
        <div className="wl-table-card">
          <table className="wl-table">
            <colgroup>
              <col className="col-client" />
              <col className="col-project" />
              <col className="col-step" />
              <col className="col-task" />
              <col className="col-status" />
            </colgroup>
            <thead>
              <tr>
                {COLS.map(c => (
                  <th key={c.key}>
                    <span className="th-inner" onClick={() => handleSort(c.key)}>
                      {c.label}
                      <span style={{ fontSize: 10, color: sortBy === c.key ? 'var(--color-secondary)' : 'var(--color-primary)' }}>
                        {sortBy === c.key ? (order === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </span>
                  </th>
                ))}
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && initialLoad.current ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="skeleton-row">
                    {Array.from({ length: 5 }).map((_x, j) => <td key={j}><div className="skeleton-bar" /></td>)}
                  </tr>
                ))
              ) : error ? (
                <tr><td colSpan={5}>
                  <div className="wl-error">
                    <div>Unable to load tasks. Please try again.</div>
                    <button onClick={() => load(false)} style={{ marginTop: 12, padding: '8px 16px', background: 'var(--color-secondary)', color: '#fff', borderRadius: 8 }}>Retry</button>
                  </div>
                </td></tr>
              ) : tasks.length === 0 ? (
                <tr><td colSpan={5}>
                  <div className="wl-empty">
                    {debouncedSearch || clientIds.length || projectIds.length || taskTypes.length ? 'No matching tasks found' : 'No tasks pending'}
                  </div>
                </td></tr>
              ) : (
                tasks.map(t => (
                  <tr key={t.id}>
                    <td className="cell-bold">{t.client_name}</td>
                    <td>{t.project_name}</td>
                    <td>{t.step_name}</td>
                    <td>
                      <span className="task-cell">
                        <span className={`task-dot ${taskDotClass(t.task_type)}`} />
                        <span className="task-label">{t.task_type}</span>
                      </span>
                    </td>
                    <td>
                      <button
                        className={`status-btn ${t.status === 'Completed' ? 'completed' : ''}`}
                        onClick={() => handleStatus(t)}
                        disabled={pendingId === t.id}
                      >
                        {t.status === 'Completed' ? (
                          <>Completed <img src={`${BASE}/icons/svg-8.svg`} alt="check" /></>
                        ) : (pendingId === t.id ? 'Updating…' : 'Mark as Completed')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="wl-grouped">
          {loading && initialLoad.current ? (
            <div style={{ padding: 24 }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} style={{ marginBottom: 12 }}><div className="skeleton-bar" style={{ height: 42 }} /></div>
              ))}
            </div>
          ) : error ? (
            <div className="wl-error">
              <div>Unable to load tasks. Please try again.</div>
              <button onClick={() => load(false)} style={{ marginTop: 12, padding: '8px 16px', background: 'var(--color-secondary)', color: '#fff', borderRadius: 8 }}>Retry</button>
            </div>
          ) : !grouped || grouped.clients.length === 0 ? (
            <div className="wl-empty">
              {debouncedSearch || clientIds.length || projectIds.length || taskTypes.length ? 'No matching tasks found' : 'No tasks pending'}
            </div>
          ) : (
            grouped.clients.map(client => {
              const clientCollapsed = !!collapsedClients[client.client_id];
              return (
                <div key={client.client_id} className="wl-client-block">
                  <button className="wl-client-header" onClick={() => toggleClient(client.client_id)}>
                    <img src={`${BASE}/icons/svg-51.svg`} alt="toggle" className={clientCollapsed ? 'collapsed' : ''} style={{ width: 16, height: 16 }} />
                    <span className="wl-client-name">{client.client_name}</span>
                    <span className="wl-client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
                  </button>
                  {!clientCollapsed && client.projects.map(project => {
                    const projectCollapsed = !!collapsedProjects[project.project_id];
                    return (
                      <div key={project.project_id} className="wl-project-block">
                        <button className="wl-project-header" onClick={() => toggleProject(project.project_id)}>
                          <img src={`${BASE}/icons/svg-52.svg`} alt="toggle" className={projectCollapsed ? 'collapsed' : ''} style={{ width: 14, height: 14 }} />
                          <span className="wl-project-name">{project.project_name}</span>
                          <span className="wl-project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                        </button>
                        {!projectCollapsed && (
                          <>
                            <div className="wl-sub-thead">
                              <span className="col col-step-h">Step</span>
                              <span className="col col-task-h">Task</span>
                              <span className="col col-status-h">Status</span>
                              <span className="col col-action-h"></span>
                            </div>
                            {project.tasks.map(t => (
                              <div key={t.id} className="wl-task-row">
                                <span className="wl-task-step">{t.step_name}</span>
                                <span className="wl-task-type-cell">
                                  <span className={`task-dot ${taskDotClass(t.task_type)}`} />
                                  <span className="task-label">{t.task_type}</span>
                                </span>
                                <span className="wl-task-status-cell">
                                  <button
                                    className={`status-btn ${t.status === 'Completed' ? 'completed' : ''}`}
                                    onClick={() => handleStatus(t)}
                                    disabled={pendingId === t.id}
                                  >
                                    {t.status === 'Completed' ? 'Completed' : (pendingId === t.id ? 'Updating…' : 'Mark as Completed')}
                                  </button>
                                </span>
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="wl-pager">
        <div className="wl-pager-left">
          <span>{view === 'grouped' ? `${totalItems} task${totalItems !== 1 ? 's' : ''} across ${totalClients} client${totalClients !== 1 ? 's' : ''}` : `Showing ${start}–${end} of ${totalItems} results`}</span>
          <span className="wl-pager-rpp">
            <span>{view === 'grouped' ? 'Clients per page' : 'Results per page'}</span>
            <select className="wl-pager-select" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </span>
        </div>
        {view === 'flat' && (
          <div className="wl-pager-right">
            <button className="pager-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} aria-label="Prev">
              <img src={`${BASE}/icons/svg-19.svg`} alt="prev" />
            </button>
            {visiblePages.map(n => (
              <button key={n} className={`pager-btn ${n === page ? 'active' : ''}`} onClick={() => setPage(n)}>{n}</button>
            ))}
            <button className="pager-btn" onClick={() => setPage(p => Math.min(totalPages || 1, p + 1))} disabled={page >= totalPages} aria-label="Next">
              <img src={`${BASE}/icons/svg-20.svg`} alt="next" />
            </button>
          </div>
        )}
      </div>

      {statusFilter && (
        <div style={{ display: 'none' }}>{statusFilter}</div>
      )}
      <button onClick={() => setStatusFilter('')} style={{ display: 'none' }} aria-hidden="true" />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}