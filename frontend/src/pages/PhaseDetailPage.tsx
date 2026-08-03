import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_phase, update_phase, list_modules } from '../api-client';
import type { PhaseResponse, PhaseUpdate, ModuleResponse } from '../types';
import { PHASE_STATUS_OPTIONS, MODULE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string) {
  const map: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getModuleStatusPill(status: string) {
  const map: Record<string, string> = { pending: 'pill-gray', migrating: 'pill-yellow', testing: 'pill-blue', completed: 'pill-green', rolled_back: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
export default function PhaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<PhaseResponse | null>(null);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PhaseUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [phaseData, modulesData] = await Promise.all([get_phase(id), list_modules({ phase_id: id, page_size: 100 })]);
        setPhase(phaseData);
        setModules(modulesData.items);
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
    if (!phase) return;
    setForm({ name: phase.name, description: phase.description, planned_start_date: phase.planned_start_date, planned_end_date: phase.planned_end_date, actual_start_date: phase.actual_start_date, actual_end_date: phase.actual_end_date, status: phase.status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_phase(id, form);
      setPhase(updated);
      setToast('Phase updated successfully');
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const moduleColumns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getModuleStatusPill(v as string) },
    { key: 'angular_loc', header: 'Angular LOC' },
    { key: 'react_loc', header: 'React LOC' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${(v as number).toFixed(1)}%` },
  ];
  if (loading) return <div className="loading">Loading phase details...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!phase) return <div className="error-message">Phase not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{phase.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Phase</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Phase Number</div>
            <div className="detail-value">{phase.phase_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(phase.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Modules</div>
            <div className="detail-value">{phase.module_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Planned Start</div>
            <div className="detail-value">{formatDate(phase.planned_start_date)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Planned End</div>
            <div className="detail-value">{formatDate(phase.planned_end_date)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Start</div>
            <div className="detail-value">{formatDate(phase.actual_start_date)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual End</div>
            <div className="detail-value">{formatDate(phase.actual_end_date)}</div>
          </div>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <div className="detail-label">Description</div>
          <div className="detail-value">{phase.description}</div>
        </div>
      </div>
      <h2 className="section-title">Modules in this Phase</h2>
      <div className="card">
        <DataTable data={modules} columns={moduleColumns} keyExtractor={(m) => m.id} onRowClick={(m) => navigate(`/modules/${m.id}`)} />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Phase</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description <span className="required">*</span></label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} required maxLength={1000} />
                </div>
                <div className="form-group">
                  <label className="form-label">Planned Start Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.planned_start_date || ''} onChange={(e) => setForm({ ...form, planned_start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Planned End Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.planned_end_date || ''} onChange={(e) => setForm({ ...form, planned_end_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Start Date</label>
                  <input type="date" className="form-input" value={form.actual_start_date || ''} onChange={(e) => setForm({ ...form, actual_start_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual End Date</label>
                  <input type="date" className="form-input" value={form.actual_end_date || ''} onChange={(e) => setForm({ ...form, actual_end_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PhaseUpdate['status'] })} required>
                    {PHASE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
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