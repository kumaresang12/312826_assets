import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_feature_flags, create_feature_flag, update_feature_flag, delete_feature_flag, update_flag_rollout, get_components } from '../api-client';
import type { FeatureFlagResponse, FeatureFlagCreateRequest, ComponentResponse } from '../types';
import { FEATURE_FLAG_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';

const statusColors: Record<string, string> = { enabled: 'badge-green', disabled: 'badge-gray', rollout: 'badge-yellow' };

function FeatureFlagsPage() {
  const [data, setData] = useState<FeatureFlagResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<FeatureFlagResponse | null>(null);
  const [form, setForm] = useState<FeatureFlagCreateRequest>({ name: '', key: '', status: 'disabled', rollout_percentage: 0, target_environments: [] });
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [flagsRes, compsRes] = await Promise.all([
        get_feature_flags({ search: search || undefined, status: statusFilter || undefined, page }),
        get_components()
      ]);
      setData(flagsRes.items);
      setTotalPages(flagsRes.total_pages);
      setComponents(compsRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, statusFilter, page]);

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_feature_flag(editItem.id, form);
        setData(data.map(d => d.id === updated.id ? updated : d));
        setToast('Feature flag updated');
      } else {
        const created = await create_feature_flag(form);
        setData([...data, created]);
        setToast('Feature flag created');
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({ name: '', key: '', status: 'disabled', rollout_percentage: 0, target_environments: [] });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (item: FeatureFlagResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_feature_flag(item.id);
      setData(data.filter(d => d.id !== item.id));
      setToast('Feature flag deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleRollout = async (item: FeatureFlagResponse, value: number) => {
    try {
      const updated = await update_flag_rollout(item.id, { rollout_percentage: value });
      setData(data.map(d => d.id === updated.id ? updated : d));
    } catch (e) { setToast((e as Error).message); }
  };

  const handleToggle = async (item: FeatureFlagResponse) => {
    const newStatus = item.status === 'enabled' ? 'disabled' : 'enabled';
    try {
      const updated = await update_feature_flag(item.id, { status: newStatus });
      setData(data.map(d => d.id === updated.id ? updated : d));
      setToast(`Flag ${newStatus}`);
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: FeatureFlagResponse) => {
    setEditItem(item);
    setForm({ name: item.name, key: item.key, description: item.description, component_id: item.component_id, status: item.status, rollout_percentage: item.rollout_percentage, target_environments: item.target_environments });
    setModalOpen(true);
  };

  const columns: Column<FeatureFlagResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'key', header: 'Key', render: (v) => <code style={{ background: 'var(--color-bg-tertiary)', padding: '2px 6px', borderRadius: 4 }}>{v as string}</code> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <button className={`badge ${statusColors[row.status]}`} onClick={() => handleToggle(row)} style={{ cursor: 'pointer', border: 'none' }}>
        {row.status}
      </button>
    )},
    { key: 'rollout_percentage', header: 'Rollout', render: (_, row) => (
      <div className="slider-container">
        <input type="range" className="slider" min={0} max={100} value={row.rollout_percentage} onChange={(e) => handleRollout(row, Number(e.target.value))} />
        <span className="slider-value">{row.rollout_percentage}%</span>
      </div>
    )},
    { key: 'target_environments', header: 'Environments', render: (v) => (v as string[]).map(e => <span key={e} className="badge badge-gray" style={{ marginRight: 4 }}>{e}</span>) },
    { key: 'component_name', header: 'Component', render: (v) => v || '-' },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Feature Flags</h1><p className="page-subtitle">Strangler fig pattern flags for gradual migration</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', key: '', status: 'disabled', rollout_percentage: 0, target_environments: [] }); setModalOpen(true); }}>+ Add Flag</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group input-search">
          <span className="input-search-icon">🔍</span>
          <input className="input" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {FEATURE_FLAG_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={data} columns={columns} actions={(row) => (
        <>
          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
        </>
      )} />
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Feature Flag' : 'Create Feature Flag'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Name<span className="required">*</span></label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Key<span className="required">*</span></label>
                  <input className="form-input" value={form.key} onChange={e => setForm({ ...form, key: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-input" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || null })}>
                    <option value="">None</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Rollout %</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.rollout_percentage} onChange={e => setForm({ ...form, rollout_percentage: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Target Environments</label>
                <div className="checkbox-group">
                  {ENVIRONMENT_OPTIONS.map(env => (
                    <label key={env} className="checkbox-label">
                      <input type="checkbox" checked={form.target_environments?.includes(env) || false} onChange={e => {
                        const envs = form.target_environments || [];
                        setForm({ ...form, target_environments: e.target.checked ? [...envs, env] : envs.filter(x => x !== env) });
                      }} />
                      {env}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default FeatureFlagsPage;