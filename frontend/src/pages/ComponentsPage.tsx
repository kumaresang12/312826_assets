import { useState, useEffect } from 'react';
import { list_components, list_waves, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, WaveResponse, ComponentStatus, Priority } from '../types';
import { COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<ComponentStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  validated: 'pill-cyan',
  deployed: 'pill-green',
  decommissioned: 'pill-dark'
};
const priorityPillClass: Record<Priority, string> = {
  critical: 'pill-red',
  high: 'pill-orange',
  medium: 'pill-yellow',
  low: 'pill-green'
};
export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', wave_id: '', lines_of_code: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const [compData, waveData] = await Promise.all([list_components(params), list_waves({ page_size: 100 })]);
      setComponents(compData.items);
      setWaves(waveData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilters(prev => ({ ...prev, search: value || undefined })), 300);
    setSearchDebounce(t);
  };
  const openCreate = () => {
    setEditingComponent(null);
    setForm({ name: '', wave_id: waves[0]?.id ?? '', lines_of_code: 0 });
    setModalOpen(true);
  };
  const openEdit = (comp: ComponentResponse) => {
    setEditingComponent(comp);
    setForm({
      name: comp.name,
      description: comp.description,
      wave_id: comp.wave_id,
      lines_of_code: comp.lines_of_code,
      priority: comp.priority,
      assigned_team: comp.assigned_team ?? undefined,
      repository_url: comp.repository_url ?? undefined
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingComponent) {
        const updateData: ComponentUpdate = {
          name: form.name,
          description: form.description,
          wave_id: form.wave_id,
          lines_of_code: form.lines_of_code,
          priority: form.priority,
          assigned_team: form.assigned_team,
          repository_url: form.repository_url
        };
        const updated = await update_component(editingComponent.id, updateData);
        setComponents(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Component updated successfully');
      } else {
        const created = await create_component(form);
        setComponents(prev => [...prev, created]);
        setToast('Component created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(prev => prev.filter(c => c.id !== id));
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass[v as Priority]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as ComponentStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'code_coverage', header: 'Coverage', render: (v, row) => v !== null ? <span className={`badge ${row.meets_coverage_target ? 'badge-success' : 'badge-danger'}`}>{Number(v).toFixed(1)}%</span> : '-' },
    { key: 'performance_variance', header: 'Performance', render: (v, row) => v !== null ? <span className={`badge ${row.meets_performance_target ? 'badge-success' : 'badge-danger'}`}>{Number(v) > 0 ? '+' : ''}{Number(v).toFixed(1)}%</span> : '-' },
    { key: 'assigned_team', header: 'Team', render: (v) => v ?? '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search components..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id ?? ''} onChange={e => setFilters(prev => ({ ...prev, wave_id: e.target.value || undefined }))}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status ?? ''} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as ComponentStatus || undefined }))}>
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="select" value={filters.priority ?? ''} onChange={e => setFilters(prev => ({ ...prev, priority: e.target.value as Priority || undefined }))}>
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading components...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : (
          <DataTable data={components} columns={columns} keyExtractor={c => c.id} />
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingComponent ? 'Edit Component' : 'Create Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description ?? ''} onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave_id} onChange={e => setForm(prev => ({ ...prev, wave_id: e.target.value }))}>
                  <option value="">Select a wave</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Lines of Code</label>
                <input type="number" className="form-input" value={form.lines_of_code} onChange={e => setForm(prev => ({ ...prev, lines_of_code: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority ?? 'medium'} onChange={e => setForm(prev => ({ ...prev, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Team</label>
                <input className="form-input" value={form.assigned_team ?? ''} onChange={e => setForm(prev => ({ ...prev, assigned_team: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={form.repository_url ?? ''} onChange={e => setForm(prev => ({ ...prev, repository_url: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.wave_id || form.lines_of_code < 1}>
                {submitting ? 'Saving...' : (editingComponent ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}