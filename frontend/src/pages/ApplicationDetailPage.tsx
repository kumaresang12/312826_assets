import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_waves } from '../api-client';
import type { Application, ApplicationUpdate, Wave, MigrationPattern, ApplicationStatus, Criticality } from '../types';
import { MIGRATION_PATTERN_OPTIONS, APPLICATION_STATUS_OPTIONS, CRITICALITY_OPTIONS } from '../types';
const statusColors: Record<ApplicationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', failed: 'pill-red', rollback: 'pill-orange' };
const criticalityColors: Record<Criticality, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
const patternColors: Record<MigrationPattern, string> = { rehost: 'pill-blue', replatform: 'pill-purple', refactor: 'pill-teal' };
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<Application | null>(null);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editingApp, setEditingApp] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appData, waveData] = await Promise.all([get_application(id), list_waves()]);
      setApp(appData);
      setWaves(waveData.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_application(id, editForm);
      setEditingApp(false);
      setToast('Application updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!app) return <div className="empty-state"><p>Application not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">{app.name}</div>
          <div className="detail-subtitle">{app.app_code}</div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => { setEditingApp(true); setEditForm({ ...app }); }}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusColors[app.status]}`}>{app.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Criticality</div><div className="detail-value"><span className={`pill ${criticalityColors[app.criticality]}`}>{app.criticality}</span></div></div>
            <div className="detail-item"><div className="detail-label">Migration Pattern</div><div className="detail-value"><span className={`pill ${patternColors[app.migration_pattern]}`}>{app.migration_pattern}</span></div></div>
            <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{app.wave_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Current Infrastructure</div><div className="detail-value">{app.current_infrastructure}</div></div>
            <div className="detail-item"><div className="detail-label">Target Infrastructure</div><div className="detail-value">{app.target_infrastructure}</div></div>
            <div className="detail-item"><div className="detail-label">Est. Downtime</div><div className="detail-value">{app.estimated_downtime_minutes} min</div></div>
            <div className="detail-item"><div className="detail-label">Actual Downtime</div><div className="detail-value">{app.actual_downtime_minutes ?? '-'} min</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{app.description || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Dependencies</div><div className="detail-value">{app.dependencies || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(app.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(app.updated_at).toLocaleString()}</div></div>
          </div>
          <div style={{ marginTop: '1.5rem' }}><button className="btn btn-secondary" onClick={() => navigate(`/executions?application_id=${app.id}`)}>View Executions →</button></div>
        </div>
      </div>
      {editingApp && (
        <div className="modal-overlay" onClick={() => setEditingApp(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Application</h2><button className="modal-close" onClick={() => setEditingApp(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Migration Pattern</label><select className="form-select" value={editForm.migration_pattern || ''} onChange={e => setEditForm(f => ({ ...f, migration_pattern: e.target.value as MigrationPattern }))}>{MIGRATION_PATTERN_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>{APPLICATION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Criticality</label><select className="form-select" value={editForm.criticality || ''} onChange={e => setEditForm(f => ({ ...f, criticality: e.target.value as Criticality }))}>{CRITICALITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Current Infrastructure</label><input className="form-input" value={editForm.current_infrastructure || ''} onChange={e => setEditForm(f => ({ ...f, current_infrastructure: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Target Infrastructure</label><input className="form-input" value={editForm.target_infrastructure || ''} onChange={e => setEditForm(f => ({ ...f, target_infrastructure: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Est. Downtime (min)</label><input className="form-input" type="number" value={editForm.estimated_downtime_minutes || 0} onChange={e => setEditForm(f => ({ ...f, estimated_downtime_minutes: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Actual Downtime (min)</label><input className="form-input" type="number" value={editForm.actual_downtime_minutes ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_downtime_minutes: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Dependencies</label><textarea className="form-textarea" value={editForm.dependencies || ''} onChange={e => setEditForm(f => ({ ...f, dependencies: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={editForm.wave_id || ''} onChange={e => setEditForm(f => ({ ...f, wave_id: e.target.value || null }))}><option value="">No Wave</option>{waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingApp(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}