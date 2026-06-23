import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentUpdate, Complexity, Status } from '../types';
import { COMPLEXITY_OPTIONS, STATUS_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_component(id);
      setItem(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleEdit = () => {
    if (!item) return;
    setEditForm({
      name: item.name,
      description: item.description,
      react_path: item.react_path,
      wave: item.wave,
      complexity: item.complexity,
      status: item.status,
      test_coverage: item.test_coverage,
      dependencies: item.dependencies,
      notes: item.notes
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_component(id, editForm);
      setShowEdit(false);
      loadData();
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      navigate('/components');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>{error}</p></div>;
  if (!item) return null;
  const coverageColor = (item.test_coverage || 0) >= 80 ? 'green' : (item.test_coverage || 0) >= 60 ? 'yellow' : 'red';
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/components')}>← Back</button>
          <h1 className="page-title">{item.name}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${item.status}`}>{item.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value"><span className={`wave-badge wave-${item.wave}`}>Wave {item.wave}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Complexity</div>
            <div className="detail-value"><span className={`pill pill-${item.complexity}`}>{item.complexity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className="detail-value">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>{(item.test_coverage || 0).toFixed(0)}%</span>
                <div className="progress-bar" style={{ width: '100px' }}>
                  <div className={`progress-fill progress-${coverageColor}`} style={{ width: `${item.test_coverage || 0}%` }} />
                </div>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{item.angular_path}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{item.react_path || '—'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description || '—'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Dependencies</div>
            <div className="detail-value">
              {item.dependencies.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {item.dependencies.map((d, i) => <span key={i} className="pill" style={{ background: 'var(--bg)' }}>{d}</span>)}
                </div>
              ) : '—'}
            </div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{item.notes || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">React Path</label>
              <input className="form-input" value={editForm.react_path || ''} onChange={e => setEditForm(f => ({ ...f, react_path: e.target.value }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Wave *</label>
                <select className="form-input" value={editForm.wave || 1} onChange={e => setEditForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {[1, 2, 3, 4].map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity *</label>
                <select className="form-input" value={editForm.complexity || 'low'} onChange={e => setEditForm(f => ({ ...f, complexity: e.target.value as Complexity }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select className="form-input" value={editForm.status || 'pending'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as Status }))}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.test_coverage || 0} onChange={e => setEditForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Dependencies (comma-separated)</label>
              <input className="form-input" value={editForm.dependencies?.join(', ') || ''} onChange={e => setEditForm(f => ({ ...f, dependencies: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-input" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}