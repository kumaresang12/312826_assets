import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMemberResponse, ComponentStatus, ComponentType } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
    component_type: (searchParams.get('component_type') as ComponentType) || undefined,
    assigned_to_id: searchParams.get('assigned_to_id') || undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '', component_type: 'utility', wave: 0, angular_path: '', estimated_hours: 0
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_team_members({ page_size: 100 });
        setTeamMembers(res.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);

  const loadData = async (p: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(p);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', component_type: 'utility', wave: 0, angular_path: '', estimated_hours: 0 });
    setModalOpen(true);
  };

  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      component_type: item.component_type,
      wave: item.wave,
      status: item.status,
      priority: item.priority,
      angular_path: item.angular_path,
      react_path: item.react_path,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours,
      assigned_to_id: item.assigned_to_id,
      notes: item.notes
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        await update_component(editItem.id, form as ComponentUpdate);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: ComponentResponse, newStatus: ComponentStatus) => {
    try {
      await update_component(item.id, { status: newStatus });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPillClass = (status: ComponentStatus) => {
    const map: Record<ComponentStatus, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red'
    };
    return map[status];
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'wave', header: 'Wave', render: v => <span className={`wave-badge wave-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getStatusPillClass(v as ComponentStatus)}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>
          {String(v).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {COMPONENT_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority' },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '-' },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { key: 'actual_hours', header: 'Actual Hours', render: v => v ?? '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ComponentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave ?? ''} onChange={e => setFilters(f => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
            <option value="">All</option>
            {[0,1,2,3,4,5].map(w => <option key={w} value={w}>Wave {w}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.component_type || ''} onChange={e => setFilters(f => ({ ...f, component_type: e.target.value as ComponentType || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <select className="filter-select" value={filters.assigned_to_id || ''} onChange={e => setFilters(f => ({ ...f, assigned_to_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            actions={row => (
              <div className="actions">
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/components/${row.id}`)}>View</button>
                <button className="btn btn-sm btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </div>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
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
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-select" value={form.component_type} onChange={e => setForm(f => ({ ...f, component_type: e.target.value as ComponentType }))}>
                  {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {[0,1,2,3,4,5].map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'not_started'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ComponentStatus }))}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Priority (1-5)</label>
                <input className="form-input" type="number" min={1} max={5} value={form.priority || 3} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={form.angular_path} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm(f => ({ ...f, react_path: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Estimated Hours</label>
                <input className="form-input" type="number" min={0} value={form.estimated_hours} onChange={e => setForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" min={0} value={form.actual_hours ?? ''} onChange={e => setForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to_id || ''} onChange={e => setForm(f => ({ ...f, assigned_to_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}