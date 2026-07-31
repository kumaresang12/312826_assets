import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_phases, create_phase, update_phase, delete_phase } from '../api-client';
import type { PhaseResponse, PhaseCreate, PhaseUpdate, PhaseListParams } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PhasesPage() {
  const navigate = useNavigate();
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PhaseListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<PhaseResponse | null>(null);
  const [createForm, setCreateForm] = useState<PhaseCreate>({ phase_number: 0, name: '', description: '', budget: 0, start_date: '', end_date: '', key_deliverables: '' });
  const [editForm, setEditForm] = useState<PhaseUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: PhaseListParams) => {
    setLoading(true);
    try {
      const data = await list_phases(params);
      setPhases(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_phase(createForm);
      setShowCreate(false);
      setCreateForm({ phase_number: 0, name: '', description: '', budget: 0, start_date: '', end_date: '', key_deliverables: '' });
      loadData(filters);
      setToast('Phase created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_phase(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Phase updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this phase?')) return;
    try {
      await delete_phase(id);
      loadData(filters);
      setToast('Phase deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (phase: PhaseResponse) => {
    setEditItem(phase);
    setEditForm({ name: phase.name, description: phase.description, budget: phase.budget, budget_spent: phase.budget_spent, start_date: phase.start_date, end_date: phase.end_date, status: phase.status, progress_percent: phase.progress_percent, key_deliverables: phase.key_deliverables || '' });
  };
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const formatCurrency = (val: number) => `$${val.toLocaleString()}`;
  const columns: Column<PhaseResponse>[] = [
    { key: 'phase_number', header: 'Phase #' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'progress_percent', header: 'Progress', render: (v) => <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${v}%` }} /></div><span>{v}%</span></div> },
    { key: 'budget', header: 'Budget', render: (v) => formatCurrency(v as number) },
    { key: 'budget_spent', header: 'Budget Spent', render: (v) => formatCurrency(v as number) },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => navigate(`/phases/${row.id}`)} title="View"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Phases</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Phase</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All Statuses</option>
            {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        <DataTable data={phases} columns={columns} loading={loading} emptyMessage="No phases found." />
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Phase</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phase Number <span className="required">*</span></label>
                  <input type="number" className="form-input" value={createForm.phase_number} onChange={(e) => setCreateForm({ ...createForm, phase_number: Number(e.target.value) })} min={0} max={10} />
                </div>
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Budget <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.budget} onChange={(e) => setCreateForm({ ...createForm, budget: Number(e.target.value) })} min={0} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={createForm.start_date} onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={createForm.end_date} onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Key Deliverables</label>
                <textarea className="form-textarea" value={createForm.key_deliverables || ''} onChange={(e) => setCreateForm({ ...createForm, key_deliverables: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Phase</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Budget <span className="required">*</span></label>
                  <input type="number" className="form-input" value={editForm.budget || 0} onChange={(e) => setEditForm({ ...editForm, budget: Number(e.target.value) })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Budget Spent</label>
                  <input type="number" className="form-input" value={editForm.budget_spent || 0} onChange={(e) => setEditForm({ ...editForm, budget_spent: Number(e.target.value) })} min={0} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={editForm.start_date || ''} onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={editForm.end_date || ''} onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={editForm.status || 'not_started'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as PhaseUpdate['status'] })}>
                    {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress % <span className="required">*</span></label>
                  <input type="number" className="form-input" value={editForm.progress_percent || 0} onChange={(e) => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} min={0} max={100} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Key Deliverables</label>
                <textarea className="form-textarea" value={editForm.key_deliverables || ''} onChange={(e) => setEditForm({ ...editForm, key_deliverables: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}