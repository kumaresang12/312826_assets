import { useEffect, useRef, useState, useCallback } from 'react';
import { BASE, list_worklist_tasks, list_clients, update_worklist_task_status } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, WorklistTaskGroup, Client, ViewMode, SortBy, SortOrder, TaskType } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';

const taskTypeClass = (t: TaskType): string => {
  if (t === 'Review') return 'review';
  if (t === 'Approval') return 'approval';
  return 'input';
};

const PROJECT_OPTIONS = ['Technology Reinvention', 'SAP S/4HANA Enhancement', 'SAP S/4HANA Optimization', 'SAP S/4HANA Future', 'SAP S/4HANA Maintenance'];

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [groups, setGroups] = useState<WorklistTaskGroup[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const [params, setParams] = useState<WorklistTaskListParams>({
    page: 1, page_size: 10, view: 'flat', sort_by: 'assigned_at', order: 'desc'
  });
  const [searchInput, setSearchInput] = useState('');
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 15, total_pages: 2 });
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<{ client_id: string[]; project_name: string[]; task_type: TaskType[]; client_all: boolean; project_all: boolean; task_all: boolean }>({
    client_id: [], project_name: [], task_type: [], client_all: true, project_all: true, task_all: true
  });
  const [collapsedClients, setCollapsedClients] = useState<Record<string, boolean>>({});
  const [collapsedProjects, setCollapsedProjects] = useState<Record<string, boolean>>({});

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filterBtnRef = useRef<HTMLButtonElement | null>(null);

  const loadTasks = useCallback(async (p: WorklistTaskListParams) => {
    setLoading(true); setError(null);
    try {
      const res = await list_worklist_tasks(p);
      setTasks(res.items || []);
      setGroups(res.groups || []);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadTasks(params); }, [params, loadTasks]);
  useEffect(() => { list_clients().then(setClients).catch(() => {}); }, []);
  useEffect(() => {
    const t = setInterval(() => loadTasks(params), 60000);
    return () => clearInterval(t);
  }, [params, loadTasks]);

  const onSearchChange = (v: string) => {
    setSearchInput(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setParams(prev => ({ ...prev, search: v || undefined, page: 1 }));
    }, 350);
  };

  const toggleSort = (key: SortBy) => {
    setParams(prev => {
      const isSame = prev.sort_by === key;
      const nextOrder: SortOrder = isSame && prev.order === 'desc' ? 'asc' : 'desc';
      return { ...prev, sort_by: key, order: nextOrder, page: 1 };
    });
  };

  const setView = (v: ViewMode) => setParams(prev => ({ ...prev, view: v }));
  const setPage = (p: number) => setParams(prev => ({ ...prev, page: p }));
  const setPageSize = (s: number) => setParams(prev => ({ ...prev, page_size: s, page: 1 }));

  const toggleStatus = async (task: WorklistTask) => {
    setPendingId(task.id);
    try {
      const next = task.status === 'Pending' ? 'Completed' : 'Pending';
      const updated = await update_worklist_task_status(task.id, { status: next });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      setGroups(prev => prev.map(g => ({
        ...g,
        projects: g.projects.map(p => ({
          ...p,
          tasks: p.tasks.map(t => t.id === task.id ? updated : t)
        }))
      })));
      setToast(`Marked as ${next}`);
      setTimeout(() => setToast(null), 2000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 2500);
    } finally { setPendingId(null); }
  };

  const applyFilters = () => {
    const taskTypes = draftFilters.task_all ? undefined : (draftFilters.task_type.length ? draftFilters.task_type : undefined);
    const clientIds = draftFilters.client_all ? undefined : (draftFilters.client_id.length ? draftFilters.client_id : undefined);
    setParams(prev => ({
      ...prev,
      client_id: clientIds,
      task_type: taskTypes,
      page: 1
    }));
    setFilterOpen(false);
    setToast('Filters applied');
    setTimeout(() => setToast(null), 1800);
  };

  const clearFilters = () => {
    setDraftFilters({ client_id: [], project_name: [], task_type: [], client_all: true, project_all: true, task_all: true });
    setParams(prev => ({ ...prev, client_id: undefined, project_id: undefined, task_type: undefined, page: 1 }));
  };

  const toggleClientFilter = (id: string) => {
    setDraftFilters(prev => {
      const has = prev.client_id.includes(id);
      const next = has ? prev.client_id.filter(x => x !== id) : [...prev.client_id, id];
      return { ...prev, client_id: next, client_all: next.length === 0 };
    });
  };
  const toggleProjectFilter = (name: string) => {
    setDraftFilters(prev => {
      const has = prev.project_name.includes(name);
      const next = has ? prev.project_name.filter(x => x !== name) : [...prev.project_name, name];
      return { ...prev, project_name: next, project_all: next.length === 0 };
    });
  };
  const toggleTaskFilter = (t: TaskType) => {
    setDraftFilters(prev => {
      const has = prev.task_type.includes(t);
      const next = has ? prev.task_type.filter(x => x !== t) : [...prev.task_type, t];
      return { ...prev, task_type: next, task_all: next.length === 0 };
    });
  };

  const appliedCount =
    (draftFilters.client_all ? 0 : draftFilters.client_id.length) +
    (draftFilters.project_all ? 0 : draftFilters.project_name.length) +
    (draftFilters.task_all ? 0 : draftFilters.task_type.length);

  const startResult = (pagination.page - 1) * pagination.page_size + 1;
  const endResult = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  const toggleClient = (id: string) => setCollapsedClients(p => ({ ...p, [id]: !p[id] }));
  const toggleProject = (id: string) => setCollapsedProjects(p => ({ ...p, [id]: !p[id] }));

  const renderStatusCell = (t: WorklistTask) => (
    t.status === 'Completed' ? (
      <button className="pill-completed" onClick={() => toggleStatus(t)} disabled={pendingId === t.id}>
        Completed
        <img src={`${BASE}/icons/svg-114.svg`} alt="" />
      </button>
    ) : (
      <button className="btn-mark" onClick={() => toggleStatus(t)} disabled={pendingId === t.id}>
        {pendingId === t.id ? 'Updating…' : 'Mark as Completed'}
      </button>
    )
  );

  return (
    <div>
      <div style={{ padding: '0 8px' }}>
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>

        <div className="toolbar">
          <div className="search-input">
            <img src={`${BASE}/icons/svg-106.svg`} alt="search" />
            <input
              type="text"
              placeholder="Search clients, projects or steps..."
              value={searchInput}
              onChange={e => onSearchChange(e.target.value)}
            />
          </div>
          <button ref={filterBtnRef} className="icon-btn" onClick={() => setFilterOpen(o => !o)} aria-label="Filter" style={{ borderColor: filterOpen ? 'var(--color-secondary)' : undefined }}>
            <img src={`${BASE}/icons/material.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className={params.view === 'flat' ? 'active' : ''} onClick={() => setView('flat')} aria-label="Flat view">
              <img src={`${BASE}/icons/svg-107.svg`} alt="" style={{ width: 16, height: 16 }} />
            </button>
            <span className="vdivider" />
            <button className={params.view === 'grouped' ? 'active' : ''} onClick={() => setView('grouped')} aria-label="Grouped view">
              <img src={`${BASE}/icons/svg-108.svg`} alt="" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>

        {error && (
          <div className="error-banner">
            <span>Unable to load tasks. Please try again.</span>
            <button className="btn-mark" onClick={() => loadTasks(params)}>Retry</button>
          </div>
        )}

        {params.view === 'flat' ? (
          <div className="table-card">
            <div className="table-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th className="col-client"><span className="sort" onClick={() => toggleSort('client_name')}>Client <img src={`${BASE}/icons/svg-109.svg`} alt="" /></span></th>
                    <th className="col-project"><span className="sort" onClick={() => toggleSort('project_name')}>Project <img src={`${BASE}/icons/svg-109.svg`} alt="" /></span></th>
                    <th className="col-step"><span className="sort" onClick={() => toggleSort('step_name')}>Step <img src={`${BASE}/icons/svg-109.svg`} alt="" /></span></th>
                    <th className="col-task"><span className="sort" onClick={() => toggleSort('task_type')}>Task <img src={`${BASE}/icons/svg-109.svg`} alt="" /></span></th>
                    <th className="col-status">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 8 }).map((_, i) => (
                      <tr key={i}>{Array.from({ length: 5 }).map((__, j) => <td key={j}><div className="skel" /></td>)}</tr>
                    ))
                  ) : tasks.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 60, color: 'var(--color-primary)' }}>
                      {searchInput ? 'No matching tasks found.' : 'No tasks pending'}
                    </td></tr>
                  ) : tasks.map(t => (
                    <tr key={t.id}>
                      <td className="client">{t.client_name}</td>
                      <td>{t.project_name}</td>
                      <td>{t.step_name}</td>
                      <td><span className={`task-pill ${taskTypeClass(t.task_type)}`}><span className="dot" />{t.task_type}</span></td>
                      <td>{renderStatusCell(t)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="group-card">
            {loading && groups.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--color-primary)' }}>Loading…</div>
            ) : groups.length === 0 ? (
              <div style={{ padding: 60, textAlign: 'center', color: 'var(--color-primary)' }}>
                {searchInput ? 'No matching tasks found.' : 'No tasks pending'}
              </div>
            ) : groups.map(g => {
              const clientCollapsed = collapsedClients[g.client_id];
              return (
                <div key={g.client_id}>
                  <button className="client-row" onClick={() => toggleClient(g.client_id)}>
                    <span className="chev">{clientCollapsed ? '▸' : '▾'}</span>
                    <span className="client-name">{g.client_name}</span>
                    <span className="client-meta">{g.project_count} projects · {g.task_count} tasks</span>
                  </button>
                  {!clientCollapsed && g.projects.map(proj => {
                    const projCollapsed = collapsedProjects[proj.project_id];
                    return (
                      <div key={proj.project_id}>
                        <button className="project-row" onClick={() => toggleProject(proj.project_id)}>
                          <span className="chev">{projCollapsed ? '▸' : '▾'}</span>
                          <span className="project-name">{proj.project_name}</span>
                          <span className="project-meta">{proj.step_count} steps · {proj.task_count} tasks</span>
                        </button>
                        {!projCollapsed && (
                          <>
                            <div className="step-header-row">
                              <span></span>
                              <span className="lbl">Step</span>
                              <span className="lbl">Task</span>
                              <span className="lbl">Status</span>
                              <span></span>
                            </div>
                            {proj.tasks.map(t => (
                              <div key={t.id} className="step-row">
                                <span></span>
                                <span className="step-name">{t.step_name}</span>
                                <span className={`task-pill ${taskTypeClass(t.task_type)}`}><span className="dot" />{t.task_type}</span>
                                <span>{renderStatusCell(t)}</span>
                                <span></span>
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

        <div className="pagination-row">
          <div className="pag-left">
            <span>
              {params.view === 'grouped'
                ? `${pagination.total_items} tasks across ${groups.length} clients`
                : `Showing ${pagination.total_items === 0 ? 0 : startResult}–${endResult} of ${pagination.total_items} results`}
            </span>
            <span style={{ marginLeft: 12 }}>{params.view === 'grouped' ? 'Clients per page' : 'Results per page'}</span>
            <select className="results-select" value={pagination.page_size} onChange={e => setPageSize(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          {params.view === 'flat' && (
            <div className="pag-right">
              <button className="pag-btn" disabled={pagination.page <= 1} onClick={() => setPage(pagination.page - 1)} aria-label="Prev">
                <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
              </button>
              {Array.from({ length: Math.max(pagination.total_pages, 1) }).map((_, i) => {
                const n = i + 1;
                return (
                  <button key={n} className={`pag-btn ${pagination.page === n ? 'active' : ''}`} onClick={() => setPage(n)}>{n}</button>
                );
              })}
              <button className="pag-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => setPage(pagination.page + 1)} aria-label="Next">
                <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
              </button>
            </div>
          )}
        </div>
      </div>

      {filterOpen && (
        <>
          <div className="filter-popover-backdrop" onClick={() => setFilterOpen(false)} />
          <div className="filter-popover" role="dialog" aria-label="Filters">
            <div className="filter-popover-header">Filters</div>
            <div className="filter-popover-body">
              <div className="filter-col">
                <div className="filter-col-title">CLIENT</div>
                <label className="filter-check">
                  <input type="checkbox" checked={draftFilters.client_all} onChange={() => setDraftFilters(p => ({ ...p, client_all: !p.client_all, client_id: [] }))} />
                  <span>All</span>
                </label>
                {clients.map(c => (
                  <label key={c.id} className="filter-check">
                    <input type="checkbox" checked={!draftFilters.client_all && draftFilters.client_id.includes(c.id)} onChange={() => toggleClientFilter(c.id)} />
                    <span>{c.name}</span>
                  </label>
                ))}
                {clients.length === 0 && (
                  <>
                    {['Apex Global', 'Meridian Corp', 'NovaTech', 'Quantum Ltd'].map(n => (
                      <label key={n} className="filter-check">
                        <input type="checkbox" disabled />
                        <span>{n}</span>
                      </label>
                    ))}
                  </>
                )}
              </div>
              <div className="filter-col">
                <div className="filter-col-title">PROJECT</div>
                <label className="filter-check">
                  <input type="checkbox" checked={draftFilters.project_all} onChange={() => setDraftFilters(p => ({ ...p, project_all: !p.project_all, project_name: [] }))} />
                  <span>All</span>
                </label>
                {PROJECT_OPTIONS.map(p => (
                  <label key={p} className="filter-check">
                    <input type="checkbox" checked={!draftFilters.project_all && draftFilters.project_name.includes(p)} onChange={() => toggleProjectFilter(p)} />
                    <span>{p}</span>
                  </label>
                ))}
              </div>
              <div className="filter-col">
                <div className="filter-col-title">TASK</div>
                <label className="filter-check">
                  <input type="checkbox" checked={draftFilters.task_all} onChange={() => setDraftFilters(p => ({ ...p, task_all: !p.task_all, task_type: [] }))} />
                  <span>All</span>
                </label>
                {TASK_TYPE_OPTIONS.map(t => (
                  <label key={t} className="filter-check">
                    <input type="checkbox" checked={!draftFilters.task_all && draftFilters.task_type.includes(t)} onChange={() => toggleTaskFilter(t)} />
                    <span>{t}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-popover-footer">
              <button className="filter-clear" onClick={clearFilters}>Clear All</button>
              <button className="filter-apply" onClick={applyFilters}>Apply({appliedCount})</button>
            </div>
          </div>
        </>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}