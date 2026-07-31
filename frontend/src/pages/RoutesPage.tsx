import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_routes, create_route, update_route, delete_route, get_route_stats, list_team_members } from '../api-client';
import type { RouteResponse, RouteCreate, RouteUpdate, RouteListParams, RouteStats, TeamMemberResponse } from '../types';
import { WAVE_OPTIONS, ROUTE_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
export default function RoutesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [routes, setRoutes] = useState<RouteResponse[]>([]);
  const [stats, setStats] = useState<RouteStats | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteResponse | null>(null);
  const [filters, setFilters] = useState<RouteListParams>({
    search: searchParams.get('search') || '',
    wave: (searchParams.get('wave') as RouteListParams['wave']) || undefined,
    status: (searchParams.get('status') as RouteListParams['status']) || undefined,
    complexity: (searchParams.get('complexity') as RouteListParams['complexity']) || undefined,
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<RouteCreate>({
    route_path: '',
    route_name: '',
    description: '',
    wave: 'wave_0',
    complexity: 'low',
    angular_components_count: 0,
    estimated_hours: undefined,
    assigned_member_id: null,
    notes: ''
  });
  const [editForm, setEditForm] = useState<RouteUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: RouteListParams) => {
    setLoading(true);
    try {
      const [routeData, statsData, membersData] = await Promise.all([
        list_routes(params),
        get_route_stats(),
        list_team_members({ page_size: 100 })
      ]);
      setRoutes(routeData.items);
      setTotal(routeData.total);
      setPage(routeData.page);
      setTotalPages(routeData.total_pages);
      setStats(statsData);
      setTeamMembers(membersData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof RouteListParams, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set(key, value);
    else newParams.delete(key);
    setSearchParams(newParams);
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handleCreate = async () => {
    try {
      await create_route(form);
      setShowModal(false);
      setForm({ route_path: '', route_name: '', description: '', wave: 'wave_0', complexity: 'low', angular_components_count: 0, estimated_hours: undefined, assigned_member_id: null, notes: '' });
      loadData(filters);
      setToast('Route created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingRoute) return;
    try {
      await update_route(editingRoute.id, editForm);
      setEditingRoute(null);
      loadData(filters);
      setToast('Route updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this route?')) return;
    try {
      await delete_route(id);
      loadData(filters);
      setToast('Route deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (route: RouteResponse, newStatus: string) => {
    try {
      await update_route(route.id, { status: newStatus as RouteUpdate['status'] });
      loadData(filters);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (route: RouteResponse) => {
    setEditingRoute(route);
    setEditForm({
      route_path: route.route_path,
      route_name: route.route_name,
      description: route.description || '',
      wave: route.wave,
      complexity: route.complexity,
      status: route.status,
      angular_components_count: route.angular_components_count,
      estimated_hours: route.estimated_hours || undefined,
      actual_hours: route.actual_hours || undefined,
      assigned_member_id: route.assigned_member_id,
      lighthouse_score: route.lighthouse_score || undefined,
      test_coverage_percent: route.test_coverage_percent || undefined,
      notes: route.notes || ''
    });
  };
  const scoreClass = (score: number | null) => {
    if (score === null) return '';
    if (score >= 90) return 'score-good';
    if (score >= 70) return 'score-ok';
    return 'score-bad';
  };
  const columns: Column<RouteResponse>[] = [
    { key: 'route_path', header: 'Path' },
    { key: 'route_name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'complexity', header: 'Complexity', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className={`inline-select pill-${v}`} value={String(v)} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value)}>
        {ROUTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'assigned_member_name', header: 'Assigned To', render: v => v || '-' },
    { key: 'lighthouse_score', header: 'Lighthouse', render: v => <span className={scoreClass(v as number | null)}>{v !== null ? v : '-'}</span> },
    { key: 'test_coverage_percent', header: 'Coverage', render: v => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Routes</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Route</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="card"><div className="stat-label">Total</div><div className="stat-value">{stats.total_routes}</div></div>
          <div className="card"><div className="stat-label">Deployed</div><div className="stat-value" style={{ color: 'var(--success)' }}>{stats.by_status.deployed}</div></div>
          <div className="card"><div className="stat-label">In Progress</div><div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.by_status.in_progress}</div></div>
          <div className="card"><div className="stat-label">Avg Score</div><div className={`stat-value ${scoreClass(stats.avg_lighthouse_score)}`}>{stats.avg_lighthouse_score?.toFixed(0) || '-'}</div></div>
        </div>
      )}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search routes..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.wave || ''} onChange={e => handleFilterChange('wave', e.target.value)}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {ROUTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={e => handleFilterChange('complexity', e.target.value)}>
          <option value="">All Complexity</option>
          {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={routes} columns={columns} keyField="id" onRowClick={row => navigate(`/routes/${row.id}`)} />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Route</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Route Path <span className="required">*</span></label>
                <input className="form-input" value={form.route_path} onChange={e => setForm({ ...form, route_path: e.target.value })} placeholder="/example" />
              </div>
              <div className="form-group">
                <label className="form-label">Route Name <span className="required">*</span></label>
                <input className="form-input" value={form.route_name} onChange={e => setForm({ ...form, route_name: e.target.value })} placeholder="Example Page" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={form.wave} onChange={e => setForm({ ...form, wave: e.target.value as typeof form.wave })}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity <span className="required">*</span></label>
                <select className="form-select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as typeof form.complexity })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Components Count</label>
                <input type="number" className="form-input" value={form.angular_components_count || 0} onChange={e => setForm({ ...form, angular_components_count: Number(e.target.value) })} min={0} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} step={0.5} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Member</label>
                <select className="form-select" value={form.assigned_member_id || ''} onChange={e => setForm({ ...form, assigned_member_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!form.route_path || !form.route_name}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editingRoute && (
        <div className="modal-overlay" onClick={() => setEditingRoute(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Route</h2>
              <button className="icon-btn" onClick={() => setEditingRoute(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Route Path</label>
                <input className="form-input" value={editForm.route_path || ''} onChange={e => setEditForm({ ...editForm, route_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Route Name</label>
                <input className="form-input" value={editForm.route_name || ''} onChange={e => setEditForm({ ...editForm, route_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave || ''} onChange={e => setEditForm({ ...editForm, wave: e.target.value as RouteUpdate['wave'] })}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || ''} onChange={e => setEditForm({ ...editForm, complexity: e.target.value as RouteUpdate['complexity'] })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as RouteUpdate['status'] })}>
                  {ROUTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Components Count</label>
                <input type="number" className="form-input" value={editForm.angular_components_count || 0} onChange={e => setEditForm({ ...editForm, angular_components_count: Number(e.target.value) })} min={0} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={editForm.estimated_hours || ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} step={0.5} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={editForm.actual_hours || ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} step={0.5} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Member</label>
                <select className="form-select" value={editForm.assigned_member_id || ''} onChange={e => setEditForm({ ...editForm, assigned_member_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score (0-100)</label>
                <input type="number" className="form-input" value={editForm.lighthouse_score || ''} onChange={e => setEditForm({ ...editForm, lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage % (0-100)</label>
                <input type="number" className="form-input" value={editForm.test_coverage_percent || ''} onChange={e => setEditForm({ ...editForm, test_coverage_percent: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} step={0.1} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingRoute(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}