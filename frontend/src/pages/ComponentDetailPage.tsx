import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_test_runs, list_quality_metrics, create_test_run, create_quality_metric } from '../api-client';
import type { Component, ComponentUpdate, TestRun, QualityMetric, TestRunCreate, QualityMetricCreate } from '../types';
import { STATUS_OPTIONS, PHASE_OPTIONS, COMPLEXITY_OPTIONS, TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS, METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: string) => {
  switch (s) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': case 'running': return 'pill pill-blue';
    case 'migrated': return 'pill pill-yellow';
    case 'verified': case 'passed': return 'pill pill-green';
    case 'failed': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
};
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<Component | null>(null);
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [metrics, setMetrics] = useState<QualityMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTestRunModal, setShowTestRunModal] = useState(false);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [testRunForm, setTestRunForm] = useState<TestRunCreate>({
    component_id: id || '',
    test_type: 'unit',
    status: 'pending',
    run_date: new Date().toISOString().slice(0, 16),
  });
  const [metricForm, setMetricForm] = useState<QualityMetricCreate>({
    component_id: id || '',
    metric_type: 'lighthouse',
    value: 0,
    unit: 'score',
    recorded_at: new Date().toISOString().slice(0, 16),
  });
  useEffect(() => {
    if (!id) return;
    const loadData = async () => {
      setLoading(true);
      try {
        const [comp, runs, mets] = await Promise.all([
          get_component(id),
          list_test_runs({ component_id: id }),
          list_quality_metrics({ component_id: id }),
        ]);
        setComponent(comp);
        setTestRuns(runs.items);
        setMetrics(mets.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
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
      name: component.name,
      description: component.description || undefined,
      react_path: component.react_path || undefined,
      status: component.status,
      phase: component.phase,
      complexity: component.complexity,
      estimated_hours: component.estimated_hours ?? undefined,
      actual_hours: component.actual_hours ?? undefined,
      assignee: component.assignee || undefined,
      notes: component.notes || undefined,
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, editForm);
      setComponent(updated);
      setShowEditModal(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleTestRunSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_test_run({ ...testRunForm, run_date: new Date(testRunForm.run_date).toISOString() });
      setTestRuns((prev) => [created, ...prev]);
      setShowTestRunModal(false);
      setToast('Test run created');
      setTestRunForm({ component_id: id || '', test_type: 'unit', status: 'pending', run_date: new Date().toISOString().slice(0, 16) });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleMetricSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_quality_metric({ ...metricForm, recorded_at: new Date(metricForm.recorded_at).toISOString() });
      setMetrics((prev) => [created, ...prev]);
      setShowMetricModal(false);
      setToast('Metric created');
      setMetricForm({ component_id: id || '', metric_type: 'lighthouse', value: 0, unit: 'score', recorded_at: new Date().toISOString().slice(0, 16) });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const testRunColumns: Column<TestRun>[] = [
    { key: 'test_type', header: 'Type', render: (v) => <span className="pill pill-gray">{v}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={statusPillClass(v as string)}>{v}</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'run_date', header: 'Run Date', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const metricColumns: Column<QualityMetric>[] = [
    { key: 'metric_type', header: 'Type', render: (v) => <span className="pill pill-gray">{v}</span> },
    { key: 'value', header: 'Value' },
    { key: 'target_value', header: 'Target', render: (v) => v ?? '-' },
    { key: 'unit', header: 'Unit' },
    { key: 'passes_threshold', header: 'Passes', render: (v) => v === true ? <span className="check-icon">✓</span> : v === false ? <span className="x-icon">✗</span> : <span className="dash-icon">—</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  if (loading) return <div className="loading">Loading component...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!component) return <div className="card">Component not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{component.name}</h1>
          <div className="detail-meta">
            <span className={statusPillClass(component.status)}>{component.status}</span>
            <span className="pill pill-gray">{component.phase.replace('_', ' ')}</span>
            <span className={statusPillClass(component.complexity === 'high' ? 'failed' : component.complexity === 'medium' ? 'migrated' : 'verified')}>{component.complexity}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Component Details</h3>
          <div className="detail-row"><span className="detail-label">Angular Path</span><span className="detail-value">{component.angular_path}</span></div>
          <div className="detail-row"><span className="detail-label">React Path</span><span className="detail-value">{component.react_path || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Assignee</span><span className="detail-value">{component.assignee || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Estimated Hours</span><span className="detail-value">{component.estimated_hours ?? '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Actual Hours</span><span className="detail-value">{component.actual_hours ?? '-'}</span></div>
        </div>
        <div className="detail-card">
          <h3>Additional Info</h3>
          <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{component.description || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{component.notes || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(component.created_at).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(component.updated_at).toLocaleDateString()}</span></div>
        </div>
      </div>
      <div className="section-header">
        <h2 className="section-title">Test Runs</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowTestRunModal(true)}>+ Add Test Run</button>
      </div>
      <div className="table-container">
        <DataTable data={testRuns} columns={testRunColumns} keyExtractor={(row) => row.id} />
      </div>
      <div className="section-header">
        <h2 className="section-title">Quality Metrics</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowMetricModal(true)}>+ Add Metric</button>
      </div>
      <div className="table-container">
        <DataTable data={metrics} columns={metricColumns} keyExtractor={(row) => row.id} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={editForm.react_path || ''} onChange={(e) => setEditForm((f) => ({ ...f, react_path: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}>
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phase</label>
                    <select className="form-select" value={editForm.phase || ''} onChange={(e) => setEditForm((f) => ({ ...f, phase: e.target.value as ComponentUpdate['phase'] }))}>
                      {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Complexity</label>
                    <select className="form-select" value={editForm.complexity || ''} onChange={(e) => setEditForm((f) => ({ ...f, complexity: e.target.value as ComponentUpdate['complexity'] }))}>
                      {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input type="number" className="form-input" min="0" step="0.5" value={editForm.estimated_hours || ''} onChange={(e) => setEditForm((f) => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input type="number" className="form-input" min="0" step="0.5" value={editForm.actual_hours || ''} onChange={(e) => setEditForm((f) => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input type="text" className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm((f) => ({ ...f, assignee: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showTestRunModal && (
        <div className="modal-overlay" onClick={() => setShowTestRunModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Run</h2>
              <button className="modal-close" onClick={() => setShowTestRunModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleTestRunSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Test Type <span className="required">*</span></label>
                    <select className="form-select" required value={testRunForm.test_type} onChange={(e) => setTestRunForm((f) => ({ ...f, test_type: e.target.value as TestRunCreate['test_type'] }))}>
                      {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" required value={testRunForm.status} onChange={(e) => setTestRunForm((f) => ({ ...f, status: e.target.value as TestRunCreate['status'] }))}>
                      {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Total Tests</label>
                    <input type="number" className="form-input" min="0" value={testRunForm.total_tests || ''} onChange={(e) => setTestRunForm((f) => ({ ...f, total_tests: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Passed Tests</label>
                    <input type="number" className="form-input" min="0" value={testRunForm.passed_tests || ''} onChange={(e) => setTestRunForm((f) => ({ ...f, passed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Failed Tests</label>
                    <input type="number" className="form-input" min="0" value={testRunForm.failed_tests || ''} onChange={(e) => setTestRunForm((f) => ({ ...f, failed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Coverage %</label>
                    <input type="number" className="form-input" min="0" max="100" step="0.1" value={testRunForm.coverage_percent || ''} onChange={(e) => setTestRunForm((f) => ({ ...f, coverage_percent: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Duration (seconds)</label>
                    <input type="number" className="form-input" min="0" value={testRunForm.duration_seconds || ''} onChange={(e) => setTestRunForm((f) => ({ ...f, duration_seconds: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Run Date <span className="required">*</span></label>
                    <input type="datetime-local" className="form-input" required value={testRunForm.run_date} onChange={(e) => setTestRunForm((f) => ({ ...f, run_date: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Error Log</label>
                  <textarea className="form-textarea" value={testRunForm.error_log || ''} onChange={(e) => setTestRunForm((f) => ({ ...f, error_log: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTestRunModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showMetricModal && (
        <div className="modal-overlay" onClick={() => setShowMetricModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Quality Metric</h2>
              <button className="modal-close" onClick={() => setShowMetricModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleMetricSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Metric Type <span className="required">*</span></label>
                    <select className="form-select" required value={metricForm.metric_type} onChange={(e) => setMetricForm((f) => ({ ...f, metric_type: e.target.value as QualityMetricCreate['metric_type'] }))}>
                      {METRIC_TYPE_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={metricForm.unit} onChange={(e) => setMetricForm((f) => ({ ...f, unit: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Value <span className="required">*</span></label>
                    <input type="number" className="form-input" required step="0.01" value={metricForm.value} onChange={(e) => setMetricForm((f) => ({ ...f, value: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Value</label>
                    <input type="number" className="form-input" step="0.01" value={metricForm.target_value || ''} onChange={(e) => setMetricForm((f) => ({ ...f, target_value: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Recorded At <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" required value={metricForm.recorded_at} onChange={(e) => setMetricForm((f) => ({ ...f, recorded_at: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={metricForm.notes || ''} onChange={(e) => setMetricForm((f) => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMetricModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}