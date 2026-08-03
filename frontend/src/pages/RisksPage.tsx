import { useState, useEffect } from 'react';
import { list_risks, create_risk, update_risk, delete_risk, list_team_members } from '../api-client';
import type { RiskResponse, RiskCreate, RiskUpdate, RiskListParams, TeamMemberResponse, RiskSeverity, RiskStatus } from '../types';
import { RISK_SEVERITY_OPTIONS, RISK_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function RisksPage() {
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RiskListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingRisk, setEditingRisk] = useState<RiskResponse | null>(null);
  const [form, setForm] = useState<RiskCreate>({
    title: '',
    description: '',
    severity: 'low',
    status: 'identified',
    probability: 1,
    impact: 1,
    mitigation_strategy: '',
    owner_id: null,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: RiskListParams) => {
    try {
      setLoading(true);
      const data = await list_risks(params);
      setRisks(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const data = await list_team_members({ page_size: 100 });
      setTeamMembers(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadTeamMembers();
  }, [filters.severity, filters.status]);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => { loadData(filters); }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [filters.search]);

  const handleCreate = async () => {
    try {
      const created = await create_risk(form);
      setRisks([...risks, created]);
      setShowModal(false);
      resetForm();
      setToast('Risk created successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleUpdate = async () => {
    if (!editingRisk) return;
    try {
      const updated = await update_risk(editingRisk.id, form as RiskUpdate);
      setRisks(risks.map((r) => (r.id === updated.id ? updated : r)));
      setShowModal(false);
      setEditingRisk(null);
      resetForm();
      setToast('Risk updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this risk?')) return;
    try {
      await delete_risk(id);
      setRisks(risks.filter((r) => r.id !== id));
      setToast('Risk deleted successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const openEditModal = (risk: RiskResponse) => {
    setEditingRisk(risk);
    setForm({
      title: risk.title,
      description: risk.description || '',
      severity: risk.severity,
      status: risk.status,
      probability: risk.probability,
      impact: risk.impact,
      mitigation_strategy: risk.mitigation_strategy || '',
      owner_id: risk.owner_id,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      title: '', description: '', severity: 'low', status: 'identified', probability: 1, impact: 1, mitigation_strategy: '', owner_id: null,
    });
  };

  const getSeverityPill = (s: RiskSeverity) => {
    const colors: Record<RiskSeverity, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[s]}`}>{s}</span>;
  };

  const getStatusPill = (s: RiskStatus) => {
    const colors: Record<RiskStatus, string> = { identified: 'pill-gray', mitigating: 'pill-blue', resolved: 'pill-green', accepted: 'pill-purple' };
    return <span className={`pill ${colors[s]}`}>{s}</span>;
  };

  const getRiskScoreClass = (score: number) => {
    if (score <= 5) return 'low';
    if (score <= 10) return 'medium';
    if (score <= 15) return 'high';
    return 'critical';
  };

  const columns: Column<RiskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(v as RiskSeverity) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as RiskStatus) },
    { key: 'probability', header: 'Probability' },
    { key: 'impact', header: 'Impact' },
    { key: 'risk_score', header: 'Score', render: (v, row) => <span className={`risk-score ${getRiskScoreClass(row.risk_score)}`}>{v}</span> },
    { key: 'owner_name', header: 'Owner', render: (v) => v || '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Risks</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingRisk(null); setShowModal(true); }}>
          + Add Risk
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search risks..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={(e) => setFilters({ ...filters, severity: (e.target.value as RiskSeverity) || undefined })}
        >
          <option value="">All Severity</option>
          {RISK_SEVERITY_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: (e.target.value as RiskStatus) || undefined })}
        >
          <option value="">All Status</option>
          {RISK_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : risks.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-title">No risks found</div>
          <p>Add your first risk to start tracking</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowModal(true)}>
            + Add Risk
          </button>
        </div>
      ) : (
        <DataTable<RiskResponse> data={risks} columns={columns} keyField="id" />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingRisk ? 'Edit Risk' : 'Add Risk'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as RiskSeverity })}>
                  {RISK_SEVERITY_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as RiskStatus })}>
                  {RISK_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Probability (1-5)</label>
                <input type="number" min="1" max="5" className="form-input" value={form.probability} onChange={(e) => setForm({ ...form, probability: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Impact (1-5)</label>
                <input type="number" min="1" max="5" className="form-input" value={form.impact} onChange={(e) => setForm({ ...form, impact: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Mitigation Strategy</label>
                <textarea className="form-textarea" value={form.mitigation_strategy} onChange={(e) => setForm({ ...form, mitigation_strategy: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <select className="form-select" value={form.owner_id || ''} onChange={(e) => setForm({ ...form, owner_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingRisk ? handleUpdate : handleCreate}>
                {editingRisk ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}