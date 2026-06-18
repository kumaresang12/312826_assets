import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration, update_migration, list_test_results, list_incidents, create_test_result, create_incident, update_test_result, update_incident, delete_test_result, delete_incident } from '../api-client';
import type { MigrationResponse, MigrationUpdate, TestResultResponse, IncidentResponse, TestResultCreate, IncidentCreate, TestResultUpdate, IncidentUpdate } from '../types';
import { MIGRATION_STATUS_OPTIONS, MIGRATION_TYPE_OPTIONS, TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS, INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(d: string | null) {
  if (!d) return '-';
  const date = new Date(d);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return hours < 1 ? 'Just now' : `${hours}h ago`;
  return date.toLocaleDateString();
}
function getCoverageClass(v: number | null) {
  if (v === null) return '';
  if (v < 70) return 'coverage-red';
  if (v < 85) return 'coverage-yellow';
  return 'coverage-green';
}
function getMigrationStatusPill(s: string) {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-green', rolled_back: 'pill-red' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
}
function getMigrationTypePill(t: string) {
  return <span className={`pill ${t === 'automated' ? 'pill-purple' : 'pill-teal'}`}>{t}</span>;
}
function getTestStatusPill(s: string) {
  const map: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', running: 'pill-blue', pending: 'pill-gray' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s}</span>;
}
function getIncidentSeverityPill(s: string) {
  const map: Record<string, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s}</span>;
}
function getIncidentStatusPill(s: string) {
  const map: Record<string, string> = { open: 'pill-red', investigating: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s}</span>;
}
export default function MigrationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [migration, setMigration] = useState<MigrationResponse | null>(null);
  const [tests, setTests] = useState<TestResultResponse[]>([]);
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<MigrationUpdate>({});
  const [testModal, setTestModal] = useState(false);
  const [testForm, setTestForm] = useState<TestResultCreate>({ migration_id: '', test_type: 'unit', status: 'pending' });
  const [editTestModal, setEditTestModal] = useState(false);
  const [editTestForm, setEditTestForm] = useState<TestResultUpdate>({});
  const [editTestId, setEditTestId] = useState<string | null>(null);
  const [incidentModal, setIncidentModal] = useState(false);
  const [incidentForm, setIncidentForm] = useState<IncidentCreate>({ migration_id: '', title: '', severity: 'medium' });
  const [editIncidentModal, setEditIncidentModal] = useState(false);
  const [editIncidentForm, setEditIncidentForm] = useState<IncidentUpdate>({});
  const [editIncidentId, setEditIncidentId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (id) loadData();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [m, t, i] = await Promise.all([
        get_migration(id),
        list_test_results({ migration_id: id }),
        list_incidents({ migration_id: id })
      ]);
      setMigration(m);
      setTests(t.items);
      setIncidents(i.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleEditMigration = () => {
    if (!migration) return;
    setEditForm({
      application_name: migration.application_name,
      description: migration.description,
      status: migration.status,
      target_completion_date: migration.target_completion_date,
      estimated_cost_savings: migration.estimated_cost_savings,
      actual_cost_savings: migration.actual_cost_savings ?? undefined,
      code_coverage_percentage: migration.code_coverage_percentage ?? undefined,
      performance_variance_percentage: migration.performance_variance_percentage ?? undefined,
      uptime_percentage: migration.uptime_percentage ?? undefined,
    });
    setEditModal(true);
  };
  const submitEditMigration = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_migration(id, editForm);
      setMigration(updated);
      setEditModal(false);
      setToast('Migration updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleAddTest = () => {
    setTestForm({ migration_id: id!, test_type: 'unit', status: 'pending', tests_passed: 0, tests_failed: 0, tests_total: 0 });
    setTestModal(true);
  };
  const submitTest = async () => {
    setSubmitting(true);
    try {
      await create_test_result(testForm);
      setTestModal(false);
      setToast('Test result added');
      const t = await list_test_results({ migration_id: id });
      setTests(t.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEditTest = (row: TestResultResponse) => {
    setEditTestId(row.id);
    setEditTestForm({
      status: row.status,
      tests_passed: row.tests_passed,
      tests_failed: row.tests_failed,
      tests_total: row.tests_total,
      coverage_percentage: row.coverage_percentage ?? undefined,
      execution_time_seconds: row.execution_time_seconds ?? undefined,
      notes: row.notes ?? undefined,
    });
    setEditTestModal(true);
  };
  const submitEditTest = async () => {
    if (!editTestId) return;
    setSubmitting(true);
    try {
      await update_test_result(editTestId, editTestForm);
      setEditTestModal(false);
      setToast('Test result updated');
      const t = await list_test_results({ migration_id: id });
      setTests(t.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDeleteTest = async (row: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(row.id);
      setToast('Test result deleted');
      setTests(tests.filter(t => t.id !== row.id));
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAddIncident = () => {
    setIncidentForm({ migration_id: id!, title: '', severity: 'medium' });
    setIncidentModal(true);
  };
  const submitIncident = async () => {
    setSubmitting(true);
    try {
      await create_incident(incidentForm);
      setIncidentModal(false);
      setToast('Incident reported');
      const i = await list_incidents({ migration_id: id });
      setIncidents(i.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEditIncident = (row: IncidentResponse) => {
    setEditIncidentId(row.id);
    setEditIncidentForm({
      title: row.title,
      description: row.description ?? undefined,
      severity: row.severity,
      status: row.status,
      affected_component: row.affected_component ?? undefined,
      resolution_notes: row.resolution_notes ?? undefined,
    });
    setEditIncidentModal(true);
  };
  const submitEditIncident = async () => {
    if (!editIncidentId) return;
    setSubmitting(true);
    try {
      await update_incident(editIncidentId, editIncidentForm);
      setEditIncidentModal(false);
      setToast('Incident updated');
      const i = await list_incidents({ migration_id: id });
      setIncidents(i.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDeleteIncident = async (row: IncidentResponse) => {
    if (!window.confirm('Delete this incident?')) return;
    try {
      await delete_incident(row.id);
      setToast('Incident deleted');
      setIncidents(incidents.filter(i => i.id !== row.id));
    } catch (e) { setToast((e as Error).message); }
  };
  const testColumns: Column<TestResultResponse>[] = [
    { key: 'test_type', header: 'Type', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => getTestStatusPill(String(v)) },
    { key: 'tests_passed', header: 'Passed' },
    { key: 'tests_failed', header: 'Failed' },
    { key: 'tests_total', header: 'Total' },
    { key: 'coverage_percentage', header: 'Coverage', render: v => v !== null ? <span className={getCoverageClass(v as number)}>{v}%</span> : '-' },
    { key: 'execution_time_seconds', header: 'Duration', render: v => v !== null ? `${v}s` : '-' },
    { key: 'executed_at', header: 'Executed', render: v => formatDate(String(v)) },
  ];
  const incidentColumns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'Number' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: v => getIncidentSeverityPill(String(v)) },
    { key: 'status', header: 'Status', render: v => getIncidentStatusPill(String(v)) },
    { key: 'affected_component', header: 'Component', render: v => v || '-' },
    { key: 'reported_at', header: 'Reported', render: v => formatDate(String(v)) },
    { key: 'resolved_at', header: 'Resolved', render: v => formatDate(v as string | null) },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!migration) return <div className="empty-state"><p>Migration not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h2>{migration.application_name}</h2>
        <button className="btn btn-primary" onClick={handleEditMigration}>Edit Migration</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="label">Status</div><div className="value">{getMigrationStatusPill(migration.status)}</div></div>
          <div className="detail-item"><div className="label">Type</div><div className="value">{getMigrationTypePill(migration.migration_type)}</div></div>
          <div className="detail-item"><div className="label">Source Framework</div><div className="value">{migration.source_framework}</div></div>
          <div className="detail-item"><div className="label">Target Framework</div><div className="value">{migration.target_framework}</div></div>
          <div className="detail-item"><div className="label">Target Completion</div><div className="value">{migration.target_completion_date || '-'}</div></div>
          <div className="detail-item"><div className="label">Code Coverage</div><div className="value"><span className={getCoverageClass(migration.code_coverage_percentage)}>{migration.code_coverage_percentage !== null ? `${migration.code_coverage_percentage}%` : '-'}</span></div></div>
          <div className="detail-item"><div className="label">Est. Cost Savings</div><div className="value">${migration.estimated_cost_savings?.toLocaleString() || 0}</div></div>
          <div className="detail-item"><div className="label">Actual Cost Savings</div><div className="value">{migration.actual_cost_savings !== null ? `$${migration.actual_cost_savings.toLocaleString()}` : '-'}</div></div>
          <div className="detail-item"><div className="label">Performance Variance</div><div className="value">{migration.performance_variance_percentage !== null ? `${migration.performance_variance_percentage}%` : '-'}</div></div>
          <div className="detail-item"><div className="label">Uptime</div><div className="value">{migration.uptime_percentage !== null ? `${migration.uptime_percentage}%` : '-'}</div></div>
        </div>
        {migration.description && <div className="detail-item" style={{marginTop: '16px'}}><div className="label">Description</div><div className="value">{migration.description}</div></div>}
      </div>
      <div className="section-header">
        <h3>Test Results</h3>
        <button className="btn btn-primary" onClick={handleAddTest}>+ Add Test</button>
      </div>
      <div className="card">
        <DataTable data={tests} columns={testColumns} onEdit={handleEditTest} onDelete={handleDeleteTest} />
      </div>
      <div className="section-header">
        <h3>Incidents</h3>
        <button className="btn btn-primary" onClick={handleAddIncident}>+ Report Incident</button>
      </div>
      <div className="card">
        <DataTable data={incidents} columns={incidentColumns} onEdit={handleEditIncident} onDelete={handleDeleteIncident} />
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Migration</h3><button className="icon-btn" onClick={() => setEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Application Name</label><input value={editForm.application_name || ''} onChange={e => setEditForm({...editForm, application_name: e.target.value})} /></div>
              <div className="form-group"><label>Description</label><textarea value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label>Status</label><select value={editForm.status || ''} onChange={e => setEditForm({...editForm, status: e.target.value as any})}>{MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label>Target Date</label><input type="date" value={editForm.target_completion_date || ''} onChange={e => setEditForm({...editForm, target_completion_date: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Est. Cost Savings</label><input type="number" value={editForm.estimated_cost_savings || ''} onChange={e => setEditForm({...editForm, estimated_cost_savings: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Actual Cost Savings</label><input type="number" value={editForm.actual_cost_savings || ''} onChange={e => setEditForm({...editForm, actual_cost_savings: Number(e.target.value)})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Code Coverage %</label><input type="number" min="0" max="100" value={editForm.code_coverage_percentage || ''} onChange={e => setEditForm({...editForm, code_coverage_percentage: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Perf. Variance %</label><input type="number" value={editForm.performance_variance_percentage || ''} onChange={e => setEditForm({...editForm, performance_variance_percentage: Number(e.target.value)})} /></div>
              </div>
              <div className="form-group"><label>Uptime %</label><input type="number" min="0" max="100" value={editForm.uptime_percentage || ''} onChange={e => setEditForm({...editForm, uptime_percentage: Number(e.target.value)})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={submitEditMigration} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {testModal && (
        <div className="modal-overlay" onClick={() => setTestModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Add Test Result</h3><button className="icon-btn" onClick={() => setTestModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="required">Test Type</label><select value={testForm.test_type} onChange={e => setTestForm({...testForm, test_type: e.target.value as any})}>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="required">Status</label><select value={testForm.status} onChange={e => setTestForm({...testForm, status: e.target.value as any})}>{TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tests Passed</label><input type="number" min="0" value={testForm.tests_passed || 0} onChange={e => setTestForm({...testForm, tests_passed: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Tests Failed</label><input type="number" min="0" value={testForm.tests_failed || 0} onChange={e => setTestForm({...testForm, tests_failed: Number(e.target.value)})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tests Total</label><input type="number" min="0" value={testForm.tests_total || 0} onChange={e => setTestForm({...testForm, tests_total: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Coverage %</label><input type="number" min="0" max="100" value={testForm.coverage_percentage || ''} onChange={e => setTestForm({...testForm, coverage_percentage: Number(e.target.value)})} /></div>
              </div>
              <div className="form-group"><label>Execution Time (s)</label><input type="number" min="0" value={testForm.execution_time_seconds || ''} onChange={e => setTestForm({...testForm, execution_time_seconds: Number(e.target.value)})} /></div>
              <div className="form-group"><label>Notes</label><textarea value={testForm.notes || ''} onChange={e => setTestForm({...testForm, notes: e.target.value})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setTestModal(false)}>Cancel</button><button className="btn btn-primary" onClick={submitTest} disabled={submitting}>{submitting ? 'Adding...' : 'Add Test'}</button></div>
          </div>
        </div>
      )}
      {editTestModal && (
        <div className="modal-overlay" onClick={() => setEditTestModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Test Result</h3><button className="icon-btn" onClick={() => setEditTestModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Status</label><select value={editTestForm.status || ''} onChange={e => setEditTestForm({...editTestForm, status: e.target.value as any})}>{TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Tests Passed</label><input type="number" min="0" value={editTestForm.tests_passed || 0} onChange={e => setEditTestForm({...editTestForm, tests_passed: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Tests Failed</label><input type="number" min="0" value={editTestForm.tests_failed || 0} onChange={e => setEditTestForm({...editTestForm, tests_failed: Number(e.target.value)})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tests Total</label><input type="number" min="0" value={editTestForm.tests_total || 0} onChange={e => setEditTestForm({...editTestForm, tests_total: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Coverage %</label><input type="number" min="0" max="100" value={editTestForm.coverage_percentage || ''} onChange={e => setEditTestForm({...editTestForm, coverage_percentage: Number(e.target.value)})} /></div>
              </div>
              <div className="form-group"><label>Execution Time (s)</label><input type="number" min="0" value={editTestForm.execution_time_seconds || ''} onChange={e => setEditTestForm({...editTestForm, execution_time_seconds: Number(e.target.value)})} /></div>
              <div className="form-group"><label>Notes</label><textarea value={editTestForm.notes || ''} onChange={e => setEditTestForm({...editTestForm, notes: e.target.value})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditTestModal(false)}>Cancel</button><button className="btn btn-primary" onClick={submitEditTest} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {incidentModal && (
        <div className="modal-overlay" onClick={() => setIncidentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Report Incident</h3><button className="icon-btn" onClick={() => setIncidentModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Title</label><input value={incidentForm.title} onChange={e => setIncidentForm({...incidentForm, title: e.target.value})} /></div>
              <div className="form-group"><label>Description</label><textarea value={incidentForm.description || ''} onChange={e => setIncidentForm({...incidentForm, description: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label className="required">Severity</label><select value={incidentForm.severity} onChange={e => setIncidentForm({...incidentForm, severity: e.target.value as any})}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label>Affected Component</label><input value={incidentForm.affected_component || ''} onChange={e => setIncidentForm({...incidentForm, affected_component: e.target.value})} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setIncidentModal(false)}>Cancel</button><button className="btn btn-primary" onClick={submitIncident} disabled={submitting || !incidentForm.title}>{submitting ? 'Reporting...' : 'Report'}</button></div>
          </div>
        </div>
      )}
      {editIncidentModal && (
        <div className="modal-overlay" onClick={() => setEditIncidentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Incident</h3><button className="icon-btn" onClick={() => setEditIncidentModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Title</label><input value={editIncidentForm.title || ''} onChange={e => setEditIncidentForm({...editIncidentForm, title: e.target.value})} /></div>
              <div className="form-group"><label>Description</label><textarea value={editIncidentForm.description || ''} onChange={e => setEditIncidentForm({...editIncidentForm, description: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label>Severity</label><select value={editIncidentForm.severity || ''} onChange={e => setEditIncidentForm({...editIncidentForm, severity: e.target.value as any})}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label>Status</label><select value={editIncidentForm.status || ''} onChange={e => setEditIncidentForm({...editIncidentForm, status: e.target.value as any})}>{INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Affected Component</label><input value={editIncidentForm.affected_component || ''} onChange={e => setEditIncidentForm({...editIncidentForm, affected_component: e.target.value})} /></div>
              <div className="form-group"><label>Resolution Notes</label><textarea value={editIncidentForm.resolution_notes || ''} onChange={e => setEditIncidentForm({...editIncidentForm, resolution_notes: e.target.value})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditIncidentModal(false)}>Cancel</button><button className="btn btn-primary" onClick={submitEditIncident} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}