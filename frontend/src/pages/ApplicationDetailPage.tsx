import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_benchmarks, list_quality_gates, create_benchmark, create_quality_gate } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, BenchmarkResponse, QualityGateResponse, BenchmarkCreate, QualityGateCreate, ApplicationStatus, TestType, GateType, Decision } from '../types';
import { APPLICATION_STATUS_OPTIONS, TEST_TYPE_OPTIONS, GATE_TYPE_OPTIONS, DECISION_OPTIONS } from '../types';
const STATUS_PILL_CLASS: Record<ApplicationStatus, string> = {
  not_started: 'pill-gray',
  in_progress: 'pill-blue',
  dev_complete: 'pill-purple',
  cutover_ready: 'pill-orange',
  in_hypercare: 'pill-yellow',
  completed: 'pill-green',
};
const STATUS_LABELS: Record<ApplicationStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  dev_complete: 'Dev Complete',
  cutover_ready: 'Cutover Ready',
  in_hypercare: 'In Hypercare',
  completed: 'Completed',
};
const TEST_TYPE_PILL: Record<TestType, string> = { load: 'pill-blue', stress: 'pill-orange', endurance: 'pill-purple' };
const RESULT_PILL: Record<string, string> = { pass: 'pill-green', fail: 'pill-red', pending: 'pill-gray' };
const GATE_TYPE_LABELS: Record<GateType, string> = { wave_readiness: 'Wave Readiness', dev_completion: 'Dev Completion', pre_cutover: 'Pre-Cutover', hypercare_closure: 'Hypercare Closure', handover: 'Handover' };
const DECISION_PILL: Record<Decision, string> = { go: 'pill-green', no_go: 'pill-red', pending: 'pill-gray' };
const DECISION_LABELS: Record<Decision, string> = { go: 'GO', no_go: 'NO GO', pending: 'PENDING' };
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [benchmarks, setBenchmarks] = useState<BenchmarkResponse[]>([]);
  const [gates, setGates] = useState<QualityGateResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBenchmarkModal, setShowBenchmarkModal] = useState(false);
  const [showGateModal, setShowGateModal] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [benchmarkForm, setBenchmarkForm] = useState<BenchmarkCreate>({
    application_id: '',
    test_type: 'load',
    java_response_time_p95: 0,
    python_response_time_p95: 0,
    java_throughput: 0,
    python_throughput: 0,
    java_error_rate: 0,
    python_error_rate: 0,
  });
  const [gateForm, setGateForm] = useState<QualityGateCreate>({
    application_id: '',
    gate_type: 'wave_readiness',
    decision: 'pending',
  });
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [appData, bData, gData] = await Promise.all([
        get_application(id),
        list_benchmarks({ application_id: id, page_size: 50 }),
        list_quality_gates({ application_id: id, page_size: 50 }),
      ]);
      setApp(appData);
      setBenchmarks(bData.items);
      setGates(gData.items);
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
    if (!app) return;
    setEditForm({
      name: app.name,
      description: app.description,
      wave: app.wave,
      java_version: app.java_version,
      target_python_version: app.target_python_version,
      repository_url: app.repository_url,
      team_lead: app.team_lead,
      status: app.status,
      unit_test_coverage: app.unit_test_coverage,
      integration_test_coverage: app.integration_test_coverage,
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_application(id, editForm);
      setApp(updated);
      setShowEditModal(false);
      setToast('Application updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openBenchmarkModal = () => {
    if (!id) return;
    setBenchmarkForm({
      application_id: id,
      test_type: 'load',
      java_response_time_p95: 0,
      python_response_time_p95: 0,
      java_throughput: 0,
      python_throughput: 0,
      java_error_rate: 0,
      python_error_rate: 0,
    });
    setShowBenchmarkModal(true);
  };
  const handleBenchmarkSubmit = async () => {
    setSaving(true);
    try {
      const created = await create_benchmark(benchmarkForm);
      setBenchmarks((b) => [created, ...b]);
      setShowBenchmarkModal(false);
      setToast('Benchmark recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openGateModal = () => {
    if (!id) return;
    setGateForm({
      application_id: id,
      gate_type: 'wave_readiness',
      decision: 'pending',
    });
    setShowGateModal(true);
  };
  const handleGateSubmit = async () => {
    setSaving(true);
    try {
      const created = await create_quality_gate(gateForm);
      setGates((g) => [created, ...g]);
      setShowGateModal(false);
      setToast('Quality gate recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) {
    return <div className="loading">Loading application...</div>;
  }
  if (error || !app) {
    return (
      <div className="card">
        <p style={{ color: 'var(--danger)' }}>Error: {error || 'Application not found'}</p>
        <button className="btn btn-secondary" onClick={() => navigate('/applications')}>Back to Applications</button>
      </div>
    );
  }
  return (
    <div>
      <div className="back-btn" onClick={() => navigate('/applications')}>← Back to Applications</div>
      <div className="page-header">
        <h1 className="page-title">{app.name}</h1>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Application</button>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${STATUS_PILL_CLASS[app.status]}`}>{STATUS_LABELS[app.status]}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value">Wave {app.wave}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Java Version</div>
            <div className="detail-value">{app.java_version}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Python Version</div>
            <div className="detail-value">{app.target_python_version}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Team Lead</div>
            <div className="detail-value">{app.team_lead || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Repository</div>
            <div className="detail-value">{app.repository_url ? <a href={app.repository_url} target="_blank" rel="noopener noreferrer">{app.repository_url}</a> : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Unit Test Coverage</div>
            <div className="detail-value">
              {app.unit_test_coverage !== undefined && app.unit_test_coverage !== null ? (
                <><div className="progress-bar" style={{ width: '100px' }}><div className="progress-fill" style={{ width: `${app.unit_test_coverage}%` }} /></div><span className="progress-text">{app.unit_test_coverage.toFixed(1)}%</span></>
              ) : '-'}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Integration Test Coverage</div>
            <div className="detail-value">
              {app.integration_test_coverage !== undefined && app.integration_test_coverage !== null ? (
                <><div className="progress-bar" style={{ width: '100px' }}><div className="progress-fill" style={{ width: `${app.integration_test_coverage}%` }} /></div><span className="progress-text">{app.integration_test_coverage.toFixed(1)}%</span></>
              ) : '-'}
            </div>
          </div>
        </div>
        {app.description && (
          <div style={{ marginTop: '16px' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{app.description}</div>
          </div>
        )}
      </div>
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Benchmarks</h2>
          <button className="btn btn-sm btn-primary" onClick={openBenchmarkModal}>+ Add Benchmark</button>
        </div>
        <div className="card">
          {benchmarks.length === 0 ? (
            <div className="empty-state">No benchmarks recorded</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Test Type</th>
                  <th>Python P95</th>
                  <th>Variance</th>
                  <th>Throughput Ratio</th>
                  <th>Result</th>
                  <th>Executed</th>
                </tr>
              </thead>
              <tbody>
                {benchmarks.map((b) => (
                  <tr key={b.id}>
                    <td><span className={`pill ${TEST_TYPE_PILL[b.test_type]}`}>{b.test_type.toUpperCase()}</span></td>
                    <td>{b.python_response_time_p95.toFixed(1)}ms</td>
                    <td><span className={(b.response_time_variance || 0) <= 10 ? 'variance-ok' : 'variance-up'}>{(b.response_time_variance || 0).toFixed(1)}%</span></td>
                    <td><span className={(b.throughput_ratio || 0) >= 0.95 ? 'variance-ok' : 'variance-up'}>{((b.throughput_ratio || 0) * 100).toFixed(1)}%</span></td>
                    <td><span className={`pill ${RESULT_PILL[b.result]}`}>{b.result.toUpperCase()}</span></td>
                    <td>{new Date(b.executed_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Quality Gates</h2>
          <button className="btn btn-sm btn-primary" onClick={openGateModal}>+ Add Quality Gate</button>
        </div>
        <div className="card">
          {gates.length === 0 ? (
            <div className="empty-state">No quality gate decisions</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Gate Type</th>
                  <th>Decision</th>
                  <th>Decided By</th>
                  <th>Decided At</th>
                </tr>
              </thead>
              <tbody>
                {gates.map((g) => (
                  <tr key={g.id}>
                    <td>{GATE_TYPE_LABELS[g.gate_type]}</td>
                    <td><span className={`pill ${DECISION_PILL[g.decision]}`}>{DECISION_LABELS[g.decision]}</span></td>
                    <td>{g.decided_by || '-'}</td>
                    <td>{new Date(g.decided_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-control" value={editForm.wave || 1} onChange={(e) => setEditForm({ ...editForm, wave: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5].map((w) => <option key={w} value={w}>Wave {w}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={editForm.status || 'not_started'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ApplicationStatus })}>
                    {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Java Version</label>
                  <input className="form-control" value={editForm.java_version || ''} onChange={(e) => setEditForm({ ...editForm, java_version: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Python Version</label>
                  <input className="form-control" value={editForm.target_python_version || ''} onChange={(e) => setEditForm({ ...editForm, target_python_version: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-control" value={editForm.repository_url || ''} onChange={(e) => setEditForm({ ...editForm, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Team Lead</label>
                <input className="form-control" value={editForm.team_lead || ''} onChange={(e) => setEditForm({ ...editForm, team_lead: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Unit Test Coverage (%)</label>
                  <input type="number" min="0" max="100" className="form-control" value={editForm.unit_test_coverage ?? ''} onChange={(e) => setEditForm({ ...editForm, unit_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Integration Test Coverage (%)</label>
                  <input type="number" min="0" max="100" className="form-control" value={editForm.integration_test_coverage ?? ''} onChange={(e) => setEditForm({ ...editForm, integration_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showBenchmarkModal && (
        <div className="modal-overlay" onClick={() => setShowBenchmarkModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Benchmark</h2>
              <button className="modal-close" onClick={() => setShowBenchmarkModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-control" value={benchmarkForm.test_type} onChange={(e) => setBenchmarkForm({ ...benchmarkForm, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Java P95 (ms)</label>
                  <input type="number" min="0" step="0.1" className="form-control" value={benchmarkForm.java_response_time_p95} onChange={(e) => setBenchmarkForm({ ...benchmarkForm, java_response_time_p95: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Python P95 (ms)</label>
                  <input type="number" min="0" step="0.1" className="form-control" value={benchmarkForm.python_response_time_p95} onChange={(e) => setBenchmarkForm({ ...benchmarkForm, python_response_time_p95: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Java Throughput (req/s)</label>
                  <input type="number" min="0" step="0.1" className="form-control" value={benchmarkForm.java_throughput} onChange={(e) => setBenchmarkForm({ ...benchmarkForm, java_throughput: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Python Throughput (req/s)</label>
                  <input type="number" min="0" step="0.1" className="form-control" value={benchmarkForm.python_throughput} onChange={(e) => setBenchmarkForm({ ...benchmarkForm, python_throughput: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Java Error Rate (%)</label>
                  <input type="number" min="0" max="100" step="0.01" className="form-control" value={benchmarkForm.java_error_rate} onChange={(e) => setBenchmarkForm({ ...benchmarkForm, java_error_rate: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Python Error Rate (%)</label>
                  <input type="number" min="0" max="100" step="0.01" className="form-control" value={benchmarkForm.python_error_rate} onChange={(e) => setBenchmarkForm({ ...benchmarkForm, python_error_rate: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-control" value={benchmarkForm.notes || ''} onChange={(e) => setBenchmarkForm({ ...benchmarkForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBenchmarkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBenchmarkSubmit} disabled={saving}>{saving ? 'Saving...' : 'Record'}</button>
            </div>
          </div>
        </div>
      )}
      {showGateModal && (
        <div className="modal-overlay" onClick={() => setShowGateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Quality Gate</h2>
              <button className="modal-close" onClick={() => setShowGateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Gate Type</label>
                  <select className="form-control" value={gateForm.gate_type} onChange={(e) => setGateForm({ ...gateForm, gate_type: e.target.value as GateType })}>
                    {GATE_TYPE_OPTIONS.map((g) => <option key={g} value={g}>{GATE_TYPE_LABELS[g]}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Decision</label>
                  <select className="form-control" value={gateForm.decision} onChange={(e) => setGateForm({ ...gateForm, decision: e.target.value as Decision })}>
                    {DECISION_OPTIONS.map((d) => <option key={d} value={d}>{DECISION_LABELS[d]}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Decided By</label>
                <input className="form-control" value={gateForm.decided_by || ''} onChange={(e) => setGateForm({ ...gateForm, decided_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Evidence Summary</label>
                <textarea className="form-control" value={gateForm.evidence_summary || ''} onChange={(e) => setGateForm({ ...gateForm, evidence_summary: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Blockers</label>
                <textarea className="form-control" value={gateForm.blockers || ''} onChange={(e) => setGateForm({ ...gateForm, blockers: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowGateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleGateSubmit} disabled={saving}>{saving ? 'Saving...' : 'Record'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}