import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_module, update_module, list_quality_metrics, list_issues, create_quality_metric, create_issue } from '../api-client';
import { MODULE_STATUS_OPTIONS, WAVE_OPTIONS, ISSUE_PRIORITY_OPTIONS } from '../types';
import type { ModuleResponse, ModuleUpdate, QualityMetricResponse, IssueResponse, QualityMetricCreate, IssueCreate, ModuleStatus, Wave, IssuePriority } from '../types';
const statusPillClass = (s: ModuleStatus) => {
  const map: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-purple', completed: 'pill-green' };
  return map[s] || 'pill-gray';
};
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [issues, setIssues] = useState<IssueResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [metricForm, setMetricForm] = useState<QualityMetricCreate>({ module_id: '', lighthouse_score: 0, test_coverage: 0, bundle_size_kb: 0, tti_ms: 0 });
  const [issueForm, setIssueForm] = useState<IssueCreate>({ title: '', priority: 'p2' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [mod, met, iss] = await Promise.all([
        get_module(id),
        list_quality_metrics({ module_id: id }),
        list_issues({ module_id: id })
      ]);
      setModule(mod);
      setMetrics(met.items);
      setIssues(iss.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!module) return;
    setEditForm({ name: module.name, description: module.description, wave: module.wave, status: module.status, progress_percent: module.progress_percent, component_count: module.component_count, target_date: module.target_date, assigned_engineer: module.assigned_engineer });
    setShowEditModal(true);
  };
  const handleSaveEdit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_module(id, editForm);
      setToast('Module updated');
      setShowEditModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openMetricModal = () => {
    setMetricForm({ module_id: id!, lighthouse_score: 0, test_coverage: 0, bundle_size_kb: 0, tti_ms: 0 });
    setShowMetricModal(true);
  };
  const handleSaveMetric = async () => {
    setSaving(true);
    try {
      await create_quality_metric(metricForm);
      setToast('Metric recorded');
      setShowMetricModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openIssueModal = () => {
    setIssueForm({ title: '', priority: 'p2', module_id: id });
    setShowIssueModal(true);
  };
  const handleSaveIssue = async () => {
    setSaving(true);
    try {
      await create_issue(issueForm);
      setToast('Issue created');
      setShowIssueModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error || !module) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error || 'Module not found'}</p><button className="btn btn-secondary" onClick={() => navigate('/modules')}>Back</button></div>;
  const metricColumns: Column<QualityMetricResponse>[] = [
    { key: 'lighthouse_score', header: 'Lighthouse' },
    { key: 'test_coverage', header: 'Coverage', render: v => `${Number(v).toFixed(1)}%` },
    { key: 'bundle_size_kb', header: 'Bundle (KB)' },
    { key: 'tti_ms', header: 'TTI (ms)' },
    { key: 'passes_quality_gate', header: 'Passes', render: v => v ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  const issueColumns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${v === 'p0' ? 'pill-red' : v === 'p1' ? 'pill-orange' : v === 'p2' ? 'pill-yellow' : 'pill-gray'}`}>{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'open' ? 'pill-red' : v === 'in_progress' ? 'pill-blue' : v === 'resolved' ? 'pill-green' : 'pill-gray'}`}>{String(v).replace('_', ' ')}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{module.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/modules')}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value"><span className="pill pill-blue">{module.wave}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(module.status)}`}>{module.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value"><div className="progress-bar"><div className="progress-fill" style={{ width: `${module.progress_percent}%` }} /></div><span className="progress-text">{module.progress_percent}%</span></div></div>
          <div className="detail-item"><div className="detail-label">Components</div><div className="detail-value">{module.component_count}</div></div>
          <div className="detail-item"><div className="detail-label">Target Date</div><div className="detail-value">{module.target_date ? new Date(module.target_date).toLocaleDateString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Engineer</div><div className="detail-value">{module.assigned_engineer || '-'}</div></div>
        </div>
        {module.description && <div style={{ marginTop: '1rem', color: 'var(--gray-600)' }}>{module.description}</div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="section-title">Quality Metrics</h2>
        <button className="btn btn-primary" onClick={openMetricModal}>+ Add Metric</button>
      </div>
      {metrics.length === 0 ? <div className="empty-state" style={{ padding: '1.5rem' }}>No metrics recorded</div> : <DataTable data={metrics} columns={metricColumns} />}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
        <h2 className="section-title">Issues</h2>
        <button className="btn btn-primary" onClick={openIssueModal}>+ Add Issue</button>
      </div>
      {issues.length === 0 ? <div className="empty-state" style={{ padding: '1.5rem' }}>No issues found</div> : <DataTable data={issues} columns={issueColumns} />}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Module</h2><button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={editForm.wave} onChange={e => setEditForm(f => ({ ...f, wave: e.target.value as Wave }))}>{WAVE_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleStatus }))}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Progress %</label><input type="number" className="form-input" min="0" max="100" value={editForm.progress_percent ?? 0} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Component Count</label><input type="number" className="form-input" min="1" value={editForm.component_count ?? 1} onChange={e => setEditForm(f => ({ ...f, component_count: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Target Date</label><input type="date" className="form-input" value={editForm.target_date || ''} onChange={e => setEditForm(f => ({ ...f, target_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Engineer</label><input className="form-input" value={editForm.assigned_engineer || ''} onChange={e => setEditForm(f => ({ ...f, assigned_engineer: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showMetricModal && (
        <div className="modal-overlay" onClick={() => setShowMetricModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Quality Metric</h2><button className="btn btn-icon" onClick={() => setShowMetricModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Lighthouse Score <span className="required">*</span></label><input type="number" className="form-input" min="0" max="100" value={metricForm.lighthouse_score} onChange={e => setMetricForm(f => ({ ...f, lighthouse_score: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Test Coverage % <span className="required">*</span></label><input type="number" className="form-input" min="0" max="100" step="0.1" value={metricForm.test_coverage} onChange={e => setMetricForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Bundle Size (KB) <span className="required">*</span></label><input type="number" className="form-input" min="0" value={metricForm.bundle_size_kb} onChange={e => setMetricForm(f => ({ ...f, bundle_size_kb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">TTI (ms) <span className="required">*</span></label><input type="number" className="form-input" min="0" value={metricForm.tti_ms} onChange={e => setMetricForm(f => ({ ...f, tti_ms: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Accessibility Violations</label><input type="number" className="form-input" min="0" value={metricForm.accessibility_violations ?? 0} onChange={e => setMetricForm(f => ({ ...f, accessibility_violations: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Security Vulnerabilities</label><input type="number" className="form-input" min="0" value={metricForm.security_vulnerabilities ?? 0} onChange={e => setMetricForm(f => ({ ...f, security_vulnerabilities: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={metricForm.notes || ''} onChange={e => setMetricForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowMetricModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveMetric} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showIssueModal && (
        <div className="modal-overlay" onClick={() => setShowIssueModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Issue</h2><button className="btn btn-icon" onClick={() => setShowIssueModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={issueForm.title} onChange={e => setIssueForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={issueForm.description || ''} onChange={e => setIssueForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Priority <span className="required">*</span></label><select className="form-select" value={issueForm.priority} onChange={e => setIssueForm(f => ({ ...f, priority: e.target.value as IssuePriority }))}>{ISSUE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={issueForm.assigned_to || ''} onChange={e => setIssueForm(f => ({ ...f, assigned_to: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowIssueModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveIssue} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}