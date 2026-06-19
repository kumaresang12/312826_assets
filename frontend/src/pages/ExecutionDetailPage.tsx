import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, update_execution } from '../api-client';
import type { Execution, ExecutionUpdate, ExecutionStatus } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
const statusColors: Record<ExecutionStatus, string> = { scheduled: 'pill-gray', running: 'pill-blue', paused: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', rolled_back: 'pill-orange' };
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [exec, setExec] = useState<Execution | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editingExec, setEditingExec] = useState(false);
  const [editForm, setEditForm] = useState<ExecutionUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try { const data = await get_execution(id); setExec(data); }
    catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_execution(id, editForm);
      setEditingExec(false);
      setToast('Execution updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDateTime = (dt: string | null) => dt ? new Date(dt).toLocaleString() : '-';
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!exec) return <div className="empty-state"><p>Execution not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">Execution {exec.execution_number}</div>
          <div className="detail-subtitle">{exec.application_name}</div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => { setEditingExec(true); setEditForm({ status: exec.status, scheduled_start: exec.scheduled_start, actual_start: exec.actual_start, actual_end: exec.actual_end, downtime_minutes: exec.downtime_minutes, rollback_performed: exec.rollback_performed, validation_passed: exec.validation_passed, notes: exec.notes, configuration_doc_url: exec.configuration_doc_url }); }}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusColors[exec.status]}`}>{exec.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{exec.wave_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Scheduled Start</div><div className="detail-value">{formatDateTime(exec.scheduled_start)}</div></div>
            <div className="detail-item"><div className="detail-label">Actual Start</div><div className="detail-value">{formatDateTime(exec.actual_start)}</div></div>
            <div className="detail-item"><div className="detail-label">Actual End</div><div className="detail-value">{formatDateTime(exec.actual_end)}</div></div>
            <div className="detail-item"><div className="detail-label">Downtime</div><div className="detail-value">{exec.downtime_minutes ?? '-'} min</div></div>
            <div className="detail-item"><div className="detail-label">Validation Passed</div><div className="detail-value">{exec.validation_passed === true ? <span className="check-icon">✓ Yes</span> : exec.validation_passed === false ? <span className="x-icon">✗ No</span> : <span className="dash-icon">— N/A</span>}</div></div>
            <div className="detail-item"><div className="detail-label">Rollback Performed</div><div className="detail-value">{exec.rollback_performed ? <span className="warning-icon">⚠ Yes</span> : 'No'}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Notes</div><div className="detail-value">{exec.notes || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Config Doc URL</div><div className="detail-value">{exec.configuration_doc_url ? <a href={exec.configuration_doc_url} target="_blank" rel="noreferrer" className="detail-link">{exec.configuration_doc_url}</a> : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDateTime(exec.created_at)}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDateTime(exec.updated_at)}</div></div>
          </div>
          <div style={{ marginTop: '1.5rem' }}><button className="btn btn-secondary" onClick={() => navigate(`/applications/${exec.application_id}`)}>View Application →</button></div>
        </div>
      </div>
      {editingExec && (
        <div className="modal-overlay" onClick={() => setEditingExec(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Execution</h2><button className="modal-close" onClick={() => setEditingExec(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ExecutionStatus }))}>{EXECUTION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Scheduled Start</label><input className="form-input" type="datetime-local" value={(editForm.scheduled_start || '').slice(0, 16)} onChange={e => setEditForm(f => ({ ...f, scheduled_start: e.target.value + ':00Z' }))} /></div>
              <div className="form-group"><label className="form-label">Actual Start</label><input className="form-input" type="datetime-local" value={(editForm.actual_start || '').slice(0, 16)} onChange={e => setEditForm(f => ({ ...f, actual_start: e.target.value ? e.target.value + ':00Z' : null }))} /></div>
              <div className="form-group"><label className="form-label">Actual End</label><input className="form-input" type="datetime-local" value={(editForm.actual_end || '').slice(0, 16)} onChange={e => setEditForm(f => ({ ...f, actual_end: e.target.value ? e.target.value + ':00Z' : null }))} /></div>
              <div className="form-group"><label className="form-label">Downtime (min)</label><input className="form-input" type="number" value={editForm.downtime_minutes ?? ''} onChange={e => setEditForm(f => ({ ...f, downtime_minutes: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={editForm.rollback_performed || false} onChange={e => setEditForm(f => ({ ...f, rollback_performed: e.target.checked }))} /><label>Rollback Performed</label></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={editForm.validation_passed === true} onChange={e => setEditForm(f => ({ ...f, validation_passed: e.target.checked ? true : null }))} /><label>Validation Passed</label></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Config Doc URL</label><input className="form-input" value={editForm.configuration_doc_url || ''} onChange={e => setEditForm(f => ({ ...f, configuration_doc_url: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingExec(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}