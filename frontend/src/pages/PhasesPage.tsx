import { useState, useEffect } from 'react';
import { list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { PhaseResponse, PhaseCreate, PhaseUpdate, PhaseStatus } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getStatusPillClass(status: PhaseStatus): string {
  switch (status) {
    case 'not_started': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}
export default function PhasesPage() {
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<PhaseStatus | ''>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<PhaseCreate>({
    phase_number: 0,
    name: '',
    description: '',
    duration_weeks: 1,
    traffic_percent: 0,
    target_test_coverage: undefined,
    target_lighthouse_score: undefined,
    target_accessibility_percent: undefined,
    start_date: '',
    status: 'not_started',
  });
  const fetchPhases = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_phases({ status: statusFilter || undefined });
      setPhases(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchPhases();
  }, [statusFilter]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditingPhase(null);
    setForm({
      phase_number: 0,
      name: '',
      description: '',
      duration_weeks: 1,
      traffic_percent: 0,
      target_test_coverage: undefined,
      target_lighthouse_score: undefined,
      target_accessibility_percent: undefined,
      start_date: '',
      status: 'not_started',
    });
    setModalOpen(true);
  };
  const openEditModal = (phase: PhaseResponse) => {
    setEditingPhase(phase);
    setForm({
      phase_number: phase.phase_number,
      name: phase.name,
      description: phase.description || '',
      duration_weeks: phase.duration_weeks,
      traffic_percent: phase.traffic_percent,
      target_test_coverage: phase.target_test_coverage ?? undefined,
      target_lighthouse_score: phase.target_lighthouse_score ?? undefined,
      target_accessibility_percent: phase.target_accessibility_percent ?? undefined,
      start_date: phase.start_date || '',
      status: phase.status,
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingPhase) {
        const updateData: PhaseUpdate = {
          name: form.name,
          description: form.description || undefined,
          duration_weeks: form.duration_weeks,
          traffic_percent: form.traffic_percent,
          target_test_coverage: form.target_test_coverage,
          target_lighthouse_score: form.target_lighthouse_score,
          target_accessibility_percent: form.target_accessibility_percent,
          start_date: form.start_date || undefined,
          status: form.status,
        };
        const updated = await update_phase(editingPhase.id, updateData);
        setPhases(phases.map(p => p.id === updated.id ? updated : p));
        setToast('Phase updated successfully');
      } else {
        const created = await create_phase(form);
        setPhases([...phases, created]);
        setToast('Phase created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this phase?')) return;
    try {
      await delete_phase(id);
      setPhases(phases.filter(p => p.id !== id));
      setToast('Phase deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<PhaseResponse>[] = [
    { key: 'phase_number', header: 'Phase #' },
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={getStatusPillClass(v as PhaseStatus)}>{String(v).replace('_', ' ')}</span>,
    },
    { key: 'duration_weeks', header: 'Duration (weeks)' },
    { key: 'traffic_percent', header: 'Traffic %' },
    {
      key: 'progress_percent',
      header: 'Progress %',
      render: (v, row) => (
        <div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${row.progress_percent}%` }}></div></div>
          <div className="progress-text">{row.progress_percent}%</div>
        </div>
      ),
    },
    { key: 'feature_count', header: 'Features' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Phases</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Phase</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value as PhaseStatus | '')}>
            <option value="">All</option>
            {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="card"><div className="card-body"><span className="loading-spinner"></span> Loading...</div></div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : (
        <DataTable
          data={phases}
          columns={columns}
          keyField="id"
          actions={(row) => (
            <>
              <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
              <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )}
        />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPhase ? 'Edit Phase' : 'Create Phase'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Phase Number <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.phase_number} onChange={e => setForm({ ...form, phase_number: Number(e.target.value) })} required min={0} max={10} disabled={!!editingPhase} />
                </div>
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={1000} />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (weeks) <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.duration_weeks} onChange={e => setForm({ ...form, duration_weeks: Number(e.target.value) })} required min={1} max={52} />
                </div>
                <div className="form-group">
                  <label className="form-label">Traffic % <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.traffic_percent} onChange={e => setForm({ ...form, traffic_percent: Number(e.target.value) })} required min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Test Coverage (%)</label>
                  <input type="number" className="form-input" value={form.target_test_coverage ?? ''} onChange={e => setForm({ ...form, target_test_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Lighthouse Score</label>
                  <input type="number" className="form-input" value={form.target_lighthouse_score ?? ''} onChange={e => setForm({ ...form, target_lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Accessibility (%)</label>
                  <input type="number" className="form-input" value={form.target_accessibility_percent ?? ''} onChange={e => setForm({ ...form, target_accessibility_percent: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as PhaseStatus })}>
                    {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingPhase ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}