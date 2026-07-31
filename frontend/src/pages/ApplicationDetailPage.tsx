import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_defects, list_test_cases, create_defect, create_test_case } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, DefectResponse, TestCaseResponse, DefectCreate, TestCaseCreate, Wave, ApplicationStatus, DefectSeverity, TestType } from '../types';
import { WAVE_OPTIONS, APPLICATION_STATUS_OPTIONS, DEFECT_SEVERITY_OPTIONS, TEST_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [showDefectModal, setShowDefectModal] = useState(false);
  const [defectForm, setDefectForm] = useState<DefectCreate>({ title: '', application_id: '', severity: 'medium' });
  const [showTestModal, setShowTestModal] = useState(false);
  const [testForm, setTestForm] = useState<TestCaseCreate>({ name: '', application_id: '', test_type: 'unit' });
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appData, defectsData, testsData] = await Promise.all([
        get_application(id),
        list_defects({ application_id: id, page_size: 100 }),
        list_test_cases({ application_id: id, page_size: 100 }),
      ]);
      setApp(appData);
      setDefects(defectsData.items);
      setTestCases(testsData.items);
      setDefectForm(f => ({ ...f, application_id: id }));
      setTestForm(f => ({ ...f, application_id: id }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!app) return;
    setEditForm({
      name: app.name,
      description: app.description,
      wave: app.wave,
      status: app.status,
      owner: app.owner,
      repository_url: app.repository_url,
      progress_percent: app.progress_percent,
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_application(id, editForm);
      setApp(updated);
      setShowEdit(false);
      setToast('Application updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCreateDefect = async () => {
    setSaving(true);
    try {
      await create_defect(defectForm);
      setShowDefectModal(false);
      setDefectForm({ title: '', application_id: id || '', severity: 'medium' });
      setToast('Defect created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCreateTest = async () => {
    setSaving(true);
    try {
      await create_test_case(testForm);
      setShowTestModal(false);
      setTestForm({ name: '', application_id: id || '', test_type: 'unit' });
      setToast('Test case created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const defectColumns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
  ];
  const testColumns: Column<TestCaseResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'test_type', header: 'Type' },
    { key: 'result', header: 'Result', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!app) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{app.name}</h1>
          <div className="detail-meta">
            <span className={`pill pill-${app.wave.replace('_', '-')}`}>{app.wave.replace('_', ' ').toUpperCase()}</span>
            <span className={`pill pill-${app.status}`}>{app.status.replace('_', ' ')}</span>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate('/applications')}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Details</h3>
          <div className="detail-row"><span className="detail-label">Owner</span><span className="detail-value">{app.owner || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Repository</span><span className="detail-value">{app.repository_url || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{app.description || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(app.created_at).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(app.updated_at).toLocaleDateString()}</span></div>
        </div>
        <div className="detail-section">
          <h3>Progress</h3>
          <div style={{ marginBottom: 16 }}>
            <div className="progress-bar" style={{ height: 16 }}><div className="progress-fill" style={{ width: `${app.progress_percent}%` }}></div></div>
            <div className="progress-text" style={{ fontSize: 16, marginTop: 8 }}>{app.progress_percent}% Complete</div>
          </div>
          <div className="detail-row"><span className="detail-label">Defects</span><span className="detail-value">{app.defect_count}</span></div>
          <div className="detail-row"><span className="detail-label">Test Cases</span><span className="detail-value">{app.test_case_count}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="section-header">
          <h3>Defects ({defects.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowDefectModal(true)}>+ Add Defect</button>
        </div>
        {defects.length === 0 ? <p className="empty-state">No defects found.</p> : <DataTable data={defects} columns={defectColumns} />}
      </div>
      <div className="card">
        <div className="section-header">
          <h3>Test Cases ({testCases.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowTestModal(true)}>+ Add Test Case</button>
        </div>
        {testCases.length === 0 ? <p className="empty-state">No test cases found.</p> : <DataTable data={testCases} columns={testColumns} />}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="icon-btn" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Wave</label>
              <select className="form-select" value={editForm.wave || ''} onChange={e => setEditForm(f => ({ ...f, wave: e.target.value as Wave }))}>
                {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ').toUpperCase()}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Status</label>
              <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>
                {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Owner</label>
              <input className="form-input" value={editForm.owner || ''} onChange={e => setEditForm(f => ({ ...f, owner: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Repository URL</label>
              <input className="form-input" value={editForm.repository_url || ''} onChange={e => setEditForm(f => ({ ...f, repository_url: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Progress (%)</label>
              <input className="form-input" type="number" min="0" max="100" value={editForm.progress_percent ?? 0} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showDefectModal && (
        <div className="modal-overlay" onClick={() => setShowDefectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Defect</h2>
              <button className="icon-btn" onClick={() => setShowDefectModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" value={defectForm.title} onChange={e => setDefectForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={defectForm.description || ''} onChange={e => setDefectForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Severity</label>
              <select className="form-select" value={defectForm.severity} onChange={e => setDefectForm(f => ({ ...f, severity: e.target.value as DefectSeverity }))}>
                {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reported By</label>
              <input className="form-input" value={defectForm.reported_by || ''} onChange={e => setDefectForm(f => ({ ...f, reported_by: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Steps to Reproduce</label>
              <textarea className="form-textarea" value={defectForm.steps_to_reproduce || ''} onChange={e => setDefectForm(f => ({ ...f, steps_to_reproduce: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowDefectModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateDefect} disabled={saving || !defectForm.title}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showTestModal && (
        <div className="modal-overlay" onClick={() => setShowTestModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Case</h2>
              <button className="icon-btn" onClick={() => setShowTestModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={testForm.name} onChange={e => setTestForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={testForm.description || ''} onChange={e => setTestForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Test Type</label>
              <select className="form-select" value={testForm.test_type} onChange={e => setTestForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Preconditions</label>
              <textarea className="form-textarea" value={testForm.preconditions || ''} onChange={e => setTestForm(f => ({ ...f, preconditions: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Test Steps</label>
              <textarea className="form-textarea" value={testForm.test_steps || ''} onChange={e => setTestForm(f => ({ ...f, test_steps: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Expected Result</label>
              <textarea className="form-textarea" value={testForm.expected_result || ''} onChange={e => setTestForm(f => ({ ...f, expected_result: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowTestModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateTest} disabled={saving || !testForm.name}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}