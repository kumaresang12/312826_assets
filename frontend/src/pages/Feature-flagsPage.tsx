import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_feature_flags, create_feature_flag, update_feature_flag, delete_feature_flag, toggle_feature_flag } from '../api-client';
import type { FeatureFlag, FeatureFlagCreate, FeatureFlagUpdate, FeatureFlagListParams } from '../types';
import { FLAG_STATUS_OPTIONS, TARGET_FRAMEWORK_OPTIONS } from '../types';

export default function FeatureFlagsPage() {
  const [items, setItems] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<FeatureFlagListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<FeatureFlag | null>(null);
  const [form, setForm] = useState<FeatureFlagCreate>({ name: '', key: '', target_framework: 'react', status: 'disabled', rollout_percentage: 0 });
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: FeatureFlagListParams) => {
    setLoading(true);
    try {
      const res = await list_feature_flags(params);
      setItems(res.items);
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
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', key: '', target_framework: 'react', status: 'disabled', rollout_percentage: 0 });
    setModalOpen(true);
  };

  const openEdit = (item: FeatureFlag) => {
    setEditItem(item);
    setForm({ name: item.name, key: item.key, description: item.description, target_framework: item.target_framework, status: item.status, rollout_percentage: item.rollout_percentage });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: FeatureFlagUpdate = { name: form.name, description: form.description, target_framework: form.target_framework, status: form.status, rollout_percentage: form.rollout_percentage };
        const updated = await update_feature_flag(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Flag updated');
      } else {
        const created = await create_feature_flag(form);
        setItems([created, ...items]);
        setToast('Flag created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this flag?')) return;
    try {
      await delete_feature_flag(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Flag deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleToggle = async (id: string) => {
    setToggling(id);
    try {
      const updated = await toggle_feature_flag(id);
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setToggling(null);
    }
  };

  const columns: Column<FeatureFlag>[] = [
    { key: 'name', header: 'Name' },
    { key: 'key', header: 'Key', render: v => <code style={{ background: 'var(--color-bg)', padding: '2px 6px', borderRadius: '4px' }}>{String(v)}</code> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <label className="toggle">
        <input type="checkbox" checked={v === 'enabled'} onChange={() => handleToggle(row.id)} disabled={toggling === row.id} />
        <span className="toggle-slider"></span>
      </label>
    )},
    { key: 'target_framework', header: 'Framework', render: v => <span className="pill pill-info">{String(v)}</span> },
    { key: 'rollout_percentage', header: 'Rollout', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${Number(v)}%` }}></div></div>
        <span style={{ fontSize: '12px' }}>{String(v)}%</span>
      </div>
    )},
    { key: 'updated_at', header: 'Updated', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Feature Flags</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Flag</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search flags..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as FeatureFlagListParams['status'] || undefined }))}>
          <option value="">All Status</option>
          {FLAG_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.framework || ''} onChange={e => setFilters(f => ({ ...f, framework: e.target.value as FeatureFlagListParams['framework'] || undefined }))}>
          <option value="">All Frameworks</option>
          {TARGET_FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} emptyMessage="No feature flags found. Create your first flag!" />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Flag' : 'Create Flag'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Key</label>
                <input className="form-input" value={form.key} onChange={e => setForm({ ...form, key: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Framework</label>
                <select className="form-select" value={form.target_framework} onChange={e => setForm({ ...form, target_framework: e.target.value as FeatureFlagCreate['target_framework'] })}>
                  {TARGET_FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as FeatureFlagCreate['status'] })}>
                  {FLAG_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input type="number" className="form-input" min="0" max="100" value={form.rollout_percentage || 0} onChange={e => setForm({ ...form, rollout_percentage: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.key}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}