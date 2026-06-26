import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_quality_checks, create_quality_check, delete_quality_check, list_issues, create_issue, delete_issue } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { MODULE_STATUS_OPTIONS, COMPLEXITY_OPTIONS, CHECK_TYPE_OPTIONS, ISSUE_SEVERITY_OPTIONS, ISSUE_TYPE_OPTIONS } from '../types';
import type { ModuleResponse, ModuleUpdate, QualityCheckResponse, QualityCheckCreate, IssueResponse, IssueCreate, ModuleStatus, Complexity, CheckType, IssueSeverity, IssueType } from '../types';
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [qualityChecks, setQualityChecks] = useState<QualityCheckResponse[]>([]);
  const [issues, setIssues] = useState<IssueResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showQCModal, setShowQCModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [mod, qc, iss] = await Promise.all([
          get_module(id),
          list_quality_checks({ module_id: id }),
          list_issues({ module_id: id }),
        ]);
        setModule(mod);
        setQualityChecks(qc.items);
        setIssues(iss.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleUpdate = async (data: ModuleUpdate) => {
    if (!id) return;
    try {
      const updated = await update_module(id, data);
      setModule(updated);
      setShowEditModal(false);
      setToast('Module updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateQC = async (data: QualityCheckCreate) => {
    try {
      await create_quality_check(data);
      setShowQCModal(false);
      const qc = await list_quality_checks({ module_id: id });
      setQualityChecks(qc.items);
      setToast('Quality check recorded');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDeleteQC = async (checkId: string) => {
    if (!window.confirm('Delete this quality check?')) return;
    try {
      await delete_quality_check(checkId);
      setQualityChecks(prev => prev.filter(q => q.id !== checkId));
      setToast('Quality check deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateIssue = async (data: IssueCreate) => {
    try {
      await create_issue(data);
      setShowIssueModal(false);
      const iss = await list_issues({ module_id: id });
      setIssues(iss.items);
      setToast('Issue created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDeleteIssue = async (issueId: string) => {
    if (!window.confirm('Delete this issue?')) return;
    try {
      await delete_issue(issueId);
      setIssues(prev => prev.filter(i => i.id !== issueId));
      setToast('Issue deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!module) return <div className="empty-state"><div className="empty-state-text">Module not found</div></div>;
  const getStatusPill = (status: ModuleStatus) => {
    const colors: Record<ModuleStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', validated: 'pill-green' };
    return colors[status];
  };
  const getComplexityPill = (complexity: Complexity) => {
    const colors: Record<Complexity, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return colors[complexity];
  };
  const qcColumns: Column<QualityCheckResponse>[] = [
    { key: 'check_type', header: 'Type', render: (v) => (v as string).replace('_', ' ') },
    { key: 'passed', header: 'Result', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Passed' : 'Failed'}</span> },
    { key: 'metric_value', header: 'Value', render: (v) => v !== null ? String(v) : '-' },
    { key: 'threshold', header: 'Threshold', render: (v) => v !== null ? String(v) : '-' },
    { key: 'executed_at', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const issueColumns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => {
      const colors: Record<IssueSeverity, string> = { critical: 'pill-red', major: 'pill-orange', minor: 'pill-gray' };
      return <span className={`pill ${colors[v as IssueSeverity]}`}>{v as string}</span>;
    }},
    { key: 'status', header: 'Status', render: (v) => {
      const colors: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', wont_fix: 'pill-gray' };
      return <span className={`pill ${colors[v as string]}`}>{(v as string).replace('_', ' ')}</span>;
    }},
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/modules')} style={{ cursor: 'pointer' }}>← Back to Modules</a>
      <div className="page-header">
        <h1 className="page-title">{module.name}</h1>
        <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit Module</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(module.status)}`}>{module.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value"><span className="wave-badge">Wave {module.wave}</span></div></div>
          <div className="detail-item"><div className="detail-label">Complexity</div><div className="detail-value"><span className={`pill ${getComplexityPill(module.complexity)}`}>{module.complexity}</span></div></div>
          <div className="detail-item"><div className="detail-label">Lines of Code</div><div className="detail-value">{module.lines_of_code.toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{module.progress}%<div className="progress-bar" style={{ marginTop: 4, maxWidth: 150 }}><div className="progress-fill" style={{ width: `${module.progress}%` }} /></div></div></div>
          <div className="detail-item"><div className="detail-label">Smart Pointer Adoption</div><div className="detail-value">{module.smart_pointer_adoption.toFixed(1)}%</div></div>
          <div className="detail-item"><div className="detail-label">STL Adoption</div><div className="detail-value">{module.stl_adoption.toFixed(1)}%</div></div>
          <div className="detail-item"><div className="detail-label">Test Coverage</div><div className="detail-value">{module.test_coverage.toFixed(1)}%</div></div>
        </div>
        {module.description && <div style={{ marginTop: 16 }}><div className="detail-label">Description</div><div>{module.description}</div></div>}
        {module.dependencies && module.dependencies.length > 0 && (
          <div style={{ marginTop: 16 }}><div className="detail-label">Dependencies</div><div>{module.dependencies.join(', ')}</div></div>
        )}
        {module.notes && <div style={{ marginTop: 16 }}><div className="detail-label">Notes</div><div>{module.notes}</div></div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 32 }}>
        <h2 className="section-title" style={{ margin: 0 }}>Quality Checks</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowQCModal(true)}>+ Add Quality Check</button>
      </div>
      <div style={{ marginTop: 16 }}>
        <DataTable data={qualityChecks} columns={qcColumns} keyField="id" actions={(row) => (
          <button className="icon-btn danger" onClick={() => handleDeleteQC(row.id)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
          </button>
        )} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 32 }}>
        <h2 className="section-title" style={{ margin: 0 }}>Issues</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowIssueModal(true)}>+ Add Issue</button>
      </div>
      <div style={{ marginTop: 16 }}>
        <DataTable data={issues} columns={issueColumns} keyField="id" actions={(row) => (
          <button className="icon-btn danger" onClick={() => handleDeleteIssue(row.id)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
          </button>
        )} />
      </div>
      {showEditModal && <EditModuleModal module={module} onClose={() => setShowEditModal(false)} onSubmit={handleUpdate} />}
      {showQCModal && <CreateQCModal moduleId={module.id} onClose={() => setShowQCModal(false)} onSubmit={handleCreateQC} />}
      {showIssueModal && <CreateIssueModal moduleId={module.id} onClose={() => setShowIssueModal(false)} onSubmit={handleCreateIssue} />}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
function EditModuleModal({ module, onClose, onSubmit }: { module: ModuleResponse; onClose: () => void; onSubmit: (data: ModuleUpdate) => void }) {
  const [form, setForm] = useState<ModuleUpdate>({
    description: module.description || '',
    status: module.status,
    progress: module.progress,
    smart_pointer_adoption: module.smart_pointer_adoption,
    stl_adoption: module.stl_adoption,
    test_coverage: module.test_coverage,
    notes: module.notes || '',
  });
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(form); };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Edit Module</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Status</label>
              <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ModuleStatus }))}>
                {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Progress (%)</label>
              <input type="number" className="form-input" min={0} max={100} value={form.progress} onChange={e => setForm(f => ({ ...f, progress: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Smart Pointer Adoption (%)</label>
              <input type="number" className="form-input" min={0} max={100} step="0.1" value={form.smart_pointer_adoption} onChange={e => setForm(f => ({ ...f, smart_pointer_adoption: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">STL Adoption (%)</label>
              <input type="number" className="form-input" min={0} max={100} step="0.1" value={form.stl_adoption} onChange={e => setForm(f => ({ ...f, stl_adoption: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Test Coverage (%)</label>
              <input type="number" className="form-input" min={0} max={100} step="0.1" value={form.test_coverage} onChange={e => setForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function CreateQCModal({ moduleId, onClose, onSubmit }: { moduleId: string; onClose: () => void; onSubmit: (data: QualityCheckCreate) => void }) {
  const [form, setForm] = useState<QualityCheckCreate>({ module_id: moduleId, check_type: 'compilation', passed: true });
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(form); };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Record Quality Check</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Check Type</label>
              <select className="form-select" value={form.check_type} onChange={e => setForm(f => ({ ...f, check_type: e.target.value as CheckType }))}>
                {CHECK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-checkbox"><input type="checkbox" checked={form.passed} onChange={e => setForm(f => ({ ...f, passed: e.target.checked }))} /> Passed</label>
            </div>
            <div className="form-group">
              <label className="form-label">Metric Value</label>
              <input type="number" className="form-input" step="0.01" value={form.metric_value ?? ''} onChange={e => setForm(f => ({ ...f, metric_value: e.target.value ? Number(e.target.value) : null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Threshold</label>
              <input type="number" className="form-input" step="0.01" value={form.threshold ?? ''} onChange={e => setForm(f => ({ ...f, threshold: e.target.value ? Number(e.target.value) : null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Details</label>
              <textarea className="form-textarea" value={form.details || ''} onChange={e => setForm(f => ({ ...f, details: e.target.value }))} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Record</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function CreateIssueModal({ moduleId, onClose, onSubmit }: { moduleId: string; onClose: () => void; onSubmit: (data: IssueCreate) => void }) {
  const [form, setForm] = useState<IssueCreate>({ module_id: moduleId, title: '', severity: 'minor' });
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(form); };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Report Issue</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Severity</label>
              <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as IssueSeverity }))}>
                {ISSUE_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Issue Type</label>
              <select className="form-select" value={form.issue_type || 'other'} onChange={e => setForm(f => ({ ...f, issue_type: e.target.value as IssueType }))}>
                {ISSUE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}