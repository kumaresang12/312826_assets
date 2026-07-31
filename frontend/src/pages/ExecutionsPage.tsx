import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_executions, list_scenarios, create_execution, delete_execution } from '../api-client';
import type { ExecutionResponse, ExecutionListParams, ScenarioResponse, CreateExecutionInput, ExecutionStatus, LoadProfile } from '../types';
import { EXECUTION_STATUS_OPTIONS, LOAD_PROFILE_OPTIONS } from '../types';

function getStatusPill(status: string) {
  const map: Record<string, string> = {
    pending: 'pill-yellow',
    running: 'pill-blue',
    completed: 'pill-green',
    failed: 'pill-red',
    cancelled: 'pill-gray',
  };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
}

function getProfilePill(profile: string) {
  const map: Record<string, string> = { constant: 'pill-blue', step: 'pill-purple', spike: 'pill-orange' };
  return <span className={`pill ${map[profile] || 'pill-gray'}`}>{profile}</span>;
}

export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [scenarios, setScenarios] = useState<ScenarioResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({ status: (searchParams.get('status') as ExecutionStatus) || undefined });
  const [showCreate, setShowCreate] = useState(false);
  const [execForm, setExecForm] = useState<CreateExecutionInput>({
    scenario_id: '',
    name: '',
    virtual_users: 10,
    load_profile: 'constant',
    ramp_up_minutes: 0,
    duration_minutes: 5,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: ExecutionListParams) => {
    setLoading(true);
    try {
      const [execData, scenarioData] = await Promise.all([
        list_executions({ ...params, page, page_size: 20 }),
        list_scenarios({ status: 'validated', page_size: 100 }),
      ]);
      setExecutions(execData.items);
      setTotal(execData.total);
      setTotalPages(execData.total_pages);
      setScenarios(scenarioData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async () => {
    if (!execForm.scenario_id) return;
    setSubmitting(true);
    try {
      const exec = await create_execution(execForm);
      setShowCreate(false);
      setExecForm({ scenario_id: '', name: '', virtual_users: 10, load_profile: 'constant', ramp_up_minutes: 0, duration_minutes: 5 });
      setToast('Execution started');
      navigate(`/executions/${exec.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this execution?')) return;
    try {
      await delete_execution(id);
      setToast('Execution deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Executions</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Execution</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.scenario_id || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, scenario_id: e.target.value || undefined })); }}
        >
          <option value="">All Scenarios</option>
          {scenarios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: (e.target.value || undefined) as ExecutionStatus | undefined })); }}
        >
          <option value="">All Statuses</option>
          {EXECUTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>
        ) : executions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No executions found</div>
            <p>Start a new test execution</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreate(true)}>+ New Execution</button>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Scenario</th>
                    <th>Status</th>
                    <th>Virtual Users</th>
                    <th>Load Profile</th>
                    <th>Duration</th>
                    <th>Started</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {executions.map((e) => (
                    <tr key={e.id}>
                      <td>{e.name || '-'}</td>
                      <td>{e.scenario_name}</td>
                      <td>{getStatusPill(e.status)}</td>
                      <td>{e.virtual_users}</td>
                      <td>{getProfilePill(e.load_profile)}</td>
                      <td>{e.duration_minutes} min</td>
                      <td>{e.started_at ? new Date(e.started_at).toLocaleString() : '-'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/executions/${e.id}`)}>View</button>
                          {['completed', 'failed', 'cancelled'].includes(e.status) && (
                            <button className="btn btn-icon" onClick={() => handleDelete(e.id)} title="Delete">🗑️</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <div className="pagination-info">Showing {executions.length} of {total} executions</div>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">New Execution</h2>
            <div className="form-group">
              <label className="form-label">Scenario *</label>
              <select
                className="form-select"
                value={execForm.scenario_id}
                onChange={(e) => setExecForm((f) => ({ ...f, scenario_id: e.target.value }))}
              >
                <option value="">Select a scenario</option>
                {scenarios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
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
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !execForm.scenario_id}>
                {submitting ? 'Starting...' : 'Start Execution'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}