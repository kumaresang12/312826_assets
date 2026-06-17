import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, list_environments } from '../api-client';
import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, EnvironmentResponse } from '../types';
import { PIPELINE_STATUS_OPTIONS } from '../types';
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PipelineListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PipelineResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<PipelineCreate>({ name: '', repository_url: '', branch: 'main', auto_deploy: false });
  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, eRes] = await Promise.all([
        list_pipelines({ ...filters, page, page_size: 20 }),
        list_environments({ page_size: 100 })
      ]);
      setPipelines(pRes.items);
      setTotalPages(pRes.total_pages);
      setTotal(pRes.total);
      setEnvironments(eRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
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
    setForm({ name: '', repository_url: '', branch: 'main', auto_deploy: false });
    setShowModal(true);
  };
  const handleEdit = (p: PipelineResponse) => {
    setEditItem(p);
    setForm({
      name: p.name,
      description: p.description || '',
      repository_url: p.repository_url,
      branch: p.branch,
      build_command: p.build_command,
      test_command: p.test_command,
      environment_id: p.environment_id || undefined,
      auto_deploy: p.auto_deploy
    });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this pipeline and all its builds?')) return;
    try {
      await delete_pipeline(id);
      setPipelines(ps => ps.filter(p => p.id !== id));
      setToast('Pipeline deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updated = await update_pipeline(editItem.id, form as PipelineUpdate);
        setPipelines(ps => ps.map(p => p.id === updated.id ? updated : p));
        setToast('Pipeline updated');
      } else {
        const created = await create_pipeline(form);
        setPipelines(ps => [created, ...ps]);
        setToast('Pipeline created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'repository_url', header: 'Repository', render: v => <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'branch', header: 'Branch' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'environment_name', header: 'Environment', render: v => v ? String(v) : '-' },
    { key: 'last_run_at', header: 'Last Run', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'last_build_status', header: 'Build Status', render: v => v ? <span className={`pill pill-${v}`}>{String(v)}</span> : '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Pipeline</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as PipelineListParams['status'] || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.environment_id || ''} onChange={e => { setFilters(f => ({ ...f, environment_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Environments</option>
          {environments.map(env => <option key={env.id} value={env.id}>{env.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={pipelines}
              columns={columns}
              keyField="id"
              actions={(row) => (
                <>
                  <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/pipelines/${row.id}`)}>View</button>
                  <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {pipelines.length > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {pipelines.length} of {total}</div>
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
              <h2 className="modal-title">{editItem ? 'Edit Pipeline' : 'New Pipeline'}</h2>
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
                  <label className="form-label">Repository URL <span className="required">*</span></label>
                  <input className="form-input" required value={form.repository_url} onChange={e => setForm(f => ({ ...f, repository_url: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Branch <span className="required">*</span></label>
                  <input className="form-input" required value={form.branch} onChange={e => setForm(f => ({ ...f, branch: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Build Command</label>
                  <input className="form-input" value={form.build_command || ''} onChange={e => setForm(f => ({ ...f, build_command: e.target.value }))} placeholder="npm run build" />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Command</label>
                  <input className="form-input" value={form.test_command || ''} onChange={e => setForm(f => ({ ...f, test_command: e.target.value }))} placeholder="npm test" />
                </div>
                <div className="form-group">
                  <label className="form-label">Environment</label>
                  <select className="form-select" value={form.environment_id || ''} onChange={e => setForm(f => ({ ...f, environment_id: e.target.value || undefined }))}>
                    <option value="">None</option>
                    {environments.map(env => <option key={env.id} value={env.id}>{env.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.auto_deploy || false} onChange={e => setForm(f => ({ ...f, auto_deploy: e.target.checked }))} />
                    Auto Deploy
                  </label>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={(form as PipelineUpdate).status || editItem.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as 'active' | 'inactive' }))}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                )}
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