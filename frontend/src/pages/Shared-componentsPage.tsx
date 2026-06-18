import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_shared_components, create_shared_component, update_shared_component, delete_shared_component } from '../api-client';
import type { SharedComponent, SharedComponentCreate, SharedComponentUpdate, SharedComponentListParams } from '../types';
import { SHARED_CATEGORY_OPTIONS } from '../types';

export default function SharedComponentsPage() {
  const [items, setItems] = useState<SharedComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SharedComponentListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<SharedComponent | null>(null);
  const [form, setForm] = useState<SharedComponentCreate>({ name: '', category: 'utility', version: '1.0.0' });
  const [saving, setSaving] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: SharedComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_shared_components(params);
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
    setForm({ name: '', category: 'utility', version: '1.0.0' });
    setModalOpen(true);
  };

  const openEdit = (item: SharedComponent) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, category: item.category, package_path: item.package_path, version: item.version, dependencies: item.dependencies, usage_example: item.usage_example });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: SharedComponentUpdate = { name: form.name, description: form.description, category: form.category, package_path: form.package_path, version: form.version, dependencies: form.dependencies, usage_example: form.usage_example };
        const updated = await update_shared_component(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Component updated');
      } else {
        const created = await create_shared_component(form);
        setItems([created, ...items]);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_shared_component(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const categoryPill = (c: string) => {
    const map: Record<string, string> = { api_client: 'pill-purple', utility: 'pill-teal', type_definition: 'pill-indigo', business_logic: 'pill-amber' };
    return <span className={`pill ${map[c] || 'pill-gray'}`}>{c.replace('_', ' ')}</span>;
  };

  const columns: Column<SharedComponent>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: v => categoryPill(String(v)) },
    { key: 'version', header: 'Version', render: v => <code>{String(v)}</code> },
    { key: 'package_path', header: 'Path', render: v => v ? <code style={{ fontSize: '12px' }}>{String(v)}</code> : '-' },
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
        <h1 className="page-title">Shared Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search components..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.category || ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value as SharedComponentListParams['category'] || undefined }))}>
          <option value="">All Categories</option>
          {SHARED_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} emptyMessage="No shared components found. Register your first component!" />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as SharedComponentCreate['category'] })}>
                  {SHARED_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Package Path</label>
                <input className="form-input" value={form.package_path || ''} onChange={e => setForm({ ...form, package_path: e.target.value })} placeholder="@shared/utils" />
              </div>
              <div className="form-group">
                <label className="form-label required">Version</label>
                <input className="form-input" value={form.version} onChange={e => setForm({ ...form, version: e.target.value })} placeholder="1.0.0" />
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <textarea className="form-textarea" value={form.dependencies || ''} onChange={e => setForm({ ...form, dependencies: e.target.value })} placeholder="lodash, axios" />
              </div>
              <div className="form-group">
                <label className="form-label">Usage Example</label>
                <textarea className="form-textarea" value={form.usage_example || ''} onChange={e => setForm({ ...form, usage_example: e.target.value })} placeholder="import { util } from '@shared/utils';" style={{ fontFamily: 'monospace' }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.version}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}