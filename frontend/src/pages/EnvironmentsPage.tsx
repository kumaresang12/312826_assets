import { useState, useEffect } from 'react';
import { list_environments, create_environment, update_environment, delete_environment } from '../api-client';
import type { EnvironmentResponse, EnvironmentListParams, EnvironmentCreate, EnvironmentUpdate } from '../types';
import { ENVIRONMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(date: string): string {
  return new Date(date).toLocaleString();
}
function getTypeClass(type: string): string {
  const map: Record<string, string> = { development: 'pill-development', staging: 'pill-staging', production: 'pill-production' };
  return map[type] || 'pill-gray';
}
export default function EnvironmentsPage() {
  const [environments, setEnvironments] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<EnvironmentListParams>({ search: '', type: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingEnv, setEditingEnv] = useState<EnvironmentResponse | null>(null);
  const [form, setForm] = useState<EnvironmentCreate>({ name: '', description: '', type: 'development', url: '', variables: {} });
  const [variablesText, setVariablesText] = useState('{}');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { loadEnvironments(); }, [filters]);
  const loadEnvironments = async () => {
    setLoading(true);
    try {
      const res = await list_environments(filters);
      setEnvironments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300);
    setDebounce(t);
  };
  const openCreateModal = () => {
    setEditingEnv(null);
    setForm({ name: '', description: '', type: 'development', url: '', variables: {} });
    setVariablesText('{}');
    setShowModal(true);
  };
  const openEditModal = (env: EnvironmentResponse) => {
    setEditingEnv(env);
    setForm({ name: env.name, description: env.description || '', type: env.type, url: env.url, variables: env.variables || {} });
    setVariablesText(JSON.stringify(env.variables || {}, null, 2));
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      let vars: Record<string, string> = {};
      try { vars = JSON.parse(variablesText); } catch { vars = {}; }
      const data = { ...form, variables: vars };
      if (editingEnv) {
        const updated = await update_environment(editingEnv.id, data as EnvironmentUpdate);
        setEnvironments(environments.map(e => e.id === updated.id ? updated : e));
        showToast('Environment updated', 'success');
      } else {
        const created = await create_environment(data);
        setEnvironments([created, ...environments]);
        showToast('Environment created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (env: EnvironmentResponse) => {
    if (!window.confirm(`Delete environment "${env.name}"?`)) return;
    try {
      await delete_environment(env.id);
      setEnvironments(environments.filter(e => e.id !== env.id));
      showToast('Environment deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<EnvironmentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'type', header: 'Type', render: (v) => <span className={`pill ${getTypeClass(String(v))}`}>{String(v)}</span> },
    { key: 'url', header: 'URL', render: (v) => <a href={String(v)} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>{String(v)}</a> },
    { key: 'pipeline_count', header: 'Pipelines', render: (v) => String(v) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn-icon" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Environments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Environment</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search environments..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.type || ''} onChange={e => setFilters({ ...filters, type: e.target.value as EnvironmentListParams['type'] || undefined, page: 1 })}>
          <option value="">All Types</option>
          {ENVIRONMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={environments} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">Showing {environments.length} of {total}</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingEnv ? 'Edit Environment' : 'Create Environment'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Type <span className="required">*</span></label>
                <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as EnvironmentCreate['type'] })}>
                  {ENVIRONMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">URL <span className="required">*</span></label>
                <input className="form-input" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Variables (JSON)</label>
                <textarea className="form-textarea" value={variablesText} onChange={e => setVariablesText(e.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}