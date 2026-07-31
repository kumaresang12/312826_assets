import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_scenario, update_scenario, delete_scenario, validate_scenario, create_execution, list_scenarios } from '../api-client';
import type { ScenarioResponse, ValidationResult, UpdateScenarioInput, CreateExecutionInput, LoadProfile } from '../types';
import { LOAD_PROFILE_OPTIONS } from '../types';

function getTypePill(type: string) {
  const map: Record<string, string> = { jmeter: 'pill-purple', postman: 'pill-orange', har: 'pill-teal' };
  return <span className={`pill ${map[type] || 'pill-gray'}`}>{type}</span>;
}

function getStatusPill(status: string) {
  const map: Record<string, string> = { draft: 'pill-gray', validated: 'pill-green', invalid: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ScenarioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [scenario, setScenario] = useState<ScenarioResponse | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showExecution, setShowExecution] = useState(false);
  const [editForm, setEditForm] = useState<UpdateScenarioInput>({ name: '', description: '' });
  const [execForm, setExecForm] = useState<CreateExecutionInput>({
    scenario_id: id || '',
    name: '',
    virtual_users: 10,
    load_profile: 'constant',
    ramp_up_minutes: 0,
    duration_minutes: 5,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_scenario(id);
        setScenario(data);
        setEditForm({ name: data.name, description: data.description || '' });
        setExecForm((f) => ({ ...f, scenario_id: id }));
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
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleValidate = async () => {
    if (!id) return;
    setValidating(true);
    try {
      const result = await validate_scenario(id);
      setValidation(result);
      const updated = await get_scenario(id);
      setScenario(updated);
      setToast(result.valid ? 'Validation successful' : 'Validation failed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setValidating(false);
    }
  };

  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_scenario(id, editForm);
      setScenario(updated);
      setShowEdit(false);
      setToast('Scenario updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this scenario?')) return;
    try {
      await delete_scenario(id);
      setToast('Scenario deleted');
      navigate('/scenarios');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStartExecution = async () => {
    setSubmitting(true);
    try {
      const exec = await create_execution(execForm);
      setShowExecution(false);
      setToast('Execution started');
      navigate(`/executions/${exec.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!scenario) return null;

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{scenario.name}</h1>
          <p style={{ color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>{scenario.description || 'No description'}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/scenarios')}>← Back</button>
          <button className="btn btn-secondary" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-primary" onClick={handleValidate} disabled={validating}>
            {validating ? 'Validating...' : 'Validate'}
          </button>
          {scenario.status === 'validated' && (
            <button className="btn btn-primary" onClick={() => setShowExecution(true)}>Run Test</button>
          )}
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Type</div>
            <div className="detail-value">{getTypePill(scenario.type)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(scenario.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">File Name</div>
            <div className="detail-value">{scenario.file_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">File Size</div>
            <div className="detail-value">{formatFileSize(scenario.file_size)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Endpoints</div>
            <div className="detail-value">{scenario.endpoint_count ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Executions</div>
            <div className="detail-value">{scenario.execution_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(scenario.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(scenario.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {validation && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 className="section-title">Validation Results</h2>
          <div className={`validation-results ${validation.valid ? 'validation-success' : 'validation-error'}`}>
            <p><strong>{validation.valid ? '✓ Valid' : '✗ Invalid'}</strong> — {validation.endpoint_count} endpoint(s) detected</p>
            {validation.errors.length > 0 && (
              <ul style={{ marginTop: '0.5rem', marginLeft: '1.5rem' }}>
                {validation.errors.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            )}
          </div>
          {validation.endpoints.length > 0 && (
            <div className="endpoint-list" style={{ marginTop: '1rem' }}>
              <strong>Detected Endpoints:</strong>
              {validation.endpoints.map((ep, i) => (
                <div key={i} className="endpoint-item">
                  <span className="method-badge" style={{ color: ep.method === 'GET' ? 'var(--color-success)' : ep.method === 'POST' ? 'var(--color-warning)' : 'var(--color-primary)' }}>{ep.method}</span>
                  <span>{ep.url}</span>
                  {ep.name && <span style={{ color: 'var(--color-text-secondary)' }}>({ep.name})</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Scenario</h2>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={editForm.description}
                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showExecution && (
        <div className="modal-overlay" onClick={() => setShowExecution(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Start Execution</h2>
            <div className="form-group">
              <label className="form-label">Name (optional)</label>
              <input
                type="text"
                className="form-input"
                value={execForm.name}
                onChange={(e) => setExecForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Virtual Users *</label>
              <input
                type="number"
                className="form-input"
                min={1}
                max={1000}
                value={execForm.virtual_users}
                onChange={(e) => setExecForm((f) => ({ ...f, virtual_users: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Load Profile *</label>
              <select
                className="form-select"
                value={execForm.load_profile}
                onChange={(e) => setExecForm((f) => ({ ...f, load_profile: e.target.value as LoadProfile }))}
              >
                {LOAD_PROFILE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Ramp Up (minutes)</label>
              <input
                type="number"
                className="form-input"
                min={0}
                max={60}
                value={execForm.ramp_up_minutes}
                onChange={(e) => setExecForm((f) => ({ ...f, ramp_up_minutes: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (minutes) *</label>
              <input
                type="number"
                className="form-input"
                min={1}
                max={1440}
                value={execForm.duration_minutes}
                onChange={(e) => setExecForm((f) => ({ ...f, duration_minutes: Number(e.target.value) }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowExecution(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleStartExecution} disabled={submitting}>
                {submitting ? 'Starting...' : 'Start'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}