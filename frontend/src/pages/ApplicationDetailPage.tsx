import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_test_results, list_waves, create_test_result, delete_test_result } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, TestResultResponse, TestResultCreate, WaveResponse, ApplicationStatus, TestType } from '../types';
import { APPLICATION_STATUS_OPTIONS, TEST_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [results, setResults] = useState<TestResultResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [testForm, setTestForm] = useState<TestResultCreate>({
    application_id: '', test_type: 'unit', tests_passed: 0, tests_failed: 0
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (id) loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const [appData, resultsData, wavesData] = await Promise.all([
        get_application(id!),
        list_test_results({ application_id: id, page_size: 100 }),
        list_waves({ page_size: 100 })
      ]);
      setApp(appData);
      setResults(resultsData.items);
      setWaves(wavesData.items);
      setTestForm(prev => ({ ...prev, application_id: id! }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEditModal = () => {
    if (!app) return;
    setEditForm({
      name: app.name, description: app.description, wave_id: app.wave_id, repository_url: app.repository_url,
      status: app.status, test_coverage: app.test_coverage, lighthouse_score: app.lighthouse_score,
      bundle_size_kb: app.bundle_size_kb, rollout_percent: app.rollout_percent,
      target_bundle_size_kb: app.target_bundle_size_kb, target_lighthouse_score: app.target_lighthouse_score
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!app) return;
    setSubmitting(true);
    try {
      const updated = await update_application(app.id, editForm);
      setApp(updated);
      setShowEditModal(false);
      setToast('Application updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateTest = async () => {
    setSubmitting(true);
    try {
      await create_test_result(testForm);
      setShowTestModal(false);
      setTestForm({ application_id: id!, test_type: 'unit', tests_passed: 0, tests_failed: 0 });
      setToast('Test result recorded');
      const resultsData = await list_test_results({ application_id: id, page_size: 100 });
      setResults(resultsData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteTest = async (result: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(result.id);
      setToast('Test result deleted');
      const resultsData = await list_test_results({ application_id: id, page_size: 100 });
      setResults(resultsData.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = {
      pending: 'pill-gray', migrating: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-green', rolled_back: 'pill-red'
    };
    return colors[status];
  };
  const getTestTypePill = (type: TestType) => {
    const colors: Record<TestType, string> = {
      unit: 'pill-blue', integration: 'pill-purple', e2e: 'pill-teal',
      visual: 'pill-pink', performance: 'pill-orange', accessibility: 'pill-green', security: 'pill-red'
    };
    return colors[type];
  };
  const getScoreClass = (score: number) => {
    if (score < 60) return 'red';
    if (score < 80) return 'yellow';
    return 'green';
  };
  const getProgressClass = (percent: number) => {
    if (percent < 33) return 'low';
    if (percent < 66) return 'medium';
    return 'high';
  };
  const testColumns: Column<TestResultResponse>[] = [
    { key: 'test_type', header: 'Type', render: (v) => <span className={`pill ${getTestTypePill(v as TestType)}`}>{v as string}</span> },
    { key: 'tests_passed', header: 'Passed' },
    { key: 'tests_failed', header: 'Failed' },
    { key: 'pass_rate', header: 'Pass Rate', render: (v) => (
      <span className="score-indicator">
        <span className={`score-dot ${getScoreClass(v as number)}`}></span>
        {(v as number)?.toFixed(1) || 0}%
      </span>
    )},
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v ? `${(v as number).toFixed(1)}%` : '-' },
    { key: 'run_date', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn danger" onClick={() => handleDeleteTest(row)}>🗑️</button>
      </div>
    )}
  ];
  if (loading) return <div className="loading">Loading application details...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!app) return <div className="empty-state"><p>Application not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{app.name}</h1>
          <div className="detail-meta">
            <span className={`pill ${getStatusPill(app.status)}`}>{app.status.replace('_', ' ')}</span>
            <span>Wave: {app.wave_name}</span>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Application</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-item-label">Description</div>
          <div className="detail-item-value">{app.description || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Repository</div>
          <div className="detail-item-value">{app.repository_url || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Test Coverage</div>
          <div className="detail-item-value">
            <span className="score-indicator">
              <span className={`score-dot ${getScoreClass(app.test_coverage || 0)}`}></span>
              {app.test_coverage?.toFixed(1) || 0}%
            </span>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Lighthouse Score</div>
          <div className="detail-item-value">
            <span className="score-indicator">
              <span className={`score-dot ${getScoreClass(app.lighthouse_score || 0)}`}></span>
              {app.lighthouse_score || 0} / {app.target_lighthouse_score}
            </span>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Bundle Size</div>
          <div className="detail-item-value">{app.bundle_size_kb || 0} KB / {app.target_bundle_size_kb} KB</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Rollout</div>
          <div className="detail-item-value">
            <div className="progress-bar" style={{ marginBottom: 4 }}>
              <div className={`progress-fill ${getProgressClass(app.rollout_percent || 0)}`} style={{ width: `${app.rollout_percent}%` }}></div>
            </div>
            {app.rollout_percent}%
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Test Results</span>
          <button className="btn btn-sm btn-primary" onClick={() => setShowTestModal(true)}>+ Add Test Result</button>
        </div>
        <div className="card-body">
          {results.length === 0 ? (
            <div className="empty-state">
              <p>No test results yet</p>
              <button className="btn btn-primary" onClick={() => setShowTestModal(true)}>Record First Test</button>
            </div>
          ) : (
            <DataTable data={results} columns={testColumns} />
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave_id || ''} onChange={e => setEditForm({ ...editForm, wave_id: e.target.value })}>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={editForm.repository_url || ''} onChange={e => setEditForm({ ...editForm, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.test_coverage ?? ''} onChange={e => setEditForm({ ...editForm, test_coverage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.lighthouse_score ?? ''} onChange={e => setEditForm({ ...editForm, lighthouse_score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bundle Size (KB)</label>
                <input type="number" className="form-input" min={0} value={editForm.bundle_size_kb ?? ''} onChange={e => setEditForm({ ...editForm, bundle_size_kb: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.rollout_percent ?? ''} onChange={e => setEditForm({ ...editForm, rollout_percent: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showTestModal && (
        <div className="modal-overlay" onClick={() => setShowTestModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Result</h2>
              <button className="modal-close" onClick={() => setShowTestModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={testForm.test_type} onChange={e => setTestForm({ ...testForm, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Tests Passed</label>
                <input type="number" className="form-input" min={0} value={testForm.tests_passed} onChange={e => setTestForm({ ...testForm, tests_passed: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Tests Failed</label>
                <input type="number" className="form-input" min={0} value={testForm.tests_failed} onChange={e => setTestForm({ ...testForm, tests_failed: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={testForm.coverage_percent ?? ''} onChange={e => setTestForm({ ...testForm, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" min={0} value={testForm.run_duration_seconds ?? ''} onChange={e => setTestForm({ ...testForm, run_duration_seconds: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={testForm.notes || ''} onChange={e => setTestForm({ ...testForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTestModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateTest} disabled={submitting}>{submitting ? 'Saving...' : 'Record'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}