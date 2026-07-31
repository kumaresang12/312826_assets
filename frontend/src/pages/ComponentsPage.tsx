import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMember, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<Component[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    status: (searchParams.get('status') as Status) || undefined,
    priority: undefined,
    phase: undefined,
    assigned_to: undefined,
    page: 1,
    page_size: 20,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [createForm, setCreateForm] = useState<ComponentCreate>({
    name: '',
    angular_path: '',
    priority: 'P1',
    phase: 0,
    estimated_hours: 0,
    status: 'pending',
  });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTeamMembers = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadTeamMembers(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters({ ...filters, search: val, page: 1 }), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    try {
      await create_component(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', angular_path: '', priority: 'P1', phase: 0, estimated_hours: 0, status: 'pending' });
      loadData(filters);
      setToast('Component created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = (item: Component) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description || '',
      angular_path: item.angular_path,
      react_path: item.react_path || '',
      status: item.status,
      priority: item.priority,
      phase: item.phase,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours ?? undefined,
      assigned_to_id: item.assigned_to_id || '',
      test_coverage: item.test_coverage ?? undefined,
      lighthouse_score: item.lighthouse_score ?? undefined,
      notes: item.notes || '',
    });
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_component(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      loadData(filters);
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: Component, newStatus: Status) => {
    try {
      await update_component(item.id, { status: newStatus });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getProgressColor = (val: number | null) => {
    if (val === null) return 'progress-gray';
    if (val < 50) return 'progress-red';
    if (val < 80) return 'progress-yellow';
    return 'progress-green';
  };
  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value as Status)} onClick={e => e.stopPropagation()}>
        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'phase', header: 'Phase', render: (v) => `Phase ${v}` },
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => String(v || '-') },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { key: 'actual_hours', header: 'Actual Hours', render: (v) => String(v ?? '-') },
    { key: 'test_coverage', header: 'Coverage', render: (v) => v !== null ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className={`progress-fill ${getProgressColor(v as number)}`} style={{ width: `${v}%` }} />
        </div>
        <span style={{ fontSize: '0.75rem' }}>{Number(v).toFixed(0)}%</span>
      </div>
    ) : '-' },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => v !== null ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className={`progress-fill ${getProgressColor(v as number)}`} style={{ width: `${v}%` }} />
        </div>
        <span style={{ fontSize: '0.75rem' }}>{v}</span>
      </div>
    ) : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Component</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search components..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as Status || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as Priority || undefined, page: 1 })}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.phase ?? ''} onChange={e => setFilters({ ...filters, phase: e.target.value ? parseInt(e.target.value) : undefined, page: 1 })}>
          <option value="">All Phases</option>
          {[0, 1, 2, 3, 4].map(p => <option key={p} value={p}>Phase {p}</option>)}
        </select>
        <select className="filter-select" value={filters.assigned_to || ''} onChange={e => setFilters({ ...filters, assigned_to: e.target.value || undefined, page: 1 })}>
          <option value="">All Assignees</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<Component>
              data={components}
              columns={columns}
              onRowClick={(row) => navigate(`/components/${row.id}`)}
              actions={(row) => (
                <div className="actions">
                  <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                  <button className="action-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </div>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Component</h3>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path *</label>
                <input type="text" className="form-input" value={createForm.angular_path} onChange={e => setCreateForm({ ...createForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input type="text" className="form-input" value={createForm.react_path || ''} onChange={e => setCreateForm({ ...createForm, react_path: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={createForm.status} onChange={e => setCreateForm({ ...createForm, status: e.target.value as Status })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select className="form-select" value={createForm.priority} onChange={e => setCreateForm({ ...createForm, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phase *</label>
                  <select className="form-select" value={createForm.phase} onChange={e => setCreateForm({ ...createForm, phase: parseInt(e.target.value) })}>
                    {[0, 1, 2, 3, 4].map(p => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours *</label>
                  <input type="number" className="form-input" min="0" value={createForm.estimated_hours} onChange={e => setCreateForm({ ...createForm, estimated_hours: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={createForm.assigned_to_id || ''} onChange={e => setCreateForm({ ...createForm, assigned_to_id: e.target.value || undefined })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input type="text" className="form-input" value={editForm.angular_path || ''} onChange={e => setEditForm({ ...editForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input type="text" className="form-input" value={editForm.react_path || ''} onChange={e => setEditForm({ ...editForm, react_path: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as Status })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={editForm.phase ?? ''} onChange={e => setEditForm({ ...editForm, phase: parseInt(e.target.value) })}>
                    {[0, 1, 2, 3, 4].map(p => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" min="0" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm({ ...editForm, estimated_hours: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" min="0" value={editForm.actual_hours ?? ''} onChange={e => setEditForm({ ...editForm, actual_hours: parseFloat(e.target.value) || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select className="form-select" value={editForm.assigned_to_id || ''} onChange={e => setEditForm({ ...editForm, assigned_to_id: e.target.value || undefined })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={editForm.test_coverage ?? ''} onChange={e => setEditForm({ ...editForm, test_coverage: parseFloat(e.target.value) || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Lighthouse Score</label>
                  <input type="number" className="form-input" min="0" max="100" value={editForm.lighthouse_score ?? ''} onChange={e => setEditForm({ ...editForm, lighthouse_score: parseInt(e.target.value) || undefined })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}