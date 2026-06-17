import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_environments, create_environment, update_environment, delete_environment } from '../api-client';
import type { EnvironmentResponse, EnvironmentCreate, EnvironmentUpdate, EnvironmentListParams } from '../types';
import { ENVIRONMENT_TYPE_OPTIONS } from '../types';
export default function EnvironmentsPage() {
  const [environments, setEnvironments] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EnvironmentListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<EnvironmentResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<EnvironmentCreate>({ name: '', type: 'development', url: '' });
  const [varsText, setVarsText] = useState('{}');
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_environments({ ...filters, page, page_size: 20 });
      setEnvironments(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (searchTimeout) clearTimeout(searchTimeout);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: val || undefined })); setPage(1); }, 300);
    setSearchTimeout(t);
  };
  const handleCreate = () => {
    setEditItem(null);
    setForm({ name: '', type: 'development', url: '' });
    setVarsText('{}');
    setShowModal(true);
  };
  const handleEdit = (env: EnvironmentResponse) => {
    setEditItem(env);
    setForm({ name: env.name, description: env.description || '', type: env.type, url: env.url });
    setVarsText(env.variables ? JSON.stringify(env.variables, null, 2) : '{}');
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this environment?')) return;
    try {
      await delete_environment(id);
      setEnvironments(envs => envs.filter(e => e.id !== id));
      setToast('Environment deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let variables: Record<string, string> | undefined;
    try {
      const parsed = JSON.parse(varsText);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        variables = parsed;
      }
    } catch { setToast('Invalid JSON for variables'); return; }
    const data = { ...form, variables };
    try {
      if (editItem) {
        const updated = await update_environment(editItem.id, data as EnvironmentUpdate);
        setEnvironments(envs => envs.map(en => en.id === updated.id ? updated : en));
        setToast('Environment updated');
      } else {
        const created = await create_environment(data);
        setEnvironments(envs => [created, ...envs]);
        setToast('Environment created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<EnvironmentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'type', header: 'Type', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'url', header: 'URL', render: v => <a href={String(v)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>{String(v)}</a> },
    { key: 'pipeline_count', header: 'Pipelines', render: v => String(v) },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Environments</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Environment</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.type || ''} onChange={e => { setFilters(f => ({ ...f, type: e.target.value as EnvironmentListParams['type'] || undefined })); setPage(1); }}>
          <option value="">All Types</option>
          {ENVIRONMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={environments}
              columns={columns}
              keyField="id"
              actions={(row) => (
                <>
                  <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {environments.length > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {environments.length} of {total}</div>
                <div className="pagination-controls">
                  <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                  <span style={{ padding: '0 0.5rem', lineHeight: '32px' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Environment' : 'New Environment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" required value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as EnvironmentCreate['type'] }))}>
                    {ENVIRONMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">URL <span className="required">*</span></label>
                  <input className="form-input" required value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="https://example.com" />
                </div>
                <div className="form-group">
                  <label className="form-label">Variables (JSON)</label>
                  <textarea className="form-textarea" style={{ fontFamily: 'monospace' }} value={varsText} onChange={e => setVarsText(e.target.value)} placeholder='{"KEY": "value"}' />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}