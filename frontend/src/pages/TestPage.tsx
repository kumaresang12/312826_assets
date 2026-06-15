import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_data_source, update_data_source, test_data_source_connection, sync_data_source } from '../api-client';
import { DataSourceResponse, DataSourceUpdate } from '../types';
export default function DataSourceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ds, setDS] = useState<DataSourceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DataSourceUpdate>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  useEffect(() => { if (id) loadDS(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadDS = async () => { setLoading(true); try { const data = await get_data_source(id!); setDS(data); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setLoading(false); } };
  const handleUpdate = async () => { if (!ds) return; try { await update_data_source(ds.id, form); setShowModal(false); setToast({ message: 'Updated', type: 'success' }); loadDS(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  const handleTest = async () => { if (!ds) return; setActionLoading('test'); try { const res = await test_data_source_connection(ds.id); setToast({ message: res.success ? `Connected (${res.latency_ms}ms)` : res.message, type: res.success ? 'success' : 'error' }); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setActionLoading(null); } };
  const handleSync = async () => { if (!ds) return; setActionLoading('sync'); try { await sync_data_source(ds.id); setToast({ message: 'Sync started', type: 'success' }); loadDS(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setActionLoading(null); } };
  const openEdit = () => { if (!ds) return; setForm({ name: ds.name, description: ds.description || '', connection_config: ds.connection_config, sync_schedule_cron: ds.sync_schedule_cron, schema_definition: ds.schema_definition }); setShowModal(true); };
  if (loading) return <div className="card"><div className="skeleton skeleton-row" /></div>;
  if (!ds) return <div className="empty-state"><div className="empty-state-title">Data source not found</div></div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header"><div><h1 className="page-title">{ds.name}</h1><p className="page-subtitle">{ds.description || 'No description'}</p></div><div style={{ display: 'flex', gap: '12px' }}><button className="btn btn-secondary" onClick={handleTest} disabled={actionLoading === 'test'}>{actionLoading === 'test' ? 'Testing...' : '🔌 Test'}</button><button className="btn btn-secondary" onClick={handleSync} disabled={actionLoading === 'sync'}>{actionLoading === 'sync' ? 'Syncing...' : '🔄 Sync'}</button><button className="btn btn-secondary" onClick={openEdit}>Edit</button></div></div>
      <div className="detail-grid">
        <div className="card">
          <div className="detail-section"><h3 className="detail-section-title">Details</h3>
            <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '12px' }}>{ds.id}</span></div>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="tag">{ds.source_type}</span></span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`status-pill status-${ds.status}`}>{ds.status}</span></span></div>
            <div className="detail-row"><span className="detail-label">Records</span><span className="detail-value">{ds.record_count?.toLocaleString() || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Schedule</span><span className="detail-value">{ds.sync_schedule_cron || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Last Sync</span><span className="detail-value">{ds.last_sync_at ? new Date(ds.last_sync_at).toLocaleString() : '-'}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section"><h3 className="detail-section-title">Connection Config</h3><div className="json-viewer">{JSON.stringify(ds.connection_config, null, 2)}</div></div>
          {ds.schema_definition && <div className="detail-section" style={{ marginTop: '24px' }}><h3 className="detail-section-title">Schema</h3><div className="json-viewer">{JSON.stringify(ds.schema_definition, null, 2)}</div></div>}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3 className="modal-title">Edit Data Source</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Connection Config (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(form.connection_config || {}, null, 2)} onChange={(e) => { try { setForm({ ...form, connection_config: JSON.parse(e.target.value) }); } catch {} }} /></div>
            <div className="form-group"><label className="form-label">Sync Schedule (Cron)</label><input className="form-input" value={form.sync_schedule_cron || ''} onChange={(e) => setForm({ ...form, sync_schedule_cron: e.target.value || null })} /></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
        </div></div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}