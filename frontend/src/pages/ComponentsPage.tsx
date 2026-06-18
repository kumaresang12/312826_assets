import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, list_waves, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentStatus, Tier, WaveResponse, ComponentListParams } from '../types';
import { COMPONENT_STATUS_OPTIONS, TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    tier: 'tier_1',
    wave_id: '',
    description: '',
    priority: 5,
    status: 'pending',
    angular_path: '',
    react_path: '',
    estimated_hours: undefined,
    assignee: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const filters: ComponentListParams = {
    search: searchParams.get('search') || undefined,
    wave_id: searchParams.get('wave_id') || undefined,
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    tier: (searchParams.get('tier') as Tier) || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_components(filters);
      setComponents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadWaves();
  }, []);

  useEffect(() => {
    loadData();
  }, [searchParams.toString()]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') params.delete('page');
    setSearchParams(params);
  };

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => updateFilter('search', value), 300));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({
      name: '',
      tier: 'tier_1',
      wave_id: waves[0]?.id || '',
      description: '',
      priority: 5,
      status: 'pending',
      angular_path: '',
      react_path: '',
      estimated_hours: undefined,
      assignee: ''
    });
    setModalOpen(true);
  };

  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      tier: item.tier,
      wave_id: item.wave_id,
      description: item.description || '',
      priority: item.priority,
      status: item.status,
      angular_path: item.angular_path || '',
      react_path: item.react_path || '',
      estimated_hours: item.estimated_hours || undefined,
      assignee: item.assignee || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setComponents(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Component updated');
      } else {
        await create_component(form);
        await loadData();
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      setComponents(prev => prev.filter(c => c.id !== item.id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: ComponentStatus) => {
    const colors: Record<ComponentStatus, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-yellow',
      completed: 'pill-green',
      blocked: 'pill-red'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const getTierPill = (tier: Tier) => {
    const colors: Record<Tier, string> = {
      tier_1: 'pill-purple',
      tier_2: 'pill-indigo',
      tier_3: 'pill-slate'
    };
    return <span className={`pill ${colors[tier]}`}>{tier.replace('_', ' ')}</span>;
  };

  const getCoverageDisplay = (val: number | null) => {
    if (val === null) return '-';
    const cls = val > 85 ? 'coverage-good' : val >= 75 ? 'coverage-warn' : 'coverage-bad';
    return <span className={cls}>{val.toFixed(1)}%</span>;
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'tier', header: 'Tier', render: (v) => getTierPill(v as Tier) },
    { key: 'wave_name', header: 'Wave' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ComponentStatus) },
    { key: 'priority', header: 'Priority' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => getCoverageDisplay(v as number | null) }
  ];

  const currentPage = filters.page || 1;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            className="input"
            placeholder="Search components..."
            defaultValue={filters.search || ''}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={(e) => updateFilter('wave_id', e.target.value)}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => updateFilter('status', e.target.value)}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select className="select" value={filters.tier || ''} onChange={(e) => updateFilter('tier', e.target.value)}>
            <option value="">All</option>
            {TIER_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading components...</div>
      ) : (
        <>
          <DataTable
            data={components}
            columns={columns}
            onView={(item) => navigate(`/components/${item.id}`)}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={currentPage === 1} onClick={() => updateFilter('page', String(currentPage - 1))}>Prev</button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const p = i + 1;
                return (
                  <button key={p} className={`page-btn ${p === currentPage ? 'active' : ''}`} onClick={() => updateFilter('page', String(p))}>{p}</button>
                );
              })}
              <button className="page-btn" disabled={currentPage === totalPages} onClick={() => updateFilter('page', String(currentPage + 1))}>Next</button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input className="form-input" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tier <span className="required">*</span></label>
                  <select className="form-select" value={form.tier} onChange={e => setForm({...form, tier: e.target.value as Tier})}>
                    {TIER_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave <span className="required">*</span></label>
                  <select className="form-select" required value={form.wave_id} onChange={e => setForm({...form, wave_id: e.target.value})}>
                    <option value="">Select wave</option>
                    {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority (1-10)</label>
                  <input className="form-input" type="number" min="1" max="10" value={form.priority} onChange={e => setForm({...form, priority: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value as ComponentStatus})}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input className="form-input" value={form.angular_path} onChange={e => setForm({...form, angular_path: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={form.react_path} onChange={e => setForm({...form, react_path: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input className="form-input" type="number" min="0" value={form.estimated_hours || ''} onChange={e => setForm({...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={form.assignee} onChange={e => setForm({...form, assignee: e.target.value})} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}