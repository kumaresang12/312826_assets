import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_component, update_component, list_test_runs, list_quality_metrics, create_test_run, create_quality_metric, delete_test_run, delete_quality_metric } from '../api-client';
import type { ComponentResponse, ComponentUpdate, TestRunResponse, QualityMetricResponse, TestRunCreate, QualityMetricCreate, Status, Wave, Priority, TestType, MetricType } from '../types';
import { STATUS_OPTIONS, WAVE_OPTIONS, PRIORITY_OPTIONS, TEST_TYPE_OPTIONS, METRIC_TYPE_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [testRuns, setTestRuns] = useState<TestRunResponse[]>([]);
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [testRunModal, setTestRunModal] = useState(false);
  const [metricModal, setMetricModal] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [testRunForm, setTestRunForm] = useState<TestRunCreate>({
    component_id: id || '',
    test_type: 'unit',
    total_tests: 0,
    passed_tests: 0,
    failed_tests: 0
  });
  const [metricForm, setMetricForm] = useState<QualityMetricCreate>({
    component_id: id || '',
    metric_type: 'lighthouse',
    score: 0
  });
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [comp, runs, mets] = await Promise.all([
          get_component(id),
          list_test_runs({ component_id: id }),
          list_quality_metrics({ component_id: id })
        ]);
        setComponent(comp);
        setTestRuns(runs.items);
        setMetrics(mets.items);
      } catch (e) {
        setToast((e as Error).message);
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
      description: component.description || undefined,
      wave: component.wave,
      status: component.status,
      story_points: component.story_points,
      priority: component.priority,
      assignee: component.assignee || undefined,
      angular_path: component.angular_path || undefined,
      react_path: component.react_path || undefined,
      rollout_percentage: component.rollout_percentage
    });
    setEditModal(true);
  };
  const handleUpdateComponent = async () => {
    if (!id) return;
    try {
      const updated = await update_component(id, editForm);
      setComponent(updated);
      setEditModal(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateTestRun = async () => {
    try {
      const created = await create_test_run(testRunForm);
      setTestRuns(prev => [...prev, created]);
      setTestRunModal(false);
      setTestRunForm({ component_id: id || '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0 });
      setToast('Test run created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateMetric = async () => {
    try {
      const created = await create_quality_metric(metricForm);
      setMetrics(prev => [...prev, created]);
      setMetricModal(false);
      setMetricForm({ component_id: id || '', metric_type: 'lighthouse', score: 0 });
      setToast('Quality metric created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDeleteTestRun = async (runId: string) => {
    if (!window.confirm('Delete this test run?')) return;
    try {
      await delete_test_run(runId);
      setTestRuns(prev => prev.filter(r => r.id !== runId));
      setToast('Test run deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDeleteMetric = async (metricId: string) => {
    if (!window.confirm('Delete this quality metric?')) return;
    try {
      await delete_quality_metric(metricId);
      setMetrics(prev => prev.filter(m => m.id !== metricId));
      setToast('Quality metric deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const testRunColumns: Column<TestRunResponse>[] = [
    { key: 'test_type', header: 'Type' },
    { key: 'result', header: 'Result', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'coverage_percentage', header: 'Coverage', render: v => v !== null ? `${v}%` : '-' },
    { key: 'executed_at', header: 'Executed', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  const metricColumns: Column<QualityMetricResponse>[] = [
    { key: 'metric_type', header: 'Type' },
    { key: 'score', header: 'Score', render: v => <span className={`score-badge ${getScoreClass(Number(v))}`}>{Number(v).toFixed(1)}</span> },
    { key: 'target_score', header: 'Target', render: v => v !== null ? String(v) : '-' },
    { key: 'meets_target', header: 'Meets Target', render: v => v === true ? <span className="check-icon">✓</span> : v === false ? <span className="x-icon">✗</span> : <span className="dash-icon">-</span> },
    { key: 'bundle_size_kb', header: 'Bundle (KB)', render: v => v !== null ? String(v) : '-' },
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  if (loading) return <div className="loading">Loading component...</div>;
  if (!component) return <div className="empty-state">Component not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/components')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{component.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditModal}>Edit Component</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-label">Wave</div>
          <div className="detail-value"><span className={`pill pill-${component.wave}`}>{component.wave.replace('_', ' ')}</span></div>
        </div>
        <div className="detail-card">
          <div className="detail-label">Status</div>
          <div className="detail-value"><span className={`pill pill-${component.status}`}>{component.status.replace('_', ' ')}</span></div>
        </div>
        <div className="detail-card">
          <div className="detail-label">Priority</div>
          <div className="detail-value"><span className={`pill pill-${component.priority}`}>{component.priority}</span></div>
        </div>
        <div className="detail-card">
          <div className="detail-label">Story Points</div>
          <div className="detail-value">{component.story_points}</div>
        </div>
        <div className="detail-card">
          <div className="detail-label">Assignee</div>
          <div className="detail-value">{component.assignee || '-'}</div>
        </div>
        <div className="detail-card">
          <div className="detail-label">Rollout</div>
          <div className="detail-value">
            <div className="progress-container">
              <div className="progress-bar" style={{ width: '100px' }}>
                <div className="progress-fill" style={{ width: `${component.rollout_percentage}%` }} />
              </div>
              <span>{component.rollout_percentage}%</span>
            </div>
          </div>
        </div>
      </div>
      {component.description && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="detail-label">Description</div>
          <div className="detail-value">{component.description}</div>
        </div>
      )}
      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-label">Angular Path</div>
          <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{component.angular_path || '-'}</div>
        </div>
        <div className="detail-card">
          <div className="detail-label">React Path</div>
          <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{component.react_path || '-'}</div>
        </div>
      </div>
      <div className="section-title">
        <span>Test Runs</span>
        <button className="btn btn-primary btn-sm" onClick={() => setTestRunModal(true)}>+ Add Test Run</button>
      </div>
      <DataTable
        data={testRuns}
        columns={testRunColumns}
        emptyMessage="No test runs recorded for this component"
        actions={(row) => (
          <button className="icon-btn danger" onClick={() => handleDeleteTestRun(row.id)} title="Delete">🗑️</button>
        )}
      />
      <div className="section-title">
        <span>Quality Metrics</span>
        <button className="btn btn-primary btn-sm" onClick={() => setMetricModal(true)}>+ Add Metric</button>
      </div>
      <DataTable
        data={metrics}
        columns={metricColumns}
        emptyMessage="No quality metrics recorded for this component"
        actions={(row) => (
          <button className="icon-btn danger" onClick={() => handleDeleteMetric(row.id)} title="Delete">🗑️</button>
        )}
      />
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="icon-btn" onClick={() => setEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave} onChange={e => setEditForm({ ...editForm, wave: e.target.value as Wave })}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value as Status })}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Story Points</label>
                <input type="number" className="form-input" min="1" max="100" value={editForm.story_points || ''} onChange={e => setEditForm({ ...editForm, story_points: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm({ ...editForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input type="range" className="range-input" min="0" max="100" value={editForm.rollout_percentage || 0} onChange={e => setEditForm({ ...editForm, rollout_percentage: Number(e.target.value) })} />
                <div className="range-value">{editForm.rollout_percentage || 0}%</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateComponent}>Update</button>
            </div>
          </div>
        </div>
      )}
      {testRunModal && (
        <div className="modal-overlay" onClick={() => setTestRunModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Test Run</h2>
              <button className="icon-btn" onClick={() => setTestRunModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={testRunForm.test_type} onChange={e => setTestRunForm({ ...testRunForm, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Total Tests</label>
                <input type="number" className="form-input" min="0" value={testRunForm.total_tests} onChange={e => setTestRunForm({ ...testRunForm, total_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Passed Tests</label>
                <input type="number" className="form-input" min="0" value={testRunForm.passed_tests} onChange={e => setTestRunForm({ ...testRunForm, passed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Failed Tests</label>
                <input type="number" className="form-input" min="0" value={testRunForm.failed_tests} onChange={e => setTestRunForm({ ...testRunForm, failed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Skipped Tests</label>
                <input type="number" className="form-input" min="0" value={testRunForm.skipped_tests || ''} onChange={e => setTestRunForm({ ...testRunForm, skipped_tests: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={testRunForm.coverage_percentage || ''} onChange={e => setTestRunForm({ ...testRunForm, coverage_percentage: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" min="0" value={testRunForm.duration_seconds || ''} onChange={e => setTestRunForm({ ...testRunForm, duration_seconds: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Log</label>
                <textarea className="form-textarea" value={testRunForm.error_log || ''} onChange={e => setTestRunForm({ ...testRunForm, error_log: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setTestRunModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateTestRun}>Create</button>
            </div>
          </div>
        </div>
      )}
      {metricModal && (
        <div className="modal-overlay" onClick={() => setMetricModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Quality Metric</h2>
              <button className="icon-btn" onClick={() => setMetricModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Metric Type</label>
                <select className="form-select" value={metricForm.metric_type} onChange={e => setMetricForm({ ...metricForm, metric_type: e.target.value as MetricType })}>
                  {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Score</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={metricForm.score} onChange={e => setMetricForm({ ...metricForm, score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Score</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={metricForm.target_score || ''} onChange={e => setMetricForm({ ...metricForm, target_score: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bundle Size (KB)</label>
                <input type="number" className="form-input" min="0" value={metricForm.bundle_size_kb || ''} onChange={e => setMetricForm({ ...metricForm, bundle_size_kb: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Time to Interactive (ms)</label>
                <input type="number" className="form-input" min="0" value={metricForm.time_to_interactive_ms || ''} onChange={e => setMetricForm({ ...metricForm, time_to_interactive_ms: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Accessibility Violations</label>
                <input type="number" className="form-input" min="0" value={metricForm.accessibility_violations || ''} onChange={e => setMetricForm({ ...metricForm, accessibility_violations: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={metricForm.notes || ''} onChange={e => setMetricForm({ ...metricForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setMetricModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateMetric}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
function getScoreClass(score: number): string {
  if (score >= 80) return 'score-high';
  if (score >= 60) return 'score-medium';
  return 'score-low';
}