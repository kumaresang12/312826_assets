import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_phases } from '../api-client';
import type { ComponentResponse, ComponentUpdate, PhaseResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [data, phaseData] = await Promise.all([get_component(id), list_phases({})]);
        setComponent(data);
        setPhases(phaseData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!component) return;
    setEditForm({ name: component.name, component_type: component.component_type, phase_id: component.phase_id, angular_path: component.angular_path || '', react_path: component.react_path || '', status: component.status, complexity: component.complexity || undefined, test_coverage: component.test_coverage ?? undefined, notes: component.notes || '' });
    setShowEdit(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_component(id, editForm);
      setComponent(updated);
      setShowEdit(false);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', tested: 'pill-purple', deployed: 'pill-green' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getComplexityPill = (complexity: string | null) => {
    if (!complexity) return '-';
    const map: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${map[complexity] || 'pill-gray'}`}>{complexity}</span>;
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!component) return <div className="empty-state"><p>Component not found.</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Component: {component.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Type</div>
              <div className="detail-value">{component.component_type.replace('_', ' ')}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(component.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phase</div>
              <div className="detail-value">{component.phase_name || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Complexity</div>
              <div className="detail-value">{getComplexityPill(component.complexity)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Test Coverage</div>
              <div className="detail-value">{component.test_coverage !== null ? `${component.test_coverage}%` : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDate(component.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Angular Path</div>
              <div className="detail-value">{component.angular_path || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">React Path</div>
              <div className="detail-value">{component.react_path || '-'}</div>
            </div>
            {component.notes && (
              <div className="detail-item detail-full">
                <div className="detail-label">Notes</div>
                <div className="detail-value">{component.notes}</div>
              </div>
            )}
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" value={editForm.component_type || ''} onChange={(e) => setEditForm({ ...editForm, component_type: e.target.value as ComponentUpdate['component_type'] })}>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={editForm.phase_id || ''} onChange={(e) => setEditForm({ ...editForm, phase_id: e.target.value })}>
                    <option value="">Select phase</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input type="text" className="form-input" value={editForm.angular_path || ''} onChange={(e) => setEditForm({ ...editForm, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={editForm.react_path || ''} onChange={(e) => setEditForm({ ...editForm, react_path: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={editForm.status || 'pending'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ComponentUpdate['status'] })}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={editForm.complexity || ''} onChange={(e) => setEditForm({ ...editForm, complexity: e.target.value as ComponentUpdate['complexity'] || undefined })}>
                    <option value="">Select</option>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage %</label>
                <input type="number" className="form-input" value={editForm.test_coverage ?? ''} onChange={(e) => setEditForm({ ...editForm, test_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}