import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_task, update_migration_task, delete_migration_task, list_test_runs, create_test_run } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MigrationTaskResponse, MigrationTaskUpdate, TestRunResponse, TestRunCreate, TaskStatus, Priority, TestType, TestResult } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS, TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
const statusColors: Record<TaskStatus, string> = {
  pending: 'pill-gray', in_progress: 'pill-blue', code_review: 'pill-purple', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red'
};
const priorityColors: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
const resultColors: Record<TestResult, string> = { passed: 'pill-green', failed: 'pill-red', error: 'pill-orange', skipped: 'pill-gray' };
function formatDate(d: string): string {
  return new Date(d).toLocaleString();
}
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<MigrationTaskResponse | null>(null);
  const [testRuns, setTestRuns] = useState<TestRunResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [form, setForm] = useState<MigrationTaskUpdate>({});
  const [testForm, setTestForm] = useState<TestRunCreate>({ task_id: '', test_type: 'unit', result: 'passed' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [t, runs] = await Promise.all([
          get_migration_task(id),
          list_test_runs({ task_id: id, page_size: 100 })
        ]);
        setTask(t);
        setTestRuns(runs.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!task) return;
    setForm({
      name: task.name,
      description: task.description,
      source_file_path: task.source_file_path,
      target_file_path: task.target_file_path,
      priority: task.priority,
      status: task.status,
      assignee: task.assignee || undefined,
      notes: task.notes || undefined
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_migration_task(id, form);
      setTask(updated);
      setShowEditModal(false);
      showToast('Task updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !task) return;
    if (!window.confirm(`Delete task "${task.name}"?`)) return;
    try {
      await delete_migration_task(id);
      navigate('/tasks');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openAddTest = () => {
    setTestForm({ task_id: id!, test_type: 'unit', result: 'passed' });
    setShowTestModal(true);
  };
  const handleCreateTest = async () => {
    setSaving(true);
    try {
      const created = await create_test_run(testForm);
      setTestRuns(runs => [created, ...runs]);
      setShowTestModal(false);
      showToast('Test run recorded', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const testColumns: Column<TestRunResponse>[] = [
    { key: 'test_type', header: 'Type', render: v => <span className="pill pill-blue">{v as string}</span> },
    { key: 'result', header: 'Result', render: v => <span className={`pill ${resultColors[v as TestResult]}`}>{v as string}</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'duration_seconds', header: 'Duration', render: v => v ? `${v}s` : '-' },
    { key: 'executed_at', header: 'Executed', render: v => formatDate(v as string) }
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (!task) return <div className="empty-state"><h3>Task not found</h3></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{task.name}</h1>
          <div className="detail-meta">
            <span className={`pill ${statusColors[task.status]}`}>{task.status.replace('_', ' ')}</span>
            <span className={`pill ${priorityColors[task.priority]}`}>{task.priority}</span>
            <span>{task.project_name}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-item-label">Source File</div>
          <div className="detail-item-value">{task.source_file_path}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Target File</div>
          <div className="detail-item-value">{task.target_file_path}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Assignee</div>
          <div className="detail-item-value">{task.assignee || 'Unassigned'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Last Test Result</div>
          <div className="detail-item-value">
            {task.last_test_result ? <span className={`pill ${resultColors[task.last_test_result]}`}>{task.last_test_result}</span> : 'No tests'}
          </div>
        </div>
      </div>
      {task.description && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">Description</div>
          <div className="card-body">{task.description}</div>
        </div>
      )}
      {task.notes && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">Notes</div>
          <div className="card-body">{task.notes}</div>
        </div>
      )}
      <div className="section">
        <div className="page-header">
          <h2 className="section-title">Test Runs ({testRuns.length})</h2>
          <button className="btn btn-primary btn-sm" onClick={openAddTest}>+ Record Test Run</button>
        </div>
        <div className="card">
          {testRuns.length === 0 ? (
            <div className="empty-state">
              <h3>No test runs yet</h3>
              <p>Record test runs to track migration quality.</p>
              <button className="btn btn-primary" onClick={openAddTest}>+ Record Test Run</button>
            </div>
          ) : (
            <DataTable data={testRuns} columns={testColumns} getId={r => r.id} />
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Source File Path</label>
                <input className="form-input" value={form.source_file_path || ''} onChange={e => setForm(f => ({ ...f, source_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target File Path</label>
                <input className="form-input" value={form.target_file_path || ''} onChange={e => setForm(f => ({ ...f, target_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleUpdate}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showTestModal && (
        <div className="modal-overlay" onClick={() => setShowTestModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Run</h2>
              <button className="modal-close" onClick={() => setShowTestModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Test Type <span className="required">*</span></label>
                <select className="form-select" value={testForm.test_type} onChange={e => setTestForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Result <span className="required">*</span></label>
                <select className="form-select" value={testForm.result} onChange={e => setTestForm(f => ({ ...f, result: e.target.value as TestResult }))}>
                  {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Total Tests</label>
                <input type="number" className="form-input" value={testForm.total_tests || ''} onChange={e => setTestForm(f => ({ ...f, total_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Passed Tests</label>
                <input type="number" className="form-input" value={testForm.passed_tests || ''} onChange={e => setTestForm(f => ({ ...f, passed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Failed Tests</label>
                <input type="number" className="form-input" value={testForm.failed_tests || ''} onChange={e => setTestForm(f => ({ ...f, failed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" step="0.01" className="form-input" value={testForm.duration_seconds || ''} onChange={e => setTestForm(f => ({ ...f, duration_seconds: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Output Log</label>
                <textarea className="form-textarea" value={testForm.output_log || ''} onChange={e => setTestForm(f => ({ ...f, output_log: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Message</label>
                <textarea className="form-textarea" value={testForm.error_message || ''} onChange={e => setTestForm(f => ({ ...f, error_message: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTestModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleCreateTest}>{saving ? 'Recording...' : 'Record'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}