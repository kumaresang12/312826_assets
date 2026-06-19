import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_cutover_event, update_cutover_event, start_cutover_event, rollback_cutover_event } from '../api-client';
import type { CutoverEventResponse, CutoverEventUpdate } from '../types';

export default function CutoverEventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<CutoverEventResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [editForm, setEditForm] = useState<CutoverEventUpdate>({});
  const [rollbackReason, setRollbackReason] = useState('');
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_cutover_event(id);
        setItem(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const formatDateTimeLocal = (isoStr: string) => {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  };

  const openEditModal = () => {
    if (!item) return;
    setEditForm({
      name: item.name,
      description: item.description,
      scheduled_at: item.scheduled_at,
      downtime_window_minutes: item.downtime_window_minutes,
      rollback_deadline_minutes: item.rollback_deadline_minutes
    });
    setShowEditModal(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    setPendingAction('edit');
    try {
      const updated = await update_cutover_event(id, editForm);
      setItem(updated);
      setToast({ message: 'Cutover event updated', type: 'success' });
      setShowEditModal(false);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleStart = async () => {
    if (!id || !window.confirm('Start this cutover event?')) return;
    setPendingAction('start');
    try {
      const updated = await start_cutover_event(id);
      setItem(updated);
      setToast({ message: 'Cutover started', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleRollback = async () => {
    if (!id || !rollbackReason) return;
    setPendingAction('rollback');
    try {
      const updated = await rollback_cutover_event(id, { reason: rollbackReason });
      setItem(updated);
      setToast({ message: 'Rollback initiated', type: 'success' });
      setShowRollbackModal(false);
      setRollbackReason('');
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!item) return <div className="empty-state">Not found</div>;

  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">Cutover Event: {item.event_number}</h1>
      </div>

      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Event Number</div><div className="detail-value">{item.event_number}</div></div>
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{item.name}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`status-pill status-${item.status}`}>{item.status.replace(/_/g, ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{item.description || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Scheduled At</div><div className="detail-value">{new Date(item.scheduled_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Started At</div><div className="detail-value">{item.started_at ? new Date(item.started_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Completed At</div><div className="detail-value">{item.completed_at ? new Date(item.completed_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Downtime Window</div><div className="detail-value">{item.downtime_window_minutes} minutes</div></div>
          <div className="detail-item"><div className="detail-label">Actual Downtime</div><div className="detail-value">{item.actual_downtime_minutes ?? '-'} minutes</div></div>
          <div className="detail-item"><div className="detail-label">Rollback Deadline</div><div className="detail-value">{item.rollback_deadline_minutes} minutes</div></div>
          <div className="detail-item"><div className="detail-label">Rollback Reason</div><div className="detail-value">{item.rollback_reason || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Reconciliation Status</div><div className="detail-value">{item.data_reconciliation_status ? <span className={`status-pill status-${item.data_reconciliation_status}`}>{item.data_reconciliation_status}</span> : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Records Validated</div><div className="detail-value">{item.records_validated ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Records Discrepant</div><div className="detail-value">{item.records_discrepant ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created At</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
        </div>

        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          {item.status === 'scheduled' && (
            <button className="btn btn-success" onClick={handleStart} disabled={pendingAction === 'start'}>{pendingAction === 'start' ? 'Starting...' : 'Start Cutover'}</button>
          )}
          {item.status === 'in_progress' && (
            <button className="btn btn-danger" onClick={() => setShowRollbackModal(true)}>Rollback</button>
          )}
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Cutover Event</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled At</label>
                <input type="datetime-local" className="form-input" value={editForm.scheduled_at ? formatDateTimeLocal(editForm.scheduled_at) : ''} onChange={(e) => setEditForm(prev => ({ ...prev, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Downtime Window (minutes)</label>
                <input type="number" className="form-input" value={editForm.downtime_window_minutes ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, downtime_window_minutes: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollback Deadline (minutes)</label>
                <input type="number" className="form-input" value={editForm.rollback_deadline_minutes ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, rollback_deadline_minutes: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={pendingAction === 'edit'}>{pendingAction === 'edit' ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {showRollbackModal && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Rollback Cutover</h2>
              <button className="modal-close" onClick={() => setShowRollbackModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Rolling back: <strong>{item.name}</strong></p>
              <div className="form-group">
                <label className="form-label required">Reason for Rollback</label>
                <textarea className="form-textarea" value={rollbackReason} onChange={(e) => setRollbackReason(e.target.value)} placeholder="Enter reason for rollback..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleRollback} disabled={!rollbackReason || pendingAction === 'rollback'}>{pendingAction === 'rollback' ? 'Rolling back...' : 'Confirm Rollback'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}