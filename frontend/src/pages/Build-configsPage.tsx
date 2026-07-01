import { useState, useEffect } from 'react';
import { list_build_configs, create_build_config, update_build_config, delete_build_config } from '../api-client';
import { COMPILER_OPTIONS, CPP_STANDARD_OPTIONS } from '../types';
import type { BuildConfigResponse, BuildConfigCreate, BuildConfigUpdate, BuildConfigListParams, Compiler, CppStandard } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function BuildConfigsPage() {
  const [items, setItems] = useState<BuildConfigResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BuildConfigListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<BuildConfigResponse | null>(null);
  const [form, setForm] = useState<BuildConfigCreate>({ name: '', compiler: 'clang', cpp_standard: 'cpp23' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: BuildConfigListParams) => {
    setLoading(true);
    try {
      const res = await list_build_configs(params);
      setItems(res.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', compiler: 'clang', cpp_standard: 'cpp23' });
    setShowModal(true);
  };
  const openEdit = (item: BuildConfigResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, compiler: item.compiler, compiler_version: item.compiler_version, cpp_standard: item.cpp_standard, cmake_flags: item.cmake_flags, sanitizers_enabled: item.sanitizers_enabled, is_active: item.is_active });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_build_config(editItem.id, form as BuildConfigUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Build config updated');
      } else {
        const created = await create_build_config(form);
        setItems([...items, created]);
        setToast('Build config created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this build config?')) return;
    try {
      await delete_build_config(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Build config deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const toggleActive = async (item: BuildConfigResponse) => {
    try {
      const updated = await update_build_config(item.id, { is_active: !item.is_active });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<BuildConfigResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'compiler', header: 'Compiler', render: v => <span className={`badge badge-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'compiler_version', header: 'Version', render: v => v || '-' },
    { key: 'cpp_standard', header: 'Standard', render: v => <span className={`badge badge-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'sanitizers_enabled', header: 'Sanitizers', render: v => v ? '✓' : '-' },
    { key: 'is_active', header: 'Active', render: (_, row) => (
      <div className={`toggle ${row.is_active ? 'active' : ''}`} onClick={() => toggleActive(row)} />
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Build Configurations</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Config</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <select className="filter-select" value={filters.compiler || ''} onChange={e => setFilters(f => ({ ...f, compiler: e.target.value as Compiler || undefined }))}>
          <option value="">All Compilers</option>
          {COMPILER_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.cpp_standard || ''} onChange={e => setFilters(f => ({ ...f, cpp_standard: e.target.value as CppStandard || undefined }))}>
          <option value="">All Standards</option>
          {CPP_STANDARD_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<BuildConfigResponse> data={items} columns={columns} loading={loading} emptyMessage="No build configs found." />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Build Config' : 'New Build Config'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Compiler <span className="required">*</span></label>
                <select className="form-select" value={form.compiler} onChange={e => setForm(f => ({ ...f, compiler: e.target.value as Compiler }))}>
                  {COMPILER_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Compiler Version</label>
                <input className="form-input" value={form.compiler_version || ''} onChange={e => setForm(f => ({ ...f, compiler_version: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">C++ Standard <span className="required">*</span></label>
                <select className="form-select" value={form.cpp_standard} onChange={e => setForm(f => ({ ...f, cpp_standard: e.target.value as CppStandard }))}>
                  {CPP_STANDARD_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">CMake Flags</label>
                <textarea className="form-textarea" value={form.cmake_flags || ''} onChange={e => setForm(f => ({ ...f, cmake_flags: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={form.sanitizers_enabled || false} onChange={e => setForm(f => ({ ...f, sanitizers_enabled: e.target.checked }))} /> Enable Sanitizers</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}