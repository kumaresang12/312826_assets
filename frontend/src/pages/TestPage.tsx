import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_data_source, update_data_source, delete_data_source, test_data_source_connection, sync_data_source } from '../api-client';
import type { DataSourceResponse, DataSourceUpdate } from '../types';
export default function TestPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ds, setDS] = useState<DataSourceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [form, setForm] = useState<DataSourceUpdate>({});
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const d = await get_data_source(id);
        setDS(d);
        setForm({ name: d.name, description: d.description || '', sync_schedule: d.sync_schedule });
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_data_source(id, form);
      setToast('Updated');
      setEditModal(false);
      const d = await get_data_source(id);
      setDS(d);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete?')) return;
    try {
      await delete_data_source(id);
      navigate('/data-sources');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleTest = async () => {
    if (!id) return;
    setTesting(true);
    try {
      const res = await test_data_source_connection(id);
      setToast(res.success ? `Connected! (${res.latency_ms}ms)` : `Failed: ${res.message}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setTesting(false); }
  };
  const handleSync = async () => {
    if (!id) return;
    setSyncing(true);
    try {
      await sync_data_source(id);
      setToast('Sync started');
      const d = await get_data_source(id);
      setDS(d);
    } catch (e) { setToast((e as Error).message); }
    finally { setSyncing(false); }
  };
  if (loading) return <div className="page-content"><div className="skeleton skeleton-title" /><div className="detail-grid">{[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 250 }} />)}</div></div>;
  if (!ds) return <div className="page-content"><div className="card"><div className="card-body">Data source not found</div></div></div>;
  return (
    <>
      <a className="back-link" onClick={() => navigate('/data-sources')}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>Back to Data Sources</a>
      <div className="page-header">
        <div><h1 className="page-title">{ds.name}</h1><p className="page-subtitle">{ds.description || ds.source_type}</p></div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleTest} disabled={testing}>{testing ? 'Testing...' : 'Test Connection'}</button>
          <button className="btn btn-secondary" onClick={handleSync} disabled={syncing}>{syncing ? 'Syncing...' : 'Sync Now'}</button>
          <button className="btn btn-secondary" onClick={() => setEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-header">Details</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{ds.id}</span></div>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="tag">{ds.source_type}</span></span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${ds.status}`}>{ds.status}</span></span></div>
            <div className="detail-row"><span className="detail-label">Records</span><span className="detail-value">{ds.records_count !== null ? ds.records_count.toLocaleString() : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Schedule</span><span className="detail-value">{ds.sync_schedule || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Last Sync</span><span className="detail-value">{ds.last_sync_at ? new Date(ds.last_sync_at).toLocaleString() : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Next Sync</span><span className="detail-value">{ds.next_sync_at ? new Date(ds.next_sync_at).toLocaleString() : '-'}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Schema Fields</div>
          <div className="detail-section-body">
            <div className="tags">{ds.schema_fields.length > 0 ? ds.schema_fields.map(f => <span key={f} className="tag">{f}</span>) : <span className="detail-label">No fields</span>}</div>
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Data Source</h3><button className="modal-close" onClick={() => setEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Sync Schedule</label><input className="form-input" value={form.sync_schedule || ''} onChange={e => setForm(f => ({ ...f, sync_schedule: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}