import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_PHASE_OPTIONS, COMPONENT_PRIORITY_OPTIONS } from '../types';
import type { ComponentResponse, ComponentUpdate, ComponentStatus, ComponentPhase, ComponentPriority } from '../types';
const statusPillClass: Record<ComponentStatus, string> = {
  not_started: 'pill-gray',
  in_progress: 'pill-blue',
  code_review: 'pill-yellow',
  qa_testing: 'pill-orange',
  completed: 'pill-green',
};
const priorityPillClass: Record<ComponentPriority, string> = {
  critical: 'pill-red',
  high: 'pill-orange',
  medium: 'pill-yellow',
  low: 'pill-gray',
};
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_component(id);
        setItem(data);
        setEditForm({
          name: data.name,
          description: data.description,
          status: data.status,
          phase: data.phase,
          priority: data.priority,
          estimated_hours: data.estimated_hours,
          actual_hours: data.actual_hours,
          assigned_to: data.assigned_to,
          unit_test_coverage: data.unit_test_coverage,
          notes: data.notes,
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_component(id, editForm);
      setItem(updated);
      setShowEdit(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!item) return <div className="empty-state"><p>Component not found</p></div>;
  return (
    <div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
      </div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">{item.name}</span>
          <span className={`pill ${statusPillClass[item.status]}`}>{item.status.replace(/_/g, ' ')}</span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Phase</div>
              <div className="detail-value">{item.phase.replace(/_/g, ' ')}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value"><span className={`pill ${priorityPillClass[item.priority]}`}>{item.priority}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assigned To</div>
              <div className="detail-value">{item.assigned_to || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Test Coverage</div>
              <div className="detail-value">{item.unit_test_coverage ?? 0}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Estimated Hours</div>
              <div className="detail-value">{item.estimated_hours ?? '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual Hours</div>
              <div className="detail-value">{item.actual_hours ?? '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(item.created_at).toLocaleDateString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(item.updated_at).toLocaleDateString()}</div>
            </div>
          </div>
          {item.description && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description}</div>
            </div>
          )}
          {item.notes && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Notes</div>
              <div className="detail-value">{item.notes}</div>
            </div>
          )}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Component</span>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={editForm.phase || ''} onChange={(e) => setEditForm({ ...editForm, phase: e.target.value as ComponentPhase })}>
                  {COMPONENT_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as ComponentPriority })}>
                  {COMPONENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={editForm.estimated_hours ?? ''} onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={editForm.actual_hours ?? ''} onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.unit_test_coverage ?? ''} onChange={(e) => setEditForm({ ...editForm, unit_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}