import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_risks, create_risk, update_risk, delete_risk, list_phases } from '../api-client';
import type { RiskResponse, RiskCreate, RiskUpdate, RiskListParams, PhaseResponse } from '../types';
import { RISK_SEVERITY_OPTIONS, RISK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RisksPage() {
  const navigate = useNavigate();
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RiskListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<RiskResponse | null>(null);
  const [createForm, setCreateForm] = useState<RiskCreate>({ title: '', description: '', severity: 'medium' });
  const [editForm, setEditForm] = useState<RiskUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: RiskListParams) => {
    setLoading(true);
    try {
      const data = await list_risks(params);
      setRisks(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadPhases = async () => {
      try {
        const data = await list_phases({});
        setPhases(data);
      } catch (e) { /* ignore */ }
    };
    loadPhases();
  }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_risk(createForm);
      setShowCreate(false);
      setCreateForm({ title: '', description: '', severity: 'medium' });
      loadData(filters);
      setToast('Risk created successfully');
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
      await update_risk(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Risk updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this risk?')) return;
    try {
      await delete_risk(id);
      loadData(filters);
      setToast('Risk deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (risk: RiskResponse) => {
    setEditItem(risk);
    setEditForm({ title: risk.title, description: risk.description, severity: risk.severity, status: risk.status, phase_id: risk.phase_id || undefined, mitigation_plan: risk.mitigation_plan || '', owner: risk.owner || '' });
  };
  const getSeverityPill = (severity: string) => {
    const map: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${map[severity] || 'pill-gray'}`}>{severity}</span>;
  };
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { identified: 'pill-gray', mitigating: 'pill-blue', resolved: 'pill-green', accepted: 'pill-purple' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const columns: Column<RiskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(v as string) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'phase_name', header: 'Phase', render: (v) => v || '-' },
    { key: 'owner', header: 'Owner', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => navigate(`/risks/${row.id}`)} title="View"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Risks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Risk</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="select" value={filters.phase_id || ''} onChange={(e) => setFilters({ ...filters, phase_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Phases</option>
            {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="select" value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: e.target.value || undefined, page: 1 })}>
            <option value="">All Severities</option>
            {RISK_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {RISK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        <DataTable data={risks} columns={columns} loading={loading} emptyMessage="No risks found." />
        {totalPages > 1 && (
          <div className="pagination" style={{ padding: '1rem' }}>
            <span className="pagination-info">Showing {risks.length} of {total} risks</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Risk</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={createForm.severity} onChange={(e) => setCreateForm({ ...createForm, severity: e.target.value as RiskCreate['severity'] })}>
                    {RISK_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={createForm.phase_id || ''} onChange={(e) => setCreateForm({ ...createForm, phase_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Mitigation Plan</label>
                <textarea className="form-textarea" value={createForm.mitigation_plan || ''} onChange={(e) => setCreateForm({ ...createForm, mitigation_plan: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input type="text" className="form-input" value={createForm.owner || ''} onChange={(e) => setCreateForm({ ...createForm, owner: e.target.value })} />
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
              <h2 className="modal-title">Edit Risk</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={editForm.severity || 'medium'} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as RiskUpdate['severity'] })}>
                    {RISK_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={editForm.status || 'identified'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as RiskUpdate['status'] })}>
                    {RISK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={editForm.phase_id || ''} onChange={(e) => setEditForm({ ...editForm, phase_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Mitigation Plan</label>
                <textarea className="form-textarea" value={editForm.mitigation_plan || ''} onChange={(e) => setEditForm({ ...editForm, mitigation_plan: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input type="text" className="form-input" value={editForm.owner || ''} onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })} />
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