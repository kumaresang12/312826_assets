import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMember, ComponentStatus, ComponentType, Priority } from '../types';
import { COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<Component[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    component_type: (searchParams.get('component_type') as ComponentType) || undefined,
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    phase: searchParams.get('phase') ? Number(searchParams.get('phase')) : undefined,
    assigned_to: searchParams.get('assigned_to') || undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<ComponentCreate>({
    name: '', angular_path: '', react_path: null, component_type: 'presentational',
    status: 'pending', phase: 0, priority: 'medium', complexity_score: 5,
    test_coverage: null, assigned_to: null, notes: null
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadTeam = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch (_) {}
  };

  useEffect(() => { loadTeam(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleFilter = (key: keyof ComponentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as ComponentListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({
      name: '', angular_path: '', react_path: null, component_type: 'presentational',
      status: 'pending', phase: 0, priority: 'medium', complexity_score: 5,
      test_coverage: null, assigned_to: null, notes: null
    });
    setModalOpen(true);
  };

  const openEdit = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name, angular_path: item.angular_path, react_path: item.react_path,
      component_type: item.component_type, status: item.status, phase: item.phase,
      priority: item.priority, complexity_score: item.complexity_score,
      test_coverage: item.test_coverage, assigned_to: item.assigned_to, notes: item.notes
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Component updated', 'success');
      } else {
        const created = await create_component(form);
        setItems([created, ...items]);
        showToast('Component created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Component deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = async (item: Component, status: ComponentStatus) => {
    try {
      const updated = await update_component(item.id, { status });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setStatusDropdown(null);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const statusColor = (s: ComponentStatus) => {
    const map: Record<ComponentStatus, string> = { pending: 'gray', in_progress: 'blue', testing: 'yellow', completed: 'green', blocked: 'red' };
    return map[s];
  };
  const typeColor = (t: ComponentType) => {
    const map: Record<ComponentType, string> = { presentational: 'cyan', container: 'indigo', smart: 'violet', shared: 'teal', legacy: 'amber' };
    return map[t];
  };
  const priorityColor = (p: Priority) => {
    const map: Record<Priority, string> = { low: 'gray', medium: 'blue', high: 'yellow', critical: 'red' };
    return map[p];
  };

  const getMemberName = (id: string | null) => teamMembers.find(m => m.id === id)?.name || '-';

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: v => <span className={`pill pill-${typeColor(v as ComponentType)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill pill-${statusColor(v as ComponentStatus)}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{String(v).replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {COMPONENT_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'phase', header: 'Phase' },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill pill-${priorityColor(v as Priority)}`}>{String(v)}</span> },
    { key: 'complexity_score', header: 'Complexity' },
    { key: 'test_coverage', header: 'Coverage', render: v => v !== null ? `${v}%` : '-' },
    { key: 'assigned_to', header: 'Assigned', render: v => getMemberName(v as string | null) },
    { key: 'updated_at', header: 'Updated', render: v => new Date(v as string).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.component_type || ''} onChange={e => handleFilter('component_type', e.target.value)}>
            <option value="">All</option>
            {COMPONENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilter('status', e.target.value)}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" value={filters.phase ?? ''} onChange={e => handleFilter('phase', e.target.value)}>
            <option value="">All</option>
            {[0,1,2,3,4].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <select className="filter-select" value={filters.assigned_to || ''} onChange={e => handleFilter('assigned_to', e.target.value)}>
            <option value="">All</option>
            {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            renderActions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Prev</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, page - 2) + i;
                if (p > totalPages) return null;
                return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
              })}
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path <span className="required">*</span></label>
                <input className="form-input" value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Type <span className="required">*</span></label>
                <select className="form-select" value={form.component_type} onChange={e => setForm({ ...form, component_type: e.target.value as ComponentType })}>
                  {COMPONENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase <span className="required">*</span></label>
                <select className="form-select" value={form.phase} onChange={e => setForm({ ...form, phase: Number(e.target.value) })}>
                  {[0,1,2,3,4].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity Score <span className="required">*</span></label>
                <input className="form-input" type="number" min="1" max="10" value={form.complexity_score} onChange={e => setForm({ ...form, complexity_score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.test_coverage ?? ''} onChange={e => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}