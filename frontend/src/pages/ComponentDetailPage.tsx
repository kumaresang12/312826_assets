import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_quality_gates, create_quality_gate, delete_quality_gate } from '../api-client';
import type { ComponentResponse, ComponentUpdate, QualityGateResponse, QualityGateCreate } from '../types';
import { COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS, GATE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [gates, setGates] = useState<QualityGateResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showGateModal, setShowGateModal] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [gateForm, setGateForm] = useState<QualityGateCreate>({ component_id: id || '', gate_type: 'functional_parity', score: 0, threshold: 0, passed: false });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [comp, gatesRes] = await Promise.all([get_component(id), list_quality_gates({ component_id: id })]);
      setComponent(comp);
      setGates(gatesRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!component) return;
    setEditForm({
      description: component.description,
      priority: component.priority,
      status: component.status,
      assigned_team: component.assigned_team,
      rollout_percentage: component.rollout_percentage,
      current_bundle_size_kb: component.current_bundle_size_kb ?? undefined,
      lighthouse_score: component.lighthouse_score ?? undefined,
      test_coverage_percent: component.test_coverage_percent ?? undefined,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_component(id, editForm);
      setShowEditModal(false);
      setToast('Component updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateGate = async () => {
    setSaving(true);
    try {
      await create_quality_gate(gateForm);
      setShowGateModal(false);
      setGateForm({ component_id: id || '', gate_type: 'functional_parity', score: 0, threshold: 0, passed: false });
      setToast('Quality gate added');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGate = async (gate: QualityGateResponse) => {
    if (!window.confirm('Delete this quality gate?')) return;
    try {
      await delete_quality_gate(gate.id);
      setToast('Quality gate deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const gateColumns: Column<QualityGateResponse>[] = [
    { key: 'gate_type', header: 'Gate Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'score', header: 'Score' },
    { key: 'threshold', header: 'Threshold' },
    {
      key: 'passed',
      header: 'Passed',
      render: (v) => (
        <span className={v ? 'icon-check' : 'icon-x'}>{v ? '✓' : '✗'}</span>
      ),
    },
    { key: 'notes', header: 'Notes', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!component) return <div className="error-message">Component not found</div>;

  return (
    <div className="detail-page">
      <a className="back-link" onClick={() => navigate('/components')} style={{ cursor: 'pointer' }}>
        ← Back to Components
      </a>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{component.name}</h1>
          <div className="detail-meta">
            <span className={`pill pill-${component.priority.toLowerCase()}`}>{component.priority}</span>
            <span className={`pill pill-${component.status}`}>{component.status.replace('_', ' ')}</span>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
      </div>
      <div className="detail-card">
        <h3 className="detail-section-title">Details</h3>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-item-label">Description</div>
            <div className="detail-item-value">{component.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Assigned Team</div>
            <div className="detail-item-value">{component.assigned_team || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Rollout</div>
            <div className="detail-item-value">{component.rollout_percentage}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Test Coverage</div>
            <div className="detail-item-value">{component.test_coverage_percent !== null ? `${component.test_coverage_percent}%` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Lighthouse Score</div>
            <div className="detail-item-value">{component.lighthouse_score ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Quality Gates</div>
            <div className="detail-item-value">{component.quality_gates_passed} / {component.quality_gates_total} passed</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Original Bundle</div>
            <div className="detail-item-value">{component.original_bundle_size_kb ?? '-'} KB</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Target Bundle</div>
            <div className="detail-item-value">{component.target_bundle_size_kb ?? '-'} KB</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Current Bundle</div>
            <div className="detail-item-value">{component.current_bundle_size_kb ?? '-'} KB</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Created</div>
            <div className="detail-item-value">{new Date(component.created_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      <div className="detail-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="detail-section-title" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>Quality Gates</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowGateModal(true)}>+ Add Quality Gate</button>
        </div>
        <DataTable<QualityGateResponse>
          data={gates}
          columns={gateColumns}
          actions={(row) => (
            <button className="action-btn danger" onClick={() => handleDeleteGate(row)} title="Delete">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={component.name} readOnly />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value as ComponentUpdate['priority'] }))}
                >
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}
                >
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Team</label>
                <input
                  className="form-input"
                  value={editForm.assigned_team || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, assigned_team: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="form-input"
                  value={editForm.rollout_percentage ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, rollout_percentage: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Current Bundle Size (KB)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.current_bundle_size_kb ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, current_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="form-input"
                  value={editForm.lighthouse_score ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, lighthouse_score: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="form-input"
                  value={editForm.test_coverage_percent ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, test_coverage_percent: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showGateModal && (
        <div className="modal-overlay" onClick={() => setShowGateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Quality Gate</h2>
              <button className="modal-close" onClick={() => setShowGateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Gate Type</label>
                <select
                  className="form-select"
                  value={gateForm.gate_type}
                  onChange={(e) => setGateForm((f) => ({ ...f, gate_type: e.target.value as QualityGateCreate['gate_type'] }))}
                >
                  {GATE_TYPE_OPTIONS.map((g) => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Score</label>
                <input
                  type="number"
                  className="form-input"
                  value={gateForm.score}
                  onChange={(e) => setGateForm((f) => ({ ...f, score: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Threshold</label>
                <input
                  type="number"
                  className="form-input"
                  value={gateForm.threshold}
                  onChange={(e) => setGateForm((f) => ({ ...f, threshold: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <div className="form-checkbox-group">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    checked={gateForm.passed}
                    onChange={(e) => setGateForm((f) => ({ ...f, passed: e.target.checked }))}
                  />
                  <label className="form-label" style={{ marginBottom: 0 }}>Passed</label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={gateForm.notes || ''}
                  onChange={(e) => setGateForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowGateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateGate} disabled={saving}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}