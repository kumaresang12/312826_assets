import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, execute_pipeline } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { SOURCE_TYPE_OPTIONS, PIPELINE_STATUS_OPTIONS, COLLECTION_OPTIONS, SYNC_MODE_OPTIONS } from '../types';
import type { Pipeline, PipelineCreate, PipelineUpdate, PipelineListParams, SourceType, PipelineStatus, Collection, SyncMode } from '../types';
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PipelineListParams>({
    status: (searchParams.get('status') as PipelineStatus) || undefined,
    source_type: undefined,
    collection: undefined,
    search: '',
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<Pipeline | null>(null);
  const [createForm, setCreateForm] = useState<PipelineCreate>({
    name: '', description: '', source_type: 'sql_server', source_connection_string: '',
    target_collection: 'customers', sync_mode: 'full', schedule_cron: null,
  });
  const [editForm, setEditForm] = useState<PipelineUpdate>({});
  const [executing, setExecuting] = useState<string | null>(null);
  const loadData = async (params: PipelineListParams) => {
    setLoading(true);
    try {
      const res = await list_pipelines({ ...params, page, page_size: 20 });
      setPipelines(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value })), 300);
    setDebounce(t);
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    try {
      await create_pipeline(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', source_type: 'sql_server', source_connection_string: '', target_collection: 'customers', sync_mode: 'full', schedule_cron: null });
      loadData(filters);
      showToast('Pipeline created successfully');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    try {
      await update_pipeline(editItem.id, editForm);
      setShowEditModal(false);
      setEditItem(null);
      loadData(filters);
      showToast('Pipeline updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pipeline?')) return;
    try {
      await delete_pipeline(id);
      loadData(filters);
      showToast('Pipeline deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleExecute = async (id: string) => {
    setExecuting(id);
    try {
      const ex = await execute_pipeline(id);
      showToast('Execution started');
      navigate(`/executions/${ex.id}`);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setExecuting(null);
    }
  };
  const openEdit = (p: Pipeline) => {
    setEditItem(p);
    setEditForm({ name: p.name, description: p.description, source_connection_string: p.source_connection_string, status: p.status === 'active' || p.status === 'paused' ? p.status : 'paused', sync_mode: p.sync_mode, schedule_cron: p.schedule_cron });
    setShowEditModal(true);
  };
  const formatSourceType = (t: string) => t === 'sql_server' ? 'SQL Server' : 'Oracle';
  const formatSyncMode = (m: string) => m === 'full' ? 'Full Sync' : m === 'incremental' ? 'Incremental' : 'Dual Write';
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { active: 'pill-green', paused: 'pill-yellow', error: 'pill-red', completed: 'pill-blue' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
  };
  const columns: Column<Pipeline>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_type', header: 'Source', render: v => formatSourceType(String(v)) },
    { key: 'target_collection', header: 'Collection' },
    { key: 'sync_mode', header: 'Sync Mode', render: v => formatSyncMode(String(v)) },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'records_synced', header: 'Records', render: v => Number(v).toLocaleString() },
    { key: 'last_run_at', header: 'Last Run', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Create Pipeline</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search pipelines..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.source_type || ''} onChange={e => setFilters(f => ({ ...f, source_type: (e.target.value as SourceType) || undefined }))}>
          <option value="">All Sources</option>
          {SOURCE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{formatSourceType(s)}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as PipelineStatus) || undefined }))}>
          <option value="">All Statuses</option>
          {PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.collection || ''} onChange={e => setFilters(f => ({ ...f, collection: (e.target.value as Collection) || undefined }))}>
          <option value="">All Collections</option>
          {COLLECTION_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <>
            <DataTable data={pipelines} columns={columns} actions={row => (
              <div className="actions">
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/pipelines/${row.id}`)}>View</button>
                <button className="btn btn-sm btn-primary" onClick={() => handleExecute(row.id)} disabled={executing === row.id}>{executing === row.id ? 'Running...' : 'Run'}</button>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </div>
            )} />
            {total > 20 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {page} of {Math.ceil(total / 20)}</span>
                <button className="btn btn-sm btn-secondary" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Pipeline</h2><button className="icon-btn" onClick={() => setShowCreateModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Source Type *</label><select className="form-select" value={createForm.source_type} onChange={e => setCreateForm(f => ({ ...f, source_type: e.target.value as SourceType }))}>{SOURCE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{formatSourceType(s)}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Connection String *</label><input className="form-input" value={createForm.source_connection_string} onChange={e => setCreateForm(f => ({ ...f, source_connection_string: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Target Collection *</label><select className="form-select" value={createForm.target_collection} onChange={e => setCreateForm(f => ({ ...f, target_collection: e.target.value as Collection }))}>{COLLECTION_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Sync Mode *</label><select className="form-select" value={createForm.sync_mode} onChange={e => setCreateForm(f => ({ ...f, sync_mode: e.target.value as SyncMode }))}>{SYNC_MODE_OPTIONS.map(m => <option key={m} value={m}>{formatSyncMode(m)}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Schedule (Cron)</label><input className="form-input" placeholder="e.g. 0 */6 * * *" value={createForm.schedule_cron || ''} onChange={e => setCreateForm(f => ({ ...f, schedule_cron: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || !createForm.source_connection_string}>Create</button></div>
          </div>
        </div>
      )}
      {showEditModal && editItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Pipeline</h2><button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Connection String *</label><input className="form-input" value={editForm.source_connection_string || ''} onChange={e => setEditForm(f => ({ ...f, source_connection_string: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || 'paused'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as 'active' | 'paused' }))}><option value="active">active</option><option value="paused">paused</option></select></div>
              <div className="form-group"><label className="form-label">Sync Mode</label><select className="form-select" value={editForm.sync_mode || 'full'} onChange={e => setEditForm(f => ({ ...f, sync_mode: e.target.value as SyncMode }))}>{SYNC_MODE_OPTIONS.map(m => <option key={m} value={m}>{formatSyncMode(m)}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Schedule (Cron)</label><input className="form-input" value={editForm.schedule_cron || ''} onChange={e => setEditForm(f => ({ ...f, schedule_cron: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}