import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_benchmarks_for_application } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, BenchmarkResponse, ApplicationStatus, Priority } from '../types';
import { APPLICATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusPillClass = (status: ApplicationStatus) => {
  const map: Record<ApplicationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-green', rolled_back: 'pill-red' };
  return map[status] || 'pill-gray';
};
const priorityPillClass = (p: Priority) => {
  const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p] || 'pill-gray';
};
const benchmarkStatusPillClass = (s: string) => {
  const map: Record<string, string> = { passed: 'pill-green', within_threshold: 'pill-yellow', failed: 'pill-red' };
  return map[s] || 'pill-gray';
};

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [benchmarks, setBenchmarks] = useState<BenchmarkResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [appData, benchData] = await Promise.all([get_application(id), list_benchmarks_for_application(id)]);
        setApp(appData);
        setBenchmarks(benchData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!app) return;
    setEditForm({
      name: app.name,
      description: app.description || '',
      status: app.status,
      priority: app.priority,
      target_completion_date: app.target_completion_date || '',
      assigned_team: app.assigned_team || '',
      test_coverage_target: app.test_coverage_target,
      current_test_coverage: app.current_test_coverage ?? undefined,
      python_loc: app.python_loc ?? undefined
    });
    setShowEdit(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_application(id, editForm);
      setApp(updated);
      setShowEdit(false);
      setToast('Application updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const benchmarkColumns: Column<BenchmarkResponse>[] = [
    { key: 'benchmark_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'endpoint_or_job_name', header: 'Endpoint/Job' },
    { key: 'java_baseline_ms', header: 'Java (ms)', render: (v) => Number(v).toFixed(2) },
    { key: 'python_result_ms', header: 'Python (ms)', render: (v) => Number(v).toFixed(2) },
    { key: 'improvement_percentage', header: 'Improvement', render: (v) => {
      const num = Number(v);
      return <span className={num >= 0 ? 'improvement-positive' : 'improvement-negative'}>{num >= 0 ? '+' : ''}{num.toFixed(1)}%</span>;
    }},
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${benchmarkStatusPillClass(String(v))}`}>{String(v).replace('_', ' ')}</span> }
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!app) return <div className="error">Application not found</div>;

  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate('/applications')}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">{app.name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(app.status)}`}>{app.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill ${priorityPillClass(app.priority)}`}>{app.priority}</span></div></div>
          <div className="detail-item"><div className="detail-label">Java LOC</div><div className="detail-value">{app.java_loc.toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Python LOC</div><div className="detail-value">{app.python_loc?.toLocaleString() || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Test Coverage Target</div><div className="detail-value">{app.test_coverage_target}%</div></div>
          <div className="detail-item"><div className="detail-label">Current Test Coverage</div><div className="detail-value">{app.current_test_coverage !== null ? `${app.current_test_coverage}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Target Date</div><div className="detail-value">{app.target_completion_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Team</div><div className="detail-value">{app.assigned_team || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{app.description || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(app.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(app.updated_at).toLocaleString()}</div></div>
        </div>
      </div>
      <h2 className="section-title">Benchmarks</h2>
      <div className="card">
        <DataTable data={benchmarks} columns={benchmarkColumns} />
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Application</h2><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Target Date</label><input className="form-input" type="date" value={editForm.target_completion_date || ''} onChange={e => setEditForm(f => ({ ...f, target_completion_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Team</label><input className="form-input" value={editForm.assigned_team || ''} onChange={e => setEditForm(f => ({ ...f, assigned_team: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Coverage Target (%)</label><input className="form-input" type="number" value={editForm.test_coverage_target ?? ''} onChange={e => setEditForm(f => ({ ...f, test_coverage_target: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Current Coverage (%)</label><input className="form-input" type="number" value={editForm.current_test_coverage ?? ''} onChange={e => setEditForm(f => ({ ...f, current_test_coverage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Python LOC</label><input className="form-input" type="number" value={editForm.python_loc ?? ''} onChange={e => setEditForm(f => ({ ...f, python_loc: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}