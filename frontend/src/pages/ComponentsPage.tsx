import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMemberResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, WAVE_OPTIONS, CATEGORY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

const statusColors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', migrated: 'pill-green', decommissioned: 'pill-dark' };
const waveColors: Record<string, string> = { foundation: 'pill-blue', coexistence: 'pill-purple', acceleration: 'pill-orange', completion: 'pill-green' };

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentListParams['status']) || undefined,
    wave: (searchParams.get('wave') as ComponentListParams['wave']) || undefined,
    category: (searchParams.get('category') as ComponentListParams['category']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', wave: 'foundation', category: 'medium_traffic' });
  const [saving, setSaving] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_components(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch {}
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadTeamMembers();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300));
  };

  const handleCreate = () => {
    setEditItem(null);
    setForm({ name: '', wave: 'foundation', category: 'medium_traffic' });
    setModalOpen(true);
  };

  const handleEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      wave: item.wave,
      category: item.category,
      angular_path: item.angular_path || '',
      react_path: item.react_path || '',
      test_coverage: item.test_coverage,
      assigned_to_id: item.assigned_to_id,
    });
    setModalOpen(true);
  };

  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete component "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (item: ComponentResponse, newStatus: string) => {
    try {
      await update_component(item.id, { status: newStatus as ComponentUpdate['status'] });
      setStatusDropdown(null);
      loadData(filters);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill ${statusColors[row.status]}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="inline-dropdown" onClick={(e) => e.stopPropagation()}>
              {COMPONENT_STATUS_OPTIONS.map((s) => (
                <div key={s} className="inline-dropdown-option" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'wave', header: 'Wave', render: (_, row) => <span className={`pill ${waveColors[row.wave]}`}>{row.wave}</span> },
    { key: 'category', header: 'Category', render: (v) => String(v).replace('_', ' ') },
    {
      key: 'test_coverage',
      header: 'Test Coverage',
      render: (v) => {
        const val = Number(v);
        const color = val >= 80 ? 'green' : val >= 50 ? 'yellow' : 'red';
        return (
          <div>
            <span>{val.toFixed(0)}%</span>
            <div className="progress-bar" style={{ width: '60px', marginTop: '2px' }}>
              <div className={`progress-fill ${color}`} style={{ width: `${val}%` }} />
            </div>
          </div>
        );
      },
    },
    {
      key: 'rollout_percentage',
      header: 'Rollout',
      render: (v) => {
        const val = Number(v);
        return (
          <div>
            <span>{val}%</span>
            <div className="progress-bar" style={{ width: '60px', marginTop: '2px' }}>
              <div className="progress-fill green" style={{ width: `${val}%` }} />
            </div>
          </div>
        );
      },
    },
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => v || '—' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search components..." defaultValue={filters.search} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ComponentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.wave || ''} onChange={(e) => setFilters((f) => ({ ...f, wave: e.target.value as ComponentListParams['wave'] || undefined, page: 1 }))}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
        <select className="filter-select" value={filters.category || ''} onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value as ComponentListParams['category'] || undefined, page: 1 }))}>
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🧩</div>
            <p>No components found</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={handleCreate}>Add First Component</button>
          </div>
        ) : (
          <>
            <DataTable<ComponentResponse>
              data={items}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); navigate(`/components/${row.id}`); }} title="View">👁</button>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">✏️</button>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages} ({total} items)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" value={(form as ComponentUpdate).status || editItem.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}>
                      {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Wave <span className="required">*</span></label>
                  <select className="form-select" value={form.wave} onChange={(e) => setForm((f) => ({ ...f, wave: e.target.value as ComponentCreate['wave'] }))}>
                    {WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category <span className="required">*</span></label>
                  <select className="form-select" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as ComponentCreate['category'] }))}>
                    {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input type="text" className="form-input" value={form.angular_path || ''} onChange={(e) => setForm((f) => ({ ...f, angular_path: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={form.react_path || ''} onChange={(e) => setForm((f) => ({ ...f, react_path: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.test_coverage ?? ''} onChange={(e) => setForm((f) => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Rollout Percentage (%)</label>
                    <input type="number" className="form-input" min="0" max="100" value={(form as ComponentUpdate).rollout_percentage ?? editItem.rollout_percentage} onChange={(e) => setForm((f) => ({ ...f, rollout_percentage: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select className="form-select" value={form.assigned_to_id || ''} onChange={(e) => setForm((f) => ({ ...f, assigned_to_id: e.target.value || null }))}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}