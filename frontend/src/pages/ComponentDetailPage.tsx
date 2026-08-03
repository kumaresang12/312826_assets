import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_test_results, list_defects, create_test_result, create_defect } from '../api-client';
import type { ComponentResponse, ComponentUpdate, TestResultResponse, DefectResponse, TestResultCreate, DefectCreate } from '../types';
import { COMPONENT_STATUS_OPTIONS, WAVE_OPTIONS, TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS, SEVERITY_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [testResults, setTestResults] = useState<TestResultResponse[]>([]);
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [showDefectModal, setShowDefectModal] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [testForm, setTestForm] = useState<TestResultCreate>({ component_id: '', test_type: 'unit', result: 'passed', tests_passed: 0, tests_failed: 0 });
  const [defectForm, setDefectForm] = useState<DefectCreate>({ title: '', component_id: '', severity: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [comp, tests, defs] = await Promise.all([
          get_component(id),
          list_test_results({ component_id: id }),
          list_defects({ component_id: id })
        ]);
        setComponent(comp);
        setTestResults(tests.items);
        setDefects(defs.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!component) return;
    setForm({ name: component.name, description: component.description || '', angular_path: component.angular_path || '', react_path: component.react_path || '', wave: component.wave, status: component.status, priority: component.priority, assigned_to: component.assigned_to || '', notes: component.notes || '' });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, form);
      setComponent(updated);
      setShowEditModal(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openTestModal = () => {
    if (!id) return;
    setTestForm({ component_id: id, test_type: 'unit', result: 'passed', tests_passed: 0, tests_failed: 0 });
    setShowTestModal(true);
  };
  const handleCreateTest = async () => {
    setSaving(true);
    try {
      const created = await create_test_result(testForm);
      setTestResults([created, ...testResults]);
      setShowTestModal(false);
      setToast('Test result recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openDefectModal = () => {
    if (!id) return;
    setDefectForm({ title: '', component_id: id, severity: 'medium' });
    setShowDefectModal(true);
  };
  const handleCreateDefect = async () => {
    setSaving(true);
    try {
      const created = await create_defect(defectForm);
      setDefects([created, ...defects]);
      setShowDefectModal(false);
      setToast('Defect reported');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!component) return <div className="error">Component not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{component.name}</h1>
          <span className={`badge badge-${component.wave}`}>{component.wave.toUpperCase()}</span>
          <span className={`pill pill-${component.status}`}>{component.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{component.description || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className="priority-stars">{'★'.repeat(6 - component.priority)}{'☆'.repeat(component.priority - 1)}</span></div></div>
          <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{component.angular_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">React Path</div><div className="detail-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{component.react_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{component.assigned_to || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(component.created_at).toLocaleString()}</div></div>
          {component.notes && <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Notes</div><div className="detail-value">{component.notes}</div></div>}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <button className="btn btn-primary" onClick={openTestModal}>+ Add Test Result</button>
        <button className="btn btn-secondary" onClick={openDefectModal}>+ Report Defect</button>
      </div>
      <div className="section">
        <h2 className="section-title">Test Results ({testResults.length})</h2>
        {testResults.length === 0 ? <div className="card"><div className="empty-state"><p>No test results recorded</p></div></div> : (
          <div className="card">
            <table><thead><tr><th>Type</th><th>Result</th><th>Passed</th><th>Failed</th><th>Coverage</th><th>Date</th></tr></thead>
              <tbody>{testResults.map(tr => (
                <tr key={tr.id}>
                  <td>{tr.test_type}</td>
                  <td><span className={`pill pill-${tr.result}`}>{tr.result}</span></td>
                  <td style={{ color: 'var(--success)' }}>{tr.tests_passed}</td>
                  <td style={{ color: tr.tests_failed > 0 ? 'var(--danger)' : 'inherit' }}>{tr.tests_failed}</td>
                  <td>{tr.coverage !== null ? `${tr.coverage}%` : '-'}</td>
                  <td>{new Date(tr.executed_at).toLocaleDateString()}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
      <div className="section">
        <h2 className="section-title">Defects ({defects.length})</h2>
        {defects.length === 0 ? <div className="card"><div className="empty-state"><p>No defects reported</p></div></div> : (
          <div className="card">
            <table><thead><tr><th>Defect #</th><th>Title</th><th>Severity</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>{defects.map(d => (
                <tr key={d.id} className="clickable" onClick={() => navigate(`/defects/${d.id}`)}>
                  <td>{d.defect_number}</td>
                  <td>{d.title}</td>
                  <td><span className={`pill pill-${d.severity}`}>{d.severity}</span></td>
                  <td><span className={`pill pill-${d.status}`}>{d.status.replace('_', ' ')}</span></td>
                  <td>{new Date(d.created_at).toLocaleDateString()}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Component</span><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={form.wave} onChange={e => setForm({ ...form, wave: e.target.value as ComponentUpdate['wave'] })}>{WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.toUpperCase()}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ComponentUpdate['status'] })}>{COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: Number(e.target.value) })}>{[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">React Path</label><input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showTestModal && (
        <div className="modal-overlay" onClick={() => setShowTestModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Record Test Result</span><button className="modal-close" onClick={() => setShowTestModal(false)}>×</button></div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" value={testForm.test_type} onChange={e => setTestForm({ ...testForm, test_type: e.target.value as TestResultCreate['test_type'] })}>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Result</label><select className="form-select" value={testForm.result} onChange={e => setTestForm({ ...testForm, result: e.target.value as TestResultCreate['result'] })}>{TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label required">Passed</label><input type="number" className="form-input" min="0" value={testForm.tests_passed} onChange={e => setTestForm({ ...testForm, tests_passed: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label required">Failed</label><input type="number" className="form-input" min="0" value={testForm.tests_failed} onChange={e => setTestForm({ ...testForm, tests_failed: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Skipped</label><input type="number" className="form-input" min="0" value={testForm.tests_skipped || 0} onChange={e => setTestForm({ ...testForm, tests_skipped: Number(e.target.value) })} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label">Coverage (%)</label><input type="number" className="form-input" min="0" max="100" step="0.1" value={testForm.coverage || ''} onChange={e => setTestForm({ ...testForm, coverage: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label className="form-label">Duration (s)</label><input type="number" className="form-input" min="0" step="0.1" value={testForm.duration_seconds || ''} onChange={e => setTestForm({ ...testForm, duration_seconds: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Error Log</label><textarea className="form-textarea" value={testForm.error_log || ''} onChange={e => setTestForm({ ...testForm, error_log: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTestModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateTest} disabled={saving}>{saving ? 'Saving...' : 'Record'}</button></div>
          </div>
        </div>
      )}
      {showDefectModal && (
        <div className="modal-overlay" onClick={() => setShowDefectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Report Defect</span><button className="modal-close" onClick={() => setShowDefectModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={defectForm.title} onChange={e => setDefectForm({ ...defectForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={defectForm.description || ''} onChange={e => setDefectForm({ ...defectForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={defectForm.severity} onChange={e => setDefectForm({ ...defectForm, severity: e.target.value as DefectCreate['severity'] })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Steps to Reproduce</label><textarea className="form-textarea" value={defectForm.steps_to_reproduce || ''} onChange={e => setDefectForm({ ...defectForm, steps_to_reproduce: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Reported By</label><input className="form-input" value={defectForm.reported_by || ''} onChange={e => setDefectForm({ ...defectForm, reported_by: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDefectModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDefect} disabled={saving || !defectForm.title}>{saving ? 'Saving...' : 'Report'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}