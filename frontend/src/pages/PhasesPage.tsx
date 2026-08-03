import { useState, useEffect } from 'react';
import { list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { PhaseResponse, PhaseCreate, PhaseUpdate, PhaseStatus } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<PhaseStatus, string> = {
  not_started: 'pill-gray',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  blocked: 'pill-red'
};
export default function PhasesPage() {
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseResponse | null>(null);
  const [form, setForm] = useState<PhaseCreate>({ phase_number: 0, name: '', start_date: '', end_date: '', status: 'not_started', target_components: 0 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadPhases = async () => {
    setLoading(true);
    try {
      const data = await list_phases(statusFilter ? { status: statusFilter as PhaseStatus } : {});
      setPhases(data);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadPhases(); }, [statusFilter]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = () => {
    setEditingPhase(null);
    setForm({ phase_number: 0, name: '', start_date: '', end_date: '', status: 'not_started', target_components: 0 });
    setShowModal(true);
  };
  const handleEdit = (phase: PhaseResponse) => {
    setEditingPhase(phase);
    setForm({
      phase_number: phase.phase_number,
      name: phase.name,
      description: phase.description || '',
      start_date: phase.start_date,
      end_date: phase.end_date,
      status: phase.status,
      target_components: phase.target_components
    });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this phase?')) return;
    try {
      await delete_phase(id);
      setPhases(phases.filter(p => p.id !== id));
      showToast('Phase deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPhase) {
        const updateData: PhaseUpdate = { name: form.name, description: form.description, start_date: form.start_date, end_date: form.end_date, status: form.status, target_components: form.target_components };
        const updated = await update_phase(editingPhase.id, updateData);
        setPhases(phases.map(p => p.id === updated.id ? updated : p));
        showToast('Phase updated', 'success');
      } else {
        const created = await create_phase(form);
        setPhases([...phases, created]);
        showToast('Phase created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<PhaseResponse>[] = [
    { key: 'phase_number', header: 'Phase #' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as PhaseStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'progress_percentage', header: 'Progress', render: (v, row) => (
      <div>
        <div className="progress-bar" style={{ width: 80 }}>
          <div className="progress-fill" style={{ width: `${Number(v)}%` }} />
        </div>
        <span style={{ fontSize: 12 }}>{Number(v).toFixed(0)}%</span>
      </div>
    )},
    { key: 'target_components', header: 'Target' },
    { key: 'migrated_components', header: 'Migrated' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => handleEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Phases</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Phase</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable data={phases} columns={columns} loading={loading} emptyMessage="No phases found. Create your first phase!" />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPhase ? 'Edit Phase' : 'Create Phase'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Phase Number</label>
                  <input type="number" className="form-input" value={form.phase_number} onChange={e => setForm({ ...form, phase_number: Number(e.target.value) })} required min={0} max={10} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={1000} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input type="date" className="form-input" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as PhaseStatus })}>
                    {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Components</label>
                  <input type="number" className="form-input" value={form.target_components || 0} onChange={e => setForm({ ...form, target_components: Number(e.target.value) })} min={0} />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingPhase ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}