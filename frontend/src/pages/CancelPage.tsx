import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_validation_run, update_validation_run, cancel_validation_run } from '../api-client';
import type { ValidationRunResponse, ValidationRunUpdate } from '../types';
import { VALIDATION_TYPE_OPTIONS } from '../types';

export default function ValidationRunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ValidationRunResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ValidationRunUpdate>({});
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_validation_run(id);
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

  const openEditModal = () => {
    if (!item) return;
    setEditForm({
      name: item.name,
      description: item.description,
      target_components: item.target_components,
      expected_record_count: item.expected_record_count
    });
    setShowEditModal(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    setPendingAction('edit');
    try {
      const updated = await update_validation_run(id, editForm);
      setItem(updated);
      setToast({ message: 'Validation run updated', type: 'success' });
      setShowEditModal(false);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleCancel = async () => {
    if (!id) return;
    setPendingAction('cancel');
    try {
      const updated = await cancel_validation_run(id);
      setItem(updated);
      setToast({ message: 'Validation run cancelled', type: 'success' });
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
        <h1 className="page-title">Validation Run: {item.run_number}</h1>
      </div>

      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Run Number</div><div className="detail-value">{item.run_number}</div></div>
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{item.name}</div></div>
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value">{item.validation_type.replace(/_/g, ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`status-pill status-${item.status}`}>{item.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{item.description || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Target Components</div><div className="detail-value">{item.target_components?.join(', ') || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Expected Records</div><div className="detail-value">{item.expected_record_count ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Records</div><div className="detail-value">{item.actual_record_count ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Discrepancies</div><div className="detail-value">{item.discrepancy_count ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Pass Rate</div><div className="detail-value">{item.pass_rate_percent !== null ? `${item.pass_rate_percent.toFixed(1)}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Started At</div><div className="detail-value">{item.started_at ? new Date(item.started_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Completed At</div><div className="detail-value">{item.completed_at ? new Date(item.completed_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Error Message</div><div className="detail-value">{item.error_message || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created At</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
        </div>

        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          {(item.status === 'pending' || item.status === 'running') && (
            <button className="btn btn-warning" onClick={handleCancel} disabled={pendingAction === 'cancel'}>{pendingAction === 'cancel' ? 'Cancelling...' : 'Cancel Run'}</button>
          )}
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Validation Run</h2>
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
                <label className="form-label">Target Components (comma-separated)</label>
                <input type="text" className="form-input" value={editForm.target_components?.join(', ') || ''} onChange={(e) => setEditForm(prev => ({ ...prev, target_components: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Record Count</label>
                <input type="number" className="form-input" value={editForm.expected_record_count ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, expected_record_count: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={pendingAction === 'edit'}>{pendingAction === 'edit' ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}