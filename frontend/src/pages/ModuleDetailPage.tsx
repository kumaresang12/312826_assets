import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_test_runs, list_phases } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TestRunResponse, PhaseResponse } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function getStatusPill(status: string) {
  const map: Record<string, string> = { pending: 'pill-gray', migrating: 'pill-yellow', testing: 'pill-blue', completed: 'pill-green', rolled_back: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getPriorityPill(priority: string) {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${map[priority] || 'pill-gray'}`}>{priority}</span>;
}
function getResultPill(result: string) {
  const map: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', skipped: 'pill-gray' };
  return <span className={`pill ${map[result] || 'pill-gray'}`}>{result}</span>;
}
function getCoverageDisplay(coverage: number) {
  const color = coverage < 50 ? 'red' : coverage < 80 ? 'yellow' : 'green';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <div className="progress-bar" style={{ width: '80px' }}>
        <div className={`progress-fill ${color}`} style={{ width: `${coverage}%` }} />
      </div>
      <span>{coverage.toFixed(1)}%</span>
    </div>
  );
}
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [testRuns, setTestRuns] = useState<TestRunResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [moduleData, runsData, phasesData] = await Promise.all([get_module(id), list_test_runs({ module_id: id, page_size: 50 }), list_phases()]);
        setModule(moduleData);
        setTestRuns(runsData.items);
        setPhases(phasesData);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEditModal = () => {
    if (!module) return;
    setForm({ name: module.name, description: module.description || '', phase_id: module.phase_id, priority: module.priority, angular_loc: module.angular_loc, react_loc: module.react_loc, test_coverage: module.test_coverage, status: module.status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_module(id, form);
      setModule(updated);
      setToast('Module updated successfully');
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const testRunColumns: Column<TestRunResponse>[] = [
    { key: 'test_type', header: 'Type' },
    { key: 'result', header: 'Result', render: (v) => getResultPill(v as string) },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'executed_at', header: 'Executed', render: (v) => formatDate(v as string) },
  ];
  if (loading) return <div className="loading">Loading module details...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!module) return <div className="error-message">Module not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{module.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Module</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">{module.phase_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(module.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value">{getPriorityPill(module.priority)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular LOC</div>
            <div className="detail-value">{module.angular_loc.toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React LOC</div>
            <div className="detail-value">{module.react_loc.toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className="detail-value">{getCoverageDisplay(module.test_coverage)}</div>
          </div>
        </div>
        {module.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{module.description}</div>
          </div>
        )}
      </div>
      <h2 className="section-title">Test Run History</h2>
      <div className="card">
        <DataTable data={testRuns} columns={testRunColumns} keyExtractor={(r) => r.id} />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Module</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={500} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={form.phase_id || ''} onChange={(e) => setForm({ ...form, phase_id: e.target.value })} required>
                    {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority <span className="required">*</span></label>
                  <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as ModuleUpdate['priority'] })} required>
                    {MODULE_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular LOC</label>
                  <input type="number" className="form-input" value={form.angular_loc ?? ''} onChange={(e) => setForm({ ...form, angular_loc: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">React LOC</label>
                  <input type="number" className="form-input" value={form.react_loc ?? ''} onChange={(e) => setForm({ ...form, react_loc: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage %</label>
                  <input type="number" className="form-input" value={form.test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} step={0.1} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleUpdate['status'] })} required>
                    {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}