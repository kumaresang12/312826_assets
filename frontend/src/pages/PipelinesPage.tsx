import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, run_pipeline } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Pipeline, PipelineCreate, PipelineUpdate, PipelineListParams } from '../types';
import { SOURCE_TYPE_OPTIONS, PIPELINE_STATUS_OPTIONS, COLLECTION_OPTIONS, SYNC_MODE_OPTIONS } from '../types';
const sourceTypeLabels: Record<string, string> = { sql_server: 'SQL Server', oracle: 'Oracle' };
const syncModeLabels: Record<string, string> = { full: 'Full Sync', incremental: 'Incremental', dual_write: 'Dual Write' };
function getStatusClass(status: string): string {
  const map: Record<string, string> = { active: 'pill-active', paused: 'pill-paused', error: 'pill-error', completed: 'pill-completed' };
  return map[status] || 'pill-info';
}
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Pipeline[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PipelineListParams>({ status: searchParams.get('status') || '', source_type: '', collection: '', search: '', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Pipeline | null>(null);
  const [form, setForm] = useState<PipelineCreate>({ name: '', description: '', source_type: 'sql_server', source_connection_string: '', target_collection: 'customers', sync_mode: 'full', schedule_cron: '' });
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: PipelineListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_pipelines(p);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', source_type: 'sql_server', source_connection_string: '', target_collection: 'customers', sync_mode: 'full', schedule_cron: '' });
    setModalOpen(true);
  };
  const openEdit = (item: Pipeline) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', source_type: item.source_type, source_connection_string: item.source_connection_string, target_collection: item.target_collection, sync_mode: item.sync_mode, schedule_cron: item.schedule_cron || '' });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: PipelineUpdate = { name: form.name, description: form.description || null, source_connection_string: form.source_connection_string, sync_mode: form.sync_mode, schedule_cron: form.schedule_cron || null };
        const updated = await update_pipeline(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Pipeline updated');
      } else {
        const created = await create_pipeline({ ...form, description: form.description || null, schedule_cron: form.schedule_cron || null });
        setItems([created, ...items]);
        setTotal(total + 1);
        setToast('Pipeline created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: Pipeline) => {
    if (!window.confirm(`Delete pipeline "${item.name}"?`)) return;
    try {
      await delete_pipeline(item.id);
      setItems(items.filter(i => i.id !== item.id));
      setTotal(total - 1);
      setToast('Pipeline deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRun = async (item: Pipeline) => {
    setRunning(item.id);
    try {
      await run_pipeline(item.id);
      setToast('Execution started');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRunning(null);
    }
  };
  const columns: Column<Pipeline>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_type', header: 'Source', render: v => sourceTypeLabels[v as string] || v },
    { key: 'target_collection', header: 'Collection' },
    { key: 'sync_mode', header: 'Sync Mode', render: v => syncModeLabels[v as string] || v },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusClass(v as string)}`}>{v}</span> },
    { key: 'last_run_at', header: 'Last Run', render: v => v ? new Date(v as string).toLocaleString() : '-' },
    { key: 'records_synced', header: 'Records', render: v => (v as number).toLocaleString() },
    { key: 'error_count', header: 'Errors', render: v => <span style={{ color: (v as number) > 0 ? 'var(--color-error)' : 'inherit' }}>{v}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Pipeline</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search pipelines..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.source_type} onChange={e => setFilters({ ...filters, source_type: e.target.value, page: 1 })}>
            <option value="">All Sources</option>
            {SOURCE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{sourceTypeLabels[o]}</option>)}
          </select>
          <select className="filter-select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value, page: 1 })}>
            <option value="">All Statuses</option>
            {PIPELINE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          <select className="filter-select" value={filters.collection} onChange={e => setFilters({ ...filters, collection: e.target.value, page: 1 })}>
            <option value="">All Collections</option>
            {COLLECTION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--color-error)' }}>{error}</div> : (
          <>
            <DataTable data={items} columns={columns} onRowClick={row => navigate(`/pipelines/${row.id}`)} actions={row => (
              <div className="actions">
                <button className="btn-icon" title="Run" onClick={() => handleRun(row)} disabled={running === row.id}>{running === row.id ? '⏳' : '▶️'}</button>
                <button className="btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn-icon" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
              </div>
            )} />
            {total > 0 && <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Showing {items.length} of {total} pipelines</div>}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Pipeline' : 'Create Pipeline'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={255} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={1000} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Source Type</label>
                  {editItem ? (
                    <input type="text" className="form-input read-only" value={sourceTypeLabels[form.source_type] || form.source_type} readOnly />
                  ) : (
                    <select className="form-select" value={form.source_type} onChange={e => setForm({ ...form, source_type: e.target.value as typeof form.source_type })} required>
                      {SOURCE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{sourceTypeLabels[o]}</option>)}
                    </select>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label required">Connection String</label>
                  <input type="text" className="form-input" value={form.source_connection_string} onChange={e => setForm({ ...form, source_connection_string: e.target.value })} required maxLength={500} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Collection</label>
                  {editItem ? (
                    <input type="text" className="form-input read-only" value={form.target_collection} readOnly />
                  ) : (
                    <select className="form-select" value={form.target_collection} onChange={e => setForm({ ...form, target_collection: e.target.value as typeof form.target_collection })} required>
                      {COLLECTION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label required">Sync Mode</label>
                  <select className="form-select" value={form.sync_mode} onChange={e => setForm({ ...form, sync_mode: e.target.value as typeof form.sync_mode })} required>
                    {SYNC_MODE_OPTIONS.map(o => <option key={o} value={o}>{syncModeLabels[o]}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Schedule (Cron)</label>
                  <input type="text" className="form-input" value={form.schedule_cron || ''} onChange={e => setForm({ ...form, schedule_cron: e.target.value })} placeholder="0 */6 * * *" maxLength={100} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}