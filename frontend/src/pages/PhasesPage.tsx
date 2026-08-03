import { useState, useEffect } from 'react';
import { list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { PhaseResponse, PhaseCreate, PhaseUpdate, PhaseStatus } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<PhaseStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
export default function PhasesPage() {
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseResponse | null>(null);
  const [form, setForm] = useState<PhaseCreate>({ phase_number: 1, name: '', start_month: 1, end_month: 1, status: 'not_started', progress_percent: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async () => {
    try {
      setLoading(true);
      const data = await list_phases({ status: statusFilter || undefined });
      setPhases(data);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [statusFilter]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setEditingPhase(null); setForm({ phase_number: phases.length + 1, name: '', start_month: 1, end_month: 1, status: 'not_started', progress_percent: 0 }); setModalOpen(true); };
  const openEdit = (p: PhaseResponse) => { setEditingPhase(p); setForm({ phase_number: p.phase_number, name: p.name, description: p.description || undefined, start_month: p.start_month, end_month: p.end_month, status: p.status, progress_percent: p.progress_percent, objectives: p.objectives || undefined }); setModalOpen(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingPhase) {
        const updated = await update_phase(editingPhase.id, form as PhaseUpdate);
        setPhases(prev => prev.map(p => p.id === updated.id ? updated : p));
        setToast('Phase updated');
      } else {
        const created = await create_phase(form);
        setPhases(prev => [...prev, created]);
        setToast('Phase created');
      }
      setModalOpen(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_phase(id);
      setPhases(prev => prev.filter(p => p.id !== id));
      setToast('Phase deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (p: PhaseResponse, newStatus: PhaseStatus) => {
    try {
      const updated = await update_phase(p.id, { status: newStatus });
      setPhases(prev => prev.map(x => x.id === updated.id ? updated : x));
      setStatusDropdown(null);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<PhaseResponse>[] = [
    { key: 'phase_number', header: '#' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill ${statusColors[row.status]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{row.status.replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="pill-dropdown">{PHASE_STATUS_OPTIONS.map(s => <div key={s} className="pill-option" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>)}</div>
        )}
      </div>
    )},
    { key: 'start_month', header: 'Start', render: v => `Month ${v}` },
    { key: 'end_month', header: 'End', render: v => `Month ${v}` },
    { key: 'progress_percent', header: 'Progress', render: (_, row) => (
      <div style={{ minWidth: '100px' }}>
        <div className="progress-bar"><div className={`progress-fill ${row.progress_percent === 100 ? 'complete' : ''}`} style={{ width: `${row.progress_percent}%` }} /></div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{row.progress_percent}%</span>
      </div>
    )},
    { key: 'task_count', header: 'Tasks' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Phases</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Phase</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">{error}</div> : (
          <DataTable data={phases} columns={columns} keyField="id" actions={row => (
            <>
              <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingPhase ? 'Edit Phase' : 'Create Phase'}</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Phase Number <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.phase_number} onChange={e => setForm({ ...form, phase_number: Number(e.target.value) })} min={1} max={10} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={1000} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Start Month <span className="required">*</span></label>
                    <input type="number" className="form-input" value={form.start_month} onChange={e => setForm({ ...form, start_month: Number(e.target.value) })} min={1} max={24} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Month <span className="required">*</span></label>
                    <input type="number" className="form-input" value={form.end_month} onChange={e => setForm({ ...form, end_month: Number(e.target.value) })} min={1} max={24} required />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as PhaseStatus })}>
                      {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Progress %</label>
                    <input type="number" className="form-input" value={form.progress_percent ?? 0} onChange={e => setForm({ ...form, progress_percent: Number(e.target.value) })} min={0} max={100} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Objectives</label>
                  <textarea className="form-textarea" value={form.objectives || ''} onChange={e => setForm({ ...form, objectives: e.target.value })} maxLength={2000} />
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