import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_data_sources, create_data_source, update_data_source, delete_data_source, test_data_source_connection, sync_data_source } from '../api-client';
import { DataSourceResponse, DataSourceCreate, DataSourceUpdate, DataSourceListParams, SOURCE_TYPE_OPTIONS, DATA_SOURCE_STATUS_OPTIONS, SourceType, DataSourceStatus } from '../types';
export default function DataSourcesPage() {
  const navigate = useNavigate();
  const [dataSources, setDataSources] = useState<DataSourceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<DataSourceListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editDS, setEditDS] = useState<DataSourceResponse | null>(null);
  const [form, setForm] = useState<DataSourceCreate>({ name: '', source_type: 'postgresql', connection_config: {} });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  useEffect(() => { loadDataSources(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadDataSources = async () => {
    setLoading(true);
    try { const res = await list_data_sources(filters); setDataSources(res.items); setTotal(res.total); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleCreate = async () => {
    try { await create_data_source(form); setShowModal(false); setForm({ name: '', source_type: 'postgresql', connection_config: {} }); setToast({ message: 'Data source created', type: 'success' }); loadDataSources(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleUpdate = async () => {
    if (!editDS) return;
    try { const updateData: DataSourceUpdate = { name: form.name, description: form.description, connection_config: form.connection_config, sync_schedule_cron: form.sync_schedule_cron, schema_definition: form.schema_definition }; await update_data_source(editDS.id, updateData); setEditDS(null); setShowModal(false); setToast({ message: 'Data source updated', type: 'success' }); loadDataSources(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this data source?')) return;
    try { await delete_data_source(id); setToast({ message: 'Data source deleted', type: 'success' }); loadDataSources(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleTest = async (id: string) => {
    setActionLoading(id);
    try { const res = await test_data_source_connection(id); setToast({ message: res.success ? `Connected (${res.latency_ms}ms)` : res.message, type: res.success ? 'success' : 'error' }); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const handleSync = async (id: string) => {
    setActionLoading(id);
    try { await sync_data_source(id); setToast({ message: 'Sync started', type: 'success' }); loadDataSources(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const openEdit = (ds: DataSourceResponse) => {
    setEditDS(ds);
    setForm({ name: ds.name, source_type: ds.source_type, description: ds.description || '', connection_config: ds.connection_config, sync_schedule_cron: ds.sync_schedule_cron, schema_definition: ds.schema_definition });
    setShowModal(true);
  };
  const columns: Column<DataSourceResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <strong>{row.name}</strong> },
    { key: 'source_type', header: 'Type', render: (v) => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    { key: 'record_count', header: 'Records', render: (v) => v?.toLocaleString() || '-' },
    { key: 'last_sync_at', header: 'Last Sync', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/data-sources/${row.id}`); }}>View</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleTest(row.id); }} disabled={actionLoading === row.id}>{actionLoading === row.id ? '...' : '🔌'}</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleSync(row.id); }} disabled={actionLoading === row.id}>{actionLoading === row.id ? '...' : '🔄'}</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Data Sources</h1><p className="page-subtitle">Manage data connections</p></div><button className="btn btn-primary" onClick={() => { setEditDS(null); setForm({ name: '', source_type: 'postgresql', connection_config: {} }); setShowModal(true); }}>+ Add Data Source</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.source_type || ''} onChange={(e) => setFilters({ ...filters, source_type: e.target.value as SourceType || undefined, page: 1 })}><option value="">All Types</option>{SOURCE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as DataSourceStatus || undefined, page: 1 })}><option value="">All Status</option>{DATA_SOURCE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <DataTable data={dataSources} columns={columns} loading={loading} emptyMessage="No data sources found" />
        {total > filters.page_size! && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span style={{ padding: '8px 16px', color: 'var(--text-secondary)' }}>Page {filters.page}</span>
            <button className="btn btn-secondary btn-sm" disabled={filters.page! >= Math.ceil(total / filters.page_size!)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editDS ? 'Edit Data Source' : 'Add Data Source'}</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              {!editDS && (<div className="form-group"><label className="form-label required">Type</label><select className="form-input" value={form.source_type} onChange={(e) => setForm({ ...form, source_type: e.target.value as SourceType })}>{SOURCE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>)}
              <div className="form-group"><label className="form-label required">Connection Config (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(form.connection_config, null, 2)} onChange={(e) => { try { setForm({ ...form, connection_config: JSON.parse(e.target.value) }); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Sync Schedule (Cron)</label><input className="form-input" value={form.sync_schedule_cron || ''} onChange={(e) => setForm({ ...form, sync_schedule_cron: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editDS ? handleUpdate : handleCreate}>{editDS ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}