import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import type { Component, ComponentUpdate, ComponentStatus, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_component(id);
        setComponent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEditModal = () => {
    if (!component) return;
    setEditForm({
      name: component.name,
      description: component.description || '',
      react_path: component.react_path || '',
      status: component.status,
      wave_number: component.wave_number,
      complexity: component.complexity,
      test_coverage: component.test_coverage ?? undefined,
      visual_parity_score: component.visual_parity_score ?? undefined,
      notes: component.notes || ''
    });
    setShowEditModal(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, editForm);
      setComponent(updated);
      setShowEditModal(false);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  if (loading) {
    return <div className="loading"><span className="spinner"></span>Loading component...</div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!component) return null;

  const getCoverageClass = (val: number | null) => {
    if (val === null) return '';
    return val >= 80 ? 'green' : val >= 50 ? 'yellow' : 'red';
  };

  return (
    <div className="detail-page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate('/components')}>← Back</button>
      </div>
      <div className="detail-card">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{component.name}</h1>
            <span className={`pill pill-${component.status}`} style={{ marginTop: '0.5rem' }}>{component.status}</span>
          </div>
          <div className="detail-actions">
            <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          </div>
        </div>
        <div className="detail-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Source Library</div>
              <div className="detail-value">{component.source_library}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Wave</div>
              <div className="detail-value">Wave {component.wave_number}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Complexity</div>
              <div className="detail-value"><span className={`pill pill-${component.complexity}`}>{component.complexity}</span></div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Angular Path</div>
              <div className="detail-value mono">{component.angular_path}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">React Path</div>
              <div className="detail-value mono">{component.react_path || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Test Coverage</div>
              <div className="detail-value">
                {component.test_coverage !== null ? (
                  <div className="coverage-display">
                    <div className="coverage-bar" style={{ width: '120px' }}>
                      <div className="progress-bar">
                        <div className={`progress-fill ${getCoverageClass(component.test_coverage)}`} style={{ width: `${component.test_coverage}%` }}></div>
                      </div>
                    </div>
                    <span>{component.test_coverage.toFixed(1)}%</span>
                  </div>
                ) : '-'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Visual Parity Score</div>
              <div className="detail-value">
                {component.visual_parity_score !== null ? (
                  <span style={{ color: component.visual_parity_score >= 98 ? 'var(--success)' : 'var(--danger)' }}>
                    {component.visual_parity_score.toFixed(1)}%
                  </span>
                ) : '-'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(component.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(component.updated_at).toLocaleString()}</div>
            </div>
          </div>
          {component.description && (
            <div className="detail-field" style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{component.description}</div>
            </div>
          )}
          {component.notes && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Notes</div>
              <div className="detail-value">{component.notes}</div>
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={editForm.react_path || ''} onChange={e => setEditForm({...editForm, react_path: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({...editForm, status: e.target.value as ComponentStatus})}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave Number</label>
                <select className="form-select" value={editForm.wave_number || 1} onChange={e => setEditForm({...editForm, wave_number: Number(e.target.value)})}>
                  {[1,2,3,4,5].map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || 'medium'} onChange={e => setEditForm({...editForm, complexity: e.target.value as Complexity})}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.test_coverage ?? ''} onChange={e => setEditForm({...editForm, test_coverage: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Visual Parity Score (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.visual_parity_score ?? ''} onChange={e => setEditForm({...editForm, visual_parity_score: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({...editForm, notes: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}