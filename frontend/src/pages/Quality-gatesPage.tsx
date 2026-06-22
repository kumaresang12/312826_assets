import { useState, useEffect } from 'react';
import { list_quality_gates, list_applications, create_quality_gate, update_quality_gate, delete_quality_gate } from '../api-client';
import type { QualityGateResponse, QualityGateCreate, QualityGateUpdate, QualityGateListParams, ApplicationResponse, GateType, Decision } from '../types';
import { GATE_TYPE_OPTIONS, DECISION_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
const GATE_TYPE_LABELS: Record<GateType, string> = {
  wave_readiness: 'Wave Readiness',
  dev_completion: 'Dev Completion',
  pre_cutover: 'Pre-Cutover',
  hypercare_closure: 'Hypercare Closure',
  handover: 'Handover',
};
const DECISION_PILL: Record<Decision, string> = {
  go: 'pill-green',
  no_go: 'pill-red',
  pending: 'pill-gray',
};
const DECISION_LABELS: Record<Decision, string> = {
  go: 'GO',
  no_go: 'NO GO',
  pending: 'PENDING',
};
export default function QualityGatesPage() {
  const [gates, setGates] = useState<QualityGateResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityGateListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<QualityGateResponse | null>(null);
  const [form, setForm] = useState<QualityGateCreate>({
    application_id: '',
    gate_type: 'wave_readiness',
    decision: 'pending',
  });
  const [saving, setSaving] = useState(false);
  const [decisionDropdown, setDecisionDropdown] = useState<string | null>(null);
  const loadData = async (params: QualityGateListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [gRes, aRes] = await Promise.all([list_quality_gates(params), list_applications({ page_size: 100 })]);
      setGates(gRes.items);
      setTotal(gRes.total);
      setApps(aRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({
      application_id: apps[0]?.id || '',
      gate_type: 'wave_readiness',
      decision: 'pending',
    });
    setShowModal(true);
  };
  const openEdit = (item: QualityGateResponse) => {
    setEditItem(item);
    setForm({
      application_id: item.application_id,
      gate_type: item.gate_type,
      decision: item.decision,
      decided_by: item.decided_by,
      evidence_summary: item.evidence_summary,
      blockers: item.blockers,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const { application_id, ...updateData } = form;
        const updated = await update_quality_gate(editItem.id, updateData as QualityGateUpdate);
        setGates((g) => g.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Quality gate updated');
      } else {
        const created = await create_quality_gate(form);
        setGates((g) => [created, ...g]);
        setTotal((t) => t + 1);
        setToast('Quality gate recorded');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this quality gate?')) return;
    try {
      await delete_quality_gate(id);
      setGates((g) => g.filter((x) => x.id !== id));
      setTotal((t) => t - 1);
      setToast('Quality gate deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDecisionChange = async (id: string, decision: Decision) => {
    try {
      const updated = await update_quality_gate(id, { decision });
      setGates((g) => g.map((x) => (x.id === id ? updated : x)));
      setToast('Decision updated');
    } catch (e) {
      setToast((e as Error).message);
    }
    setDecisionDropdown(null);
  };
  const columns: Column<QualityGateResponse>[] = [
    { key: 'application_name', header: 'Application', render: (v, row) => v || row.application_id.slice(0, 8) },
    { key: 'gate_type', header: 'Gate Type', render: (v) => GATE_TYPE_LABELS[v as GateType] },
    {
      key: 'decision',
      header: 'Decision',
      render: (_, row) => (
        <div className="status-dropdown">
          <span
            className={`pill ${DECISION_PILL[row.decision]}`}
            onClick={(e) => { e.stopPropagation(); setDecisionDropdown(decisionDropdown === row.id ? null : row.id); }}
          >
            {DECISION_LABELS[row.decision]}
          </span>
          {decisionDropdown === row.id && (
            <div className="status-menu">
              {DECISION_OPTIONS.map((d) => (
                <div key={d} className="status-option" onClick={(e) => { e.stopPropagation(); handleDecisionChange(row.id, d); }}>
                  {DECISION_LABELS[d]}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'decided_by', header: 'Decided By', render: (v) => v || '-' },
    { key: 'decided_at', header: 'Decided At', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-btns">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Gates</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Decision</button>
      </div>
      <div className="filters-bar">
        <select className="filter-input" value={filters.application_id || ''} onChange={(e) => setFilters((f) => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-input" value={filters.gate_type || ''} onChange={(e) => setFilters((f) => ({ ...f, gate_type: (e.target.value as GateType) || undefined, page: 1 }))}>
          <option value="">All Gate Types</option>
          {GATE_TYPE_OPTIONS.map((g) => <option key={g} value={g}>{GATE_TYPE_LABELS[g]}</option>)}
        </select>
        <select className="filter-input" value={filters.decision || ''} onChange={(e) => setFilters((f) => ({ ...f, decision: (e.target.value as Decision) || undefined, page: 1 }))}>
          <option value="">All Decisions</option>
          {DECISION_OPTIONS.map((d) => <option key={d} value={d}>{DECISION_LABELS[d]}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading quality gates...</div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        ) : gates.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <p>No quality gate decisions</p>
          </div>
        ) : (
          <>
            <DataTable<QualityGateResponse> data={gates} columns={columns} />
            <div className="pagination">
              <span className="pagination-info">Showing {gates.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={gates.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Quality Gate' : 'Record Decision'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Application</label>
                  <select className="form-control" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })}>
                    {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Gate Type</label>
                  <select className="form-control" value={form.gate_type} onChange={(e) => setForm({ ...form, gate_type: e.target.value as GateType })}>
                    {GATE_TYPE_OPTIONS.map((g) => <option key={g} value={g}>{GATE_TYPE_LABELS[g]}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Decision</label>
                  <select className="form-control" value={form.decision} onChange={(e) => setForm({ ...form, decision: e.target.value as Decision })}>
                    {DECISION_OPTIONS.map((d) => <option key={d} value={d}>{DECISION_LABELS[d]}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Decided By</label>
                <input className="form-control" value={form.decided_by || ''} onChange={(e) => setForm({ ...form, decided_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Evidence Summary</label>
                <textarea className="form-control" value={form.evidence_summary || ''} onChange={(e) => setForm({ ...form, evidence_summary: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Blockers</label>
                <textarea className="form-control" value={form.blockers || ''} onChange={(e) => setForm({ ...form, blockers: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || (!editItem && !form.application_id)}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}