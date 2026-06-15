import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_data_sources, create_data_source, update_data_source, delete_data_source, test_data_source_connection, sync_data_source } from '../api-client';
import type { DataSourceResponse, DataSourceCreate, DataSourceListParams } from '../types';
import { DATA_SOURCE_TYPE_OPTIONS, DATA_SOURCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DataSourcesPage() {
  const navigate = useNavigate();
  const [dataSources, setDataSources] = useState<DataSourceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DataSourceListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editDS, setEditDS] = useState<DataSourceResponse | null>(null);
  const [form, setForm] = useState<DataSourceCreate>({ name: '', source_type: 'postgresql', connection_config: {} });
  const [configStr, setConfigStr] = useState('{}');
  const [toast, setToast] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_data_sources(filters);
      setDataSources(res.items);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try {
      const cfg = JSON.parse(configStr);
      await create_data_source({ ...form, connection_config: cfg });
      setToast('Data source created');
      setModalOpen(false);
      setForm({ name: '', source_type: 'postgresql', connection_config: {} });
      setConfigStr('{}');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editDS) return;
    try {
      const cfg = JSON.parse(configStr);
      await update_data_source(editDS.id, { name: form.name, description: form.description, connection_config: cfg, sync_schedule: form.sync_schedule });
      setToast('Data source updated');
      setEditDS(null);
      setModalOpen(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this data source?')) return;
    try {
      await delete_data_source(id);
      setToast('Deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleTest = async (id: string) => {
    setTesting(id);
    try {
      const res = await test_data_source_connection(id);
      setToast(res.success ? `Connected! (${res.latency_ms}ms)` : `Failed: ${res.message}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setTesting(null); }
  };
  const handleSync = async (id: string) => {
    setSyncing(id);
    try {
      await sync_data_source(id);
      setToast('Sync started');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSyncing(null); }
  };
  const columns: Column<DataSourceResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'source_type', header: 'Type', render: v => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'records_count', header: 'Records', render: v => v !== null ? Number(v).toLocaleString() : '-' },
    { key: 'last_sync_at', header: 'Last Sync', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'next_sync_at', header: 'Next Sync', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => handleTest(row.id)} disabled={testing === row.id} title="Test">{testing === row.id ? '...' : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>}</button>
        <button className="action-btn" onClick={() => handleSync(row.id)} disabled={syncing === row.id} title="Sync">{syncing === row.id ? '...' : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>}</button>
        <button className="action-btn" onClick={() => { setEditDS(row); setForm({ name: row.name, description: row.description || '', source_type: row.source_type, sync_schedule: row.sync_schedule, connection_config: {} }); setConfigStr('{}'); setModalOpen(true); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Data Sources</h1><p className="page-subtitle">Manage data connections and sync schedules</p></div>
        <button className="btn btn-primary" onClick={() => { setEditDS(null); setForm({ name: '', source_type: 'postgresql', connection_config: {} }); setConfigStr('{}'); setModalOpen(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Data Source
        </button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Search</label><input className="filter-input" placeholder="Search..." onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} /></div>
        <div className="filter-group"><label className="filter-label">Type</label><select className="filter-input" value={filters.source_type || ''} onChange={e => setFilters(f => ({ ...f, source_type: e.target.value as DataSourceListParams['source_type'], page: 1 }))}><option value="">All Types</option>{DATA_SOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DataSourceListParams['status'], page: 1 }))}><option value="">All</option>{DATA_SOURCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={dataSources} columns={columns} loading={loading} onRowClick={row => navigate(`/data-sources/${row.id}`)} emptyMessage="No data sources found" />
        {total > 0 && <div className="pagination"><div className="pagination-info">Showing {dataSources.length} of {total}</div><div className="pagination-controls"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button><button className="pagination-btn" disabled={dataSources.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button></div></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editDS ? 'Edit Data Source' : 'Create Data Source'}</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              {!editDS && <div className="form-group"><label className="form-label">Type *</label><select className="form-select" value={form.source_type} onChange={e => setForm(f => ({ ...f, source_type: e.target.value as DataSourceCreate['source_type'] }))}>{DATA_SOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>}
              <div className="form-group"><label className="form-label">Connection Config (JSON) *</label><textarea className="form-textarea" value={configStr} onChange={e => setConfigStr(e.target.value)} placeholder='{"host": "...", "port": 5432}' /></div>
              <div className="form-group"><label className="form-label">Sync Schedule (cron)</label><input className="form-input" placeholder="0 0 * * *" value={form.sync_schedule || ''} onChange={e => setForm(f => ({ ...f, sync_schedule: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={editDS ? handleUpdate : handleCreate}>{editDS ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}