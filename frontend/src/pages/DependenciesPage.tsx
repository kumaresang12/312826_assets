import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_dependencies, create_dependency, update_dependency, delete_dependency, get_components } from '../api-client';
import type { DependencyResponse, DependencyCreateRequest, ComponentResponse } from '../types';
import { DEPENDENCY_TYPE_OPTIONS } from '../types';

function DependenciesPage() {
  const [data, setData] = useState<DependencyResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [compFilter, setCompFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [blockingFilter, setBlockingFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DependencyResponse | null>(null);
  const [form, setForm] = useState<DependencyCreateRequest>({ source_component_id: '', dependency_type: 'npm' });
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [depsRes, compsRes] = await Promise.all([
        get_dependencies({ component_id: compFilter || undefined, dependency_type: typeFilter || undefined, is_blocking: blockingFilter === '' ? undefined : blockingFilter === 'true', page }),
        get_components()
      ]);
      setData(depsRes.items);
      setTotalPages(depsRes.total_pages);
      setComponents(compsRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [compFilter, typeFilter, blockingFilter, page]);

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_dependency(editItem.id, { is_blocking: form.is_blocking, react_alternative: form.react_alternative, migration_notes: form.migration_notes });
        setData(data.map(d => d.id === updated.id ? updated : d));
        setToast('Dependency updated');
      } else {
        const created = await create_dependency(form);
        setData([...data, created]);
        setToast('Dependency created');
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({ source_component_id: '', dependency_type: 'npm' });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (item: DependencyResponse) => {
    if (!window.confirm('Delete this dependency?')) return;
    try {
      await delete_dependency(item.id);
      setData(data.filter(d => d.id !== item.id));
      setToast('Dependency deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const toggleBlocking = async (item: DependencyResponse) => {
    try {
      const updated = await update_dependency(item.id, { is_blocking: !item.is_blocking });
      setData(data.map(d => d.id === updated.id ? updated : d));
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: DependencyResponse) => {
    setEditItem(item);
    setForm({ source_component_id: item.source_component_id, dependency_type: item.dependency_type, is_blocking: item.is_blocking, react_alternative: item.react_alternative, migration_notes: item.migration_notes });
    setModalOpen(true);
  };

  const columns: Column<DependencyResponse>[] = [
    { key: 'source_component_name', header: 'Source' },
    { key: 'target_component_name', header: 'Target', render: (v) => v || '-' },
    { key: 'dependency_type', header: 'Type', render: (v) => <span className="badge badge-purple">{String(v).replace('_', ' ')}</span> },
    { key: 'package_name', header: 'Package', render: (v) => v || '-' },
    { key: 'is_blocking', header: 'Blocking', render: (_, row) => (
      <button className={`badge ${row.is_blocking ? 'badge-red' : 'badge-gray'}`} onClick={() => toggleBlocking(row)} style={{ cursor: 'pointer', border: 'none' }}>
        {row.is_blocking ? 'Yes' : 'No'}
      </button>
    )},
    { key: 'react_alternative', header: 'React Alternative', render: (v) => v || '-' },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Dependencies</h1><p className="page-subtitle">Track component dependencies and blockers</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ source_component_id: components[0]?.id || '', dependency_type: 'npm' }); setModalOpen(true); }}>+ Add Dependency</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="input" value={compFilter} onChange={e => setCompFilter(e.target.value)}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="input" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">All</option>
            {DEPENDENCY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Blocking</label>
          <select className="input" value={blockingFilter} onChange={e => setBlockingFilter(e.target.value)}>
            <option value="">All</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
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
              <h3 className="modal-title">{editItem ? 'Edit Dependency' : 'Create Dependency'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Source Component<span className="required">*</span></label>
                      <select className="form-input" value={form.source_component_id} onChange={e => setForm({ ...form, source_component_id: e.target.value })}>
                        <option value="">Select...</option>
                        {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Type<span className="required">*</span></label>
                      <select className="form-input" value={form.dependency_type} onChange={e => setForm({ ...form, dependency_type: e.target.value as typeof form.dependency_type })}>
                        {DEPENDENCY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Package Name</label>
                      <input className="form-input" value={form.package_name || ''} onChange={e => setForm({ ...form, package_name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Version</label>
                      <input className="form-input" value={form.version || ''} onChange={e => setForm({ ...form, version: e.target.value })} />
                    </div>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={form.is_blocking || false} onChange={e => setForm({ ...form, is_blocking: e.target.checked })} />
                  Is Blocking Migration
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">React Alternative</label>
                <input className="form-input" value={form.react_alternative || ''} onChange={e => setForm({ ...form, react_alternative: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Migration Notes</label>
                <textarea className="form-input" value={form.migration_notes || ''} onChange={e => setForm({ ...form, migration_notes: e.target.value })} />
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

export default DependenciesPage;