import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { PhaseResponse, PhaseCreate, PhaseUpdate } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string) {
  const map: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
export default function PhasesPage() {
  const navigate = useNavigate();
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseResponse | null>(null);
  const [form, setForm] = useState<PhaseCreate>({ phase_number: 0, name: '', description: '', planned_start_date: '', planned_end_date: '', status: 'not_started' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadPhases = async (status?: string) => {
    setLoading(true);
    try {
      const data = await list_phases({ status: status || undefined, sort_by: 'phase_number', order: 'asc' });
      setPhases(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadPhases(statusFilter); }, [statusFilter]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreateModal = () => {
    setEditingPhase(null);
    setForm({ phase_number: phases.length, name: '', description: '', planned_start_date: '', planned_end_date: '', status: 'not_started' });
    setShowModal(true);
  };
  const openEditModal = (phase: PhaseResponse) => {
    setEditingPhase(phase);
    setForm({ phase_number: phase.phase_number, name: phase.name, description: phase.description, planned_start_date: phase.planned_start_date, planned_end_date: phase.planned_end_date, status: phase.status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingPhase) {
        const updateData: PhaseUpdate = { name: form.name, description: form.description, planned_start_date: form.planned_start_date, planned_end_date: form.planned_end_date, status: form.status };
        const updated = await update_phase(editingPhase.id, updateData);
        setPhases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setToast('Phase updated successfully');
      } else {
        const created = await create_phase(form);
        setPhases((prev) => [...prev, created]);
        setToast('Phase created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (phase: PhaseResponse) => {
    if (!window.confirm(`Delete phase "${phase.name}"?`)) return;
    try {
      await delete_phase(phase.id);
      setPhases((prev) => prev.filter((p) => p.id !== phase.id));
      setToast('Phase deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<PhaseResponse>[] = [
    { key: 'phase_number', header: '#' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'planned_start_date', header: 'Start Date', render: (v) => formatDate(v as string) },
    { key: 'planned_end_date', header: 'End Date', render: (v) => formatDate(v as string) },
    { key: 'module_count', header: 'Modules' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Phases</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Phase</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {PHASE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading phases...</div> : error ? <div className="error-message">{error}</div> : (
          <DataTable data={phases} columns={columns} keyExtractor={(p) => p.id} onRowClick={(p) => navigate(`/phases/${p.id}`)} />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingPhase ? 'Edit Phase' : 'Create Phase'}</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Phase Number <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.phase_number} onChange={(e) => setForm({ ...form, phase_number: Number(e.target.value) })} required min={0} max={10} disabled={!!editingPhase} />
                </div>
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description <span className="required">*</span></label>
                  <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required maxLength={1000} />
                </div>
                <div className="form-group">
                  <label className="form-label">Planned Start Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.planned_start_date} onChange={(e) => setForm({ ...form, planned_start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Planned End Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.planned_end_date} onChange={(e) => setForm({ ...form, planned_end_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PhaseCreate['status'] })}>
                    {PHASE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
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