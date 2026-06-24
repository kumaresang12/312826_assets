import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_bundle, update_bundle, create_execution, list_waves } from '../api-client';
import { BUNDLE_COMPLEXITY_OPTIONS, BUNDLE_STATUS_OPTIONS, MIGRATION_APPROACH_OPTIONS, EXECUTION_TYPE_OPTIONS } from '../types';
import type { BundleResponse, BundleUpdate, ExecutionCreate, BundleComplexity, BundleStatus, MigrationApproach, ExecutionType, WaveResponse } from '../types';

function getComplexityPill(c: BundleComplexity) {
  const cls = c === 'low' ? 'pill-green' : c === 'medium' ? 'pill-yellow' : c === 'high' ? 'pill-orange' : 'pill-red';
  return <span className={`pill ${cls}`}>{c}</span>;
}

function getStatusPill(s: BundleStatus) {
  const cls = s === 'pending' ? 'pill-gray' : s === 'migrating' ? 'pill-blue' : s === 'testing' ? 'pill-purple' : s === 'deployed' ? 'pill-green' : 'pill-red';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
}

export default function BundleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [bundle, setBundle] = useState<BundleResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showExecModal, setShowExecModal] = useState(false);
  const [form, setForm] = useState<BundleUpdate>({});
  const [execForm, setExecForm] = useState<ExecutionCreate>({
    bundle_id: '',
    execution_type: 'full_migration',
    canary_percentage: 5,
    notes: ''
  });

  const loadBundle = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_bundle(id);
      setBundle(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadWaves = async () => {
    try {
      const data = await list_waves({ page_size: 100 });
      setWaves(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadBundle();
    loadWaves();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!bundle) return;
    setForm({
      name: bundle.name,
      source_service: bundle.source_service,
      description: bundle.description || '',
      complexity: bundle.complexity,
      status: bundle.status,
      wave_id: bundle.wave_id,
      endpoint_count: bundle.endpoint_count,
      estimated_hours: bundle.estimated_hours || undefined,
      migration_approach: bundle.migration_approach,
      notes: bundle.notes || ''
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await update_bundle(id, form);
      setToast('Bundle updated successfully');
      setShowEditModal(false);
      loadBundle();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openStartMigration = () => {
    if (!bundle) return;
    setExecForm({
      bundle_id: bundle.id,
      execution_type: 'full_migration',
      canary_percentage: 5,
      notes: ''
    });
    setShowExecModal(true);
  };

  const handleExecSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_execution(execForm);
      setToast('Execution started successfully');
      setShowExecModal(false);
      navigate('/executions');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading bundle...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!bundle) return <div className="empty-state">Bundle not found</div>;

  return (
    <div>
      <div className="card detail-card">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{bundle.name}</h1>
            <p style={{ color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{bundle.source_service}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
            <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
            <button className="btn btn-primary" onClick={openStartMigration}>Start Migration</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(bundle.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Complexity</div>
            <div className="detail-value">{getComplexityPill(bundle.complexity)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Migration Approach</div>
            <div className="detail-value">{bundle.migration_approach.replace('_', ' ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value">{bundle.wave_name || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Endpoint Count</div>
            <div className="detail-value">{bundle.endpoint_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{bundle.estimated_hours ?? '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(bundle.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(bundle.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {bundle.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{bundle.description}</div>
          </div>
        )}
        {bundle.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{bundle.notes}</div>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Bundle</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Source Service</label>
                  <input type="text" className="form-input" value={form.source_service || ''} onChange={e => setForm({ ...form, source_service: e.target.value })} maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as BundleStatus })}>
                    {BUNDLE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={form.complexity || ''} onChange={e => setForm({ ...form, complexity: e.target.value as BundleComplexity })}>
                    {BUNDLE_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-select" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || null })}>
                    <option value="">No Wave</option>
                    {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Endpoint Count</label>
                  <input type="number" className="form-input" value={form.endpoint_count || 0} onChange={e => setForm({ ...form, endpoint_count: Number(e.target.value) })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Migration Approach</label>
                  <select className="form-select" value={form.migration_approach || ''} onChange={e => setForm({ ...form, migration_approach: e.target.value as MigrationApproach })}>
                    {MIGRATION_APPROACH_OPTIONS.map(a => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={1000} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showExecModal && (
        <div className="modal-overlay" onClick={() => setShowExecModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Start Migration</h2>
              <button className="modal-close" onClick={() => setShowExecModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleExecSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Bundle</label>
                  <input type="text" className="form-input" value={bundle.name} disabled />
                </div>
                <div className="form-group">
                  <label className="form-label required">Execution Type</label>
                  <select className="form-select" value={execForm.execution_type} onChange={e => setExecForm({ ...execForm, execution_type: e.target.value as ExecutionType })} required>
                    {EXECUTION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Canary Percentage: {execForm.canary_percentage}%</label>
                  <input type="range" className="range-input" value={execForm.canary_percentage} onChange={e => setExecForm({ ...execForm, canary_percentage: Number(e.target.value) })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={execForm.notes} onChange={e => setExecForm({ ...execForm, notes: e.target.value })} maxLength={500} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowExecModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Start Execution</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}