import { useState, useEffect } from 'react';
import { list_feature_flags, create_feature_flag, update_feature_flag, delete_feature_flag, list_components } from '../api-client';
import type { FeatureFlagResponse, FeatureFlagListParams, FeatureFlagCreate, FeatureFlagUpdate, ComponentResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function FeatureFlagsPage() {
  const [items, setItems] = useState<FeatureFlagResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<FeatureFlagResponse | null>(null);
  const [filters, setFilters] = useState<FeatureFlagListParams>({
    search: '',
    is_enabled: undefined,
    component_id: undefined,
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20
  });
  const [createForm, setCreateForm] = useState<FeatureFlagCreate>({
    name: '',
    description: '',
    component_id: '',
    is_enabled: false,
    rollout_percentage: 0,
    targeting_rules: ''
  });
  const [editForm, setEditForm] = useState<FeatureFlagUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: FeatureFlagListParams) => {
    setLoading(true);
    try {
      const data = await list_feature_flags(params);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadComponents = async () => {
    try {
      const data = await list_components({ page_size: 100 });
      setComponents(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    try {
      await create_feature_flag(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', description: '', component_id: '', is_enabled: false, rollout_percentage: 0, targeting_rules: '' });
      loadData(filters);
      setToast('Feature flag created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_feature_flag(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Feature flag updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this feature flag?')) return;
    try {
      await delete_feature_flag(id);
      loadData(filters);
      setToast('Feature flag deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggle = async (item: FeatureFlagResponse) => {
    try {
      await update_feature_flag(item.id, { is_enabled: !item.is_enabled });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRolloutChange = async (item: FeatureFlagResponse, value: number) => {
    try {
      await update_feature_flag(item.id, { rollout_percentage: value });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<FeatureFlagResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_name', header: 'Component' },
    { key: 'is_enabled', header: 'Enabled', render: (v, row) => (
      <div className={`toggle ${v ? 'enabled' : ''}`} onClick={() => handleToggle(row)}>
        <div className="toggle-knob" />
      </div>
    )},
    { key: 'rollout_percentage', header: 'Rollout', render: (v, row) => (
      <div className="slider-container">
        <input
          type="range"
          className="slider"
          min="0"
          max="100"
          value={Number(v)}
          onChange={(e) => handleRolloutChange(row, Number(e.target.value))}
        />
        <span style={{ minWidth: '40px' }}>{v}%</span>
      </div>
    )},
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Feature Flags</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Flag</button>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              placeholder="Search flags..."
              defaultValue={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select value={filters.is_enabled === undefined ? '' : String(filters.is_enabled)} onChange={(e) => setFilters(f => ({ ...f, is_enabled: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
              <option value="">All Status</option>
              <option value="true">Enabled</option>
              <option value="false">Disabled</option>
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Component</label>
            <select value={filters.component_id || ''} onChange={(e) => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
              <option value="">All Components</option>
              {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>{error}</p>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No feature flags found</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreate(true)}>Create your first flag</button>
          </div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="btn btn-icon" onClick={() => { setEditItem(row); setEditForm({ name: row.name, description: row.description, is_enabled: row.is_enabled, rollout_percentage: row.rollout_percentage, targeting_rules: row.targeting_rules }); }} title="Edit">✏️</button>
                  <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const page = i + 1;
                  return <button key={page} className={`page-btn ${filters.page === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page }))}>{page}</button>;
                })}
                <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
        <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>Total: {total} flags</div>
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Feature Flag</h2>
              <button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Component *</label>
              <select className="form-input" value={createForm.component_id} onChange={e => setCreateForm(f => ({ ...f, component_id: e.target.value }))}>
                <option value="">Select component...</option>
                {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Enabled</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input type="checkbox" checked={createForm.is_enabled} onChange={e => setCreateForm(f => ({ ...f, is_enabled: e.target.checked }))} />
                  <span>{createForm.is_enabled ? 'Yes' : 'No'}</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Rollout %</label>
                <input type="number" min="0" max="100" className="form-input" value={createForm.rollout_percentage} onChange={e => setCreateForm(f => ({ ...f, rollout_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Targeting Rules</label>
              <textarea className="form-input" placeholder="JSON or text rules..." value={createForm.targeting_rules} onChange={e => setCreateForm(f => ({ ...f, targeting_rules: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || !createForm.component_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Feature Flag</h2>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Enabled</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input type="checkbox" checked={editForm.is_enabled || false} onChange={e => setEditForm(f => ({ ...f, is_enabled: e.target.checked }))} />
                  <span>{editForm.is_enabled ? 'Yes' : 'No'}</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Rollout %</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.rollout_percentage || 0} onChange={e => setEditForm(f => ({ ...f, rollout_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Targeting Rules</label>
              <textarea className="form-input" value={editForm.targeting_rules || ''} onChange={e => setEditForm(f => ({ ...f, targeting_rules: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}