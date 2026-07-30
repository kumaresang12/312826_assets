import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_environments, create_environment, update_environment, delete_environment } from '../api-client';
import { EnvironmentResponse, EnvironmentCreate, EnvironmentUpdate, EnvironmentListParams, ENVIRONMENT_TYPE_OPTIONS, AUTH_TYPE_OPTIONS, EnvironmentType, AuthType } from '../types';
export default function EnvironmentsPage() {
  const [data, setData] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EnvironmentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<EnvironmentResponse | null>(null);
  const [form, setForm] = useState<EnvironmentCreate>({ name: '', environment_type: 'dev', base_url: '', auth_type: 'none', is_active: true });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: EnvironmentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_environments(params);
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', environment_type: 'dev', base_url: '', auth_type: 'none', is_active: true });
    setModalOpen(true);
  };
  const openEditModal = (item: EnvironmentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name, environment_type: item.environment_type, base_url: item.base_url, auth_type: item.auth_type,
      auth_config: item.auth_config || undefined, default_headers: item.default_headers || undefined, is_active: item.is_active
    });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditItem(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: EnvironmentUpdate = { ...form };
        const updated = await update_environment(editItem.id, updateData);
        setData((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setToast('Environment updated');
      } else {
        const created = await create_environment(form);
        setData((prev) => [created, ...prev]);
        setToast('Environment created');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: EnvironmentResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_environment(item.id);
      setData((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Environment deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<EnvironmentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'environment_type', header: 'Type', render: (v) => <span className={`pill pill-${String(v)}`}>{String(v)}</span> },
    { key: 'base_url', header: 'Base URL', render: (v) => String(v).substring(0, 40) + (String(v).length > 40 ? '...' : '') },
    { key: 'auth_type', header: 'Auth', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-active' : 'pill-inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Environments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Environment</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => setFilters((prev) => ({ ...prev, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        <DataTable data={data} columns={columns} loading={loading} onEdit={openEditModal} onDelete={handleDelete} emptyMessage="No environments found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {data.length} of {total} items</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Environment' : 'Create Environment'}</h2><button className="modal-close" onClick={closeModal}>&times;</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} /></div>
                <div className="form-group"><label className="form-label required">Environment Type</label><select className="form-select" value={form.environment_type} onChange={(e) => setForm({ ...form, environment_type: e.target.value as EnvironmentType })} required>{ENVIRONMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Base URL</label><input type="url" className="form-input" value={form.base_url} onChange={(e) => setForm({ ...form, base_url: e.target.value })} required maxLength={500} placeholder="https://api.example.com" /></div>
                <div className="form-group"><label className="form-label">Auth Type</label><select className="form-select" value={form.auth_type || 'none'} onChange={(e) => setForm({ ...form, auth_type: e.target.value as AuthType })}>{AUTH_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Auth Config (JSON)</label><textarea className="form-textarea mono" value={form.auth_config ? JSON.stringify(form.auth_config, null, 2) : '{}'} onChange={(e) => { try { setForm({ ...form, auth_config: JSON.parse(e.target.value) }); } catch { /* ignore */ } }} /></div>
                <div className="form-group"><label className="form-label">Default Headers (JSON)</label><textarea className="form-textarea mono" value={form.default_headers ? JSON.stringify(form.default_headers, null, 2) : '{}'} onChange={(e) => { try { setForm({ ...form, default_headers: JSON.parse(e.target.value) }); } catch { /* ignore */ } }} /></div>
                <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_active !== false} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /><span>Active</span></label></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}