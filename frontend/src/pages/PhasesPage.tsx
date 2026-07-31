import { useState, useEffect } from 'react';
import { list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { PhaseResponse, PhaseCreate, PhaseUpdate, PhaseStatus } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<PhaseStatus, string> = {
  not_started: 'pill-gray',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  blocked: 'pill-red',
};
export default function PhasesPage() {
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PhaseResponse | null>(null);
  const [formCreate, setFormCreate] = useState<PhaseCreate>({ name: '', phase_number: 0, planned_start_date: '', planned_end_date: '' });
  const [formUpdate, setFormUpdate] = useState<PhaseUpdate & { phase_number?: number }>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_phases({ status: statusFilter || undefined });
      setPhases(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [statusFilter]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditing(null);
    setFormCreate({ name: '', phase_number: phases.length + 1, planned_start_date: '', planned_end_date: '' });
    setModalOpen(true);
  };
  const openEdit = (phase: PhaseResponse) => {
    setEditing(phase);
    setFormUpdate({
      name: phase.name,
      phase_number: phase.phase_number,
      description: phase.description || '',
      planned_start_date: phase.planned_start_date,
      planned_end_date: phase.planned_end_date,
      target_components: phase.target_components,
      status: phase.status,
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) {
        const { phase_number, ...updatePayload } = formUpdate;
        void phase_number;
        await update_phase(editing.id, updatePayload);
        setToast('Phase updated successfully');
      } else {
        await create_phase(formCreate);
        setToast('Phase created successfully');
      }
      setModalOpen(false);
      loadData();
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
      setToast('Phase deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<PhaseResponse>[] = [
    { key: 'phase_number', header: '#' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as PhaseStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'planned_start_date', header: 'Start Date' },
    { key: 'planned_end_date', header: 'End Date' },
    { key: 'progress_percent', header: 'Progress', render: (v, row) => (
      <div style={{ minWidth: '100px' }}>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${row.progress_percent}%` }} />
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{row.progress_percent}%</span>
      </div>
    )},
    { key: 'migrated_components', header: 'Migrated', render: (v, row) => `${row.migrated_components}/${row.target_components}` },
  ];
  const currentName = editing ? (formUpdate.name ?? '') : formCreate.name;
  const currentPhaseNumber = editing ? (formUpdate.phase_number ?? 0) : formCreate.phase_number;
  const currentDescription = editing ? (formUpdate.description ?? '') : (formCreate.description ?? '');
  const currentStartDate = editing ? (formUpdate.planned_start_date ?? '') : formCreate.planned_start_date;
  const currentEndDate = editing ? (formUpdate.planned_end_date ?? '') : formCreate.planned_end_date;
  const currentTargetComponents = editing ? (formUpdate.target_components ?? 0) : (formCreate.target_components ?? 0);
  const updateField = (field: string, value: string | number) => {
    if (editing) {
      setFormUpdate({ ...formUpdate, [field]: value });
    } else {
      setFormCreate({ ...formCreate, [field]: value });
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Phases</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Phase</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {PHASE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={phases}
          columns={columns}
          loading={loading}
          emptyMessage="No phases found."
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )}
        />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Phase' : 'Create Phase'}</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={currentName} onChange={(e) => updateField('name', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase Number <span className="required">*</span></label>
                <input className="form-input" type="number" value={currentPhaseNumber} onChange={(e) => updateField('phase_number', Number(e.target.value))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={currentDescription} onChange={(e) => updateField('description', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Planned Start Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={currentStartDate} onChange={(e) => updateField('planned_start_date', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Planned End Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={currentEndDate} onChange={(e) => updateField('planned_end_date', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Components</label>
                <input className="form-input" type="number" value={currentTargetComponents} onChange={(e) => updateField('target_components', Number(e.target.value))} />
              </div>
              {editing && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={formUpdate.status || editing.status} onChange={(e) => setFormUpdate({ ...formUpdate, status: e.target.value as PhaseStatus })}>
                    {PHASE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !currentName || !currentStartDate || !currentEndDate}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}