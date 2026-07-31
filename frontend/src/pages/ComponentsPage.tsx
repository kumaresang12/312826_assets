import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMemberResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, PHASE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', angular_path: '', phase: 'phase_1', complexity: 'medium', story_points: 1 });
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentListParams['status']) || undefined,
    phase: (searchParams.get('phase') as ComponentListParams['phase']) || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
    complexity: (searchParams.get('complexity') as ComponentListParams['complexity']) || undefined,
    sort_by: 'created_at',
    order: 'desc'
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ComponentListParams, pg = 1) => {
    setLoading(true);
    try {
      const res = await list_components({ ...params, page: pg, page_size: 20 });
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

  useEffect(() => {
    loadTeamMembers();
  }, []);

  useEffect(() => {
    loadData(filters, page);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };

  const handleSort = (key: keyof ComponentResponse) => {
    const sortKey = key as ComponentListParams['sort_by'];
    if (['name', 'story_points', 'due_date', 'created_at'].includes(String(key))) {
      setFilters(f => ({
        ...f,
        sort_by: sortKey,
        order: f.sort_by === sortKey && f.order === 'asc' ? 'desc' : 'asc'
      }));
    }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', angular_path: '', phase: 'phase_1', complexity: 'medium', story_points: 1 });
    setModalOpen(true);
  };

  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      angular_path: item.angular_path,
      react_path: item.react_path,
      phase: item.phase,
      complexity: item.complexity,
      story_points: item.story_points,
      assignee_id: item.assignee_id,
      due_date: item.due_date,
      notes: item.notes
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form, status: editItem.status, test_coverage: editItem.test_coverage };
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
      }
      setModalOpen(false);
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, status: ComponentResponse['status']) => {
    try {
      await update_component(id, { status });
      setComponents(prev => prev.map(c => c.id === id ? { ...c, status } : c));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const statusPillClass = (s: string) => {
    const map: Record<string, string> = { pending: 'gray', in_progress: 'blue', testing: 'yellow', completed: 'green', blocked: 'red' };
    return `pill pill-${map[s] || 'gray'}`;
  };

  const complexityPillClass = (c: string) => {
    const map: Record<string, string> = { low: 'green', medium: 'yellow', high: 'orange', critical: 'red' };
    return `pill pill-${map[c] || 'gray'}`;
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status', header: 'Status', render: (_, row) => (
        <div className="inline-dropdown">
          <span className={statusPillClass(row.status)} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="inline-dropdown-menu">
              {COMPONENT_STATUS_OPTIONS.map(s => (
                <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'phase', header: 'Phase', render: v => String(v).replace('_', ' ').toUpperCase() },
    { key: 'complexity', header: 'Complexity', render: (_, row) => <span className={complexityPillClass(row.complexity)}>{row.complexity}</span> },
    { key: 'story_points', header: 'Points' },
    { key: 'assignee_name', header: 'Assignee', render: v => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (_, row) => row.due_date ? <span className={row.is_overdue ? 'detail-value overdue' : ''}>{row.due_date}</span> : '-' },
    { key: 'test_coverage', header: 'Coverage', render: v => v !== null ? `${v}%` : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/components/${row.id}`)}>👁</button>
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={e => handleFilterChange('phase', e.target.value)}>
          <option value="">All Phases</option>
          {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ').toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={e => handleFilterChange('complexity', e.target.value)}>
          <option value="">All Complexity</option>
          {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={e => handleFilterChange('assignee_id', e.target.value)}>
          <option value="">All Assignees</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : components.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🧩</div>
          <p>No components found</p>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
        </div>
      ) : (
        <>
          <div className="card">
            <DataTable data={components} columns={columns} onSort={handleSort} sortBy={filters.sort_by as keyof ComponentResponse} sortOrder={filters.order} />
          </div>
          <div className="pagination">
            <button className="page-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
              return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>;
            })}
            <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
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
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={form.angular_path} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm(f => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={e => setForm(f => ({ ...f, phase: e.target.value as ComponentCreate['phase'] }))}>
                  {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ').toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={form.complexity} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as ComponentCreate['complexity'] }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Story Points</label>
                <input className="form-input" type="number" min="1" max="100" value={form.story_points} onChange={e => setForm(f => ({ ...f, story_points: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}