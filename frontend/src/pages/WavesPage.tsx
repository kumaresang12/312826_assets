import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave, list_validations, create_validation, delete_validation } from '../api-client';
import { WAVE_STATUS_OPTIONS, WAVE_TYPE_OPTIONS, VALIDATION_TYPE_OPTIONS } from '../types';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveStatus, WaveType, ValidationResponse, ValidationCreate, ValidationType, WaveListParams } from '../types';
const waveStatusPillClass = (s: WaveStatus) => {
  switch (s) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
};
const waveTypePillClass = (t: WaveType) => {
  switch (t) {
    case 'foundation': return 'pill pill-purple';
    case 'core_layer': return 'pill pill-blue';
    case 'business_logic': return 'pill pill-teal';
    case 'integrations': return 'pill pill-orange';
    case 'hardening': return 'pill pill-green';
    default: return 'pill pill-gray';
  }
};
interface WavesPageProps {
  projectId: string;
}
export default function WavesPage({ projectId }: WavesPageProps) {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({});
  const [expandedWave, setExpandedWave] = useState<string | null>(null);
  const [validations, setValidations] = useState<Record<string, ValidationResponse[]>>({});
  const [loadingValidations, setLoadingValidations] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [validationWaveId, setValidationWaveId] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<WaveCreate>({
    name: '',
    wave_type: 'foundation',
    sequence_order: 1,
    description: '',
    planned_start_date: '',
    planned_end_date: '',
  });
  const [editForm, setEditForm] = useState<WaveUpdate>({
    name: '',
    description: '',
    status: 'pending',
    planned_start_date: '',
    planned_end_date: '',
    actual_start_date: '',
    actual_end_date: '',
    notes: '',
  });
  const [validationForm, setValidationForm] = useState<ValidationCreate>({
    validation_type: 'test_coverage',
    score: 0,
    target_score: 80,
    details: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const loadWaves = async () => {
    setLoading(true);
    try {
      const res = await list_waves(projectId, filters);
      setWaves(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadWaves();
  }, [projectId, filters.status]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadValidationsForWave = async (waveId: string) => {
    setLoadingValidations(waveId);
    try {
      const res = await list_validations(waveId);
      setValidations((prev) => ({ ...prev, [waveId]: res.items }));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoadingValidations(null);
    }
  };
  const toggleExpand = (waveId: string) => {
    if (expandedWave === waveId) {
      setExpandedWave(null);
    } else {
      setExpandedWave(waveId);
      if (!validations[waveId]) {
        loadValidationsForWave(waveId);
      }
    }
  };
  const handleCreateWave = async () => {
    setSubmitting(true);
    try {
      const newWave = await create_wave(projectId, {
        ...createForm,
        description: createForm.description || undefined,
        planned_start_date: createForm.planned_start_date || undefined,
        planned_end_date: createForm.planned_end_date || undefined,
      });
      setWaves((prev) => [...prev, newWave].sort((a, b) => a.sequence_order - b.sequence_order));
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        wave_type: 'foundation',
        sequence_order: waves.length + 1,
        description: '',
        planned_start_date: '',
        planned_end_date: '',
      });
      setToast('Wave created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEditWave = (wave: WaveResponse) => {
    setEditingWave(wave);
    setEditForm({
      name: wave.name,
      description: wave.description || '',
      status: wave.status,
      planned_start_date: wave.planned_start_date || '',
      planned_end_date: wave.planned_end_date || '',
      actual_start_date: wave.actual_start_date || '',
      actual_end_date: wave.actual_end_date || '',
      notes: wave.notes || '',
    });
    setShowEditModal(true);
  };
  const handleUpdateWave = async () => {
    if (!editingWave) return;
    setSubmitting(true);
    try {
      const updated = await update_wave(editingWave.id, {
        ...editForm,
        description: editForm.description || undefined,
        planned_start_date: editForm.planned_start_date || undefined,
        planned_end_date: editForm.planned_end_date || undefined,
        actual_start_date: editForm.actual_start_date || undefined,
        actual_end_date: editForm.actual_end_date || undefined,
        notes: editForm.notes || undefined,
      });
      setWaves((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
      setShowEditModal(false);
      setEditingWave(null);
      setToast('Wave updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteWave = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"? This action cannot be undone.`)) return;
    try {
      await delete_wave(wave.id);
      setWaves((prev) => prev.filter((w) => w.id !== wave.id));
      setToast('Wave deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openValidationModal = (waveId: string) => {
    setValidationWaveId(waveId);
    setValidationForm({
      validation_type: 'test_coverage',
      score: 0,
      target_score: 80,
      details: '',
    });
    setShowValidationModal(true);
  };
  const handleCreateValidation = async () => {
    if (!validationWaveId) return;
    setSubmitting(true);
    try {
      const newValidation = await create_validation(validationWaveId, {
        ...validationForm,
        target_score: validationForm.target_score || undefined,
        details: validationForm.details || undefined,
      });
      setValidations((prev) => ({
        ...prev,
        [validationWaveId]: [...(prev[validationWaveId] || []), newValidation],
      }));
      setShowValidationModal(false);
      setValidationWaveId(null);
      setToast('Validation recorded successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteValidation = async (validationId: string, waveId: string) => {
    if (!window.confirm('Delete this validation record?')) return;
    try {
      await delete_validation(validationId);
      setValidations((prev) => ({
        ...prev,
        [waveId]: (prev[waveId] || []).filter((v) => v.id !== validationId),
      }));
      setToast('Validation deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading waves...
      </div>
    );
  }
  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Migration Waves</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>+ Add Wave</button>
      </div>
      <div className="filters" style={{ marginBottom: '1rem' }}>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ status: e.target.value as WaveStatus || undefined })}
        >
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {waves.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No waves configured. Click +Add Wave to begin planning migration.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th style={{ width: 40 }}></th>
                <th>#</th>
                <th>Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Planned Start</th>
                <th>Planned End</th>
                <th>Validation</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {waves.map((wave) => (
                <>
                  <tr key={wave.id} className="expandable-row" onClick={() => toggleExpand(wave.id)}>
                    <td>
                      <span className={`expand-icon ${expandedWave === wave.id ? 'expanded' : ''}`}>▶</span>
                    </td>
                    <td>{wave.sequence_order}</td>
                    <td>{wave.name}</td>
                    <td><span className={waveTypePillClass(wave.wave_type)}>{wave.wave_type.replace('_', ' ')}</span></td>
                    <td><span className={waveStatusPillClass(wave.status)}>{wave.status.replace('_', ' ')}</span></td>
                    <td>{wave.planned_start_date || '—'}</td>
                    <td>{wave.planned_end_date || '—'}</td>
                    <td>
                      {wave.validation_passed ? (
                        <span className="check-icon">✓ Passed</span>
                      ) : (
                        <span className="x-icon">✗ Not Passed</span>
                      )}
                    </td>
                    <td>
                      <div className="actions" onClick={(e) => e.stopPropagation()}>
                        <button className="icon-btn" onClick={() => handleEditWave(wave)} title="Edit">
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button className="icon-btn danger" onClick={() => handleDeleteWave(wave)} title="Delete">
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedWave === wave.id && (
                    <tr key={`${wave.id}-expanded`}>
                      <td colSpan={9} style={{ padding: 0 }}>
                        <div className="nested-content">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                            <strong>Validations</strong>
                            <button className="btn btn-sm btn-secondary" onClick={() => openValidationModal(wave.id)}>+ Record Validation</button>
                          </div>
                          {loadingValidations === wave.id ? (
                            <div className="loading" style={{ padding: '1rem' }}>
                              <div className="spinner"></div>
                              Loading validations...
                            </div>
                          ) : (validations[wave.id] || []).length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No validations recorded yet.</p>
                          ) : (
                            <div className="validation-list">
                              {(validations[wave.id] || []).map((v) => (
                                <div key={v.id} className="validation-item">
                                  <div className="validation-info">
                                    <span className="pill pill-blue">{v.validation_type.replace('_', ' ')}</span>
                                    <span>Score: <strong>{v.score}</strong> / {v.target_score}</span>
                                    {v.passed ? (
                                      <span className="check-icon">✓</span>
                                    ) : (
                                      <span className="x-icon">✗</span>
                                    )}
                                  </div>
                                  <div className="actions">
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginRight: '0.5rem' }}>
                                      {new Date(v.created_at).toLocaleDateString()}
                                    </span>
                                    <button className="icon-btn danger" onClick={() => handleDeleteValidation(v.id, wave.id)} title="Delete">
                                      <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                      </svg>
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Wave</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Wave Type <span className="required">*</span></label>
                <select
                  className="form-select"
                  value={createForm.wave_type}
                  onChange={(e) => setCreateForm({ ...createForm, wave_type: e.target.value as WaveType })}
                >
                  {WAVE_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Sequence Order <span className="required">*</span></label>
                <input
                  type="number"
                  className="form-input"
                  min={1}
                  max={10}
                  value={createForm.sequence_order}
                  onChange={(e) => setCreateForm({ ...createForm, sequence_order: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Planned Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.planned_start_date}
                  onChange={(e) => setCreateForm({ ...createForm, planned_start_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Planned End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.planned_end_date}
                  onChange={(e) => setCreateForm({ ...createForm, planned_end_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateWave} disabled={submitting || !createForm.name}>
                {submitting ? 'Creating...' : 'Create Wave'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingWave && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Wave</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as WaveStatus })}
                >
                  {WAVE_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Planned Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.planned_start_date}
                  onChange={(e) => setEditForm({ ...editForm, planned_start_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Planned End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.planned_end_date}
                  onChange={(e) => setEditForm({ ...editForm, planned_end_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.actual_start_date}
                  onChange={(e) => setEditForm({ ...editForm, actual_start_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Actual End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.actual_end_date}
                  onChange={(e) => setEditForm({ ...editForm, actual_end_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateWave} disabled={submitting || !editForm.name}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showValidationModal && (
        <div className="modal-overlay" onClick={() => setShowValidationModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Validation</h2>
              <button className="modal-close" onClick={() => setShowValidationModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Validation Type <span className="required">*</span></label>
                <select
                  className="form-select"
                  value={validationForm.validation_type}
                  onChange={(e) => {
                    const type = e.target.value as ValidationType;
                    let target = 80;
                    if (type === 'pylint_score') target = 8;
                    if (type === 'type_hints') target = 90;
                    if (type === 'performance') target = 95;
                    setValidationForm({ ...validationForm, validation_type: type, target_score: target });
                  }}
                >
                  {VALIDATION_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Score <span className="required">*</span></label>
                <input
                  type="number"
                  className="form-input"
                  min={0}
                  max={100}
                  step={0.1}
                  value={validationForm.score}
                  onChange={(e) => setValidationForm({ ...validationForm, score: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Score <span className="required">*</span></label>
                <input
                  type="number"
                  className="form-input"
                  min={0}
                  max={100}
                  step={0.1}
                  value={validationForm.target_score}
                  onChange={(e) => setValidationForm({ ...validationForm, target_score: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Details</label>
                <textarea
                  className="form-textarea"
                  value={validationForm.details}
                  onChange={(e) => setValidationForm({ ...validationForm, details: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowValidationModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateValidation} disabled={submitting}>
                {submitting ? 'Recording...' : 'Record Validation'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}