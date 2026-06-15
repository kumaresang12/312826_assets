import { useState, useEffect } from 'react';
import { list_quality_gates, list_waves, list_team_members, create_quality_gate, update_quality_gate, delete_quality_gate } from '../api-client';
import type { QualityGateResponse, QualityGateCreateRequest, QualityGateUpdateRequest, WaveResponse, TeamMemberResponse, GateType, QualityGateStatus } from '../types';
import { GATE_TYPE_OPTIONS, QUALITY_GATE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function QualityGatesPage() {
  const [gates, setGates] = useState<QualityGateResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ wave_id: '', gate_type: '' as GateType | '', status: '' as QualityGateStatus | '' });
  const [showModal, setShowModal] = useState(false);
  const [showEvalModal, setShowEvalModal] = useState(false);
  const [editing, setEditing] = useState<QualityGateResponse | null>(null);
  const [form, setForm] = useState<QualityGateCreateRequest>({ wave_id: '', gate_type: 'test_coverage', threshold_value: 80 });
  const [evalForm, setEvalForm] = useState<{ actual_value: number; evaluated_by_id: string }>({ actual_value: 0, evaluated_by_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [gatesData, wavesData, membersData] = await Promise.all([
        list_quality_gates({ wave_id: filters.wave_id || undefined, gate_type: filters.gate_type || undefined, status: filters.status || undefined }),
        list_waves(),
        list_team_members()
      ]);
      setGates(gatesData.items || []);
      setWaves(wavesData.items || []);
      setMembers(membersData.items || []);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_quality_gate(form);
      setGates([...gates, created]);
      setShowModal(false);
      setForm({ wave_id: '', gate_type: 'test_coverage', threshold_value: 80 });
      setToast('Quality gate created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleEvaluate = async () => {
    if (!editing) return;
    try {
      const status: QualityGateStatus = evalForm.actual_value >= editing.threshold_value ? 'passed' : 'failed';
      const updated = await update_quality_gate(editing.id, { actual_value: evalForm.actual_value, evaluated_by_id: evalForm.evaluated_by_id, status });
      setGates(gates.map(g => g.id === updated.id ? updated : g));
      setShowEvalModal(false);
      setToast('Gate evaluated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleWaive = async (gate: QualityGateResponse, reason: string) => {
    try {
      const updated = await update_quality_gate(gate.id, { status: 'waived', waiver_reason: reason });
      setGates(gates.map(g => g.id === updated.id ? updated : g));
      setToast('Gate waived');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this quality gate?')) return;
    try {
      await delete_quality_gate(id);
      setGates(gates.filter(g => g.id !== id));
      setToast('Quality gate deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const statusColors: Record<string, string> = { pending: 'gray', passed: 'green', failed: 'red', waived: 'yellow' };
  const columns: Column<QualityGateResponse>[] = [
    { key: 'wave_id', header: 'Wave', render: (_, row) => { const wave = waves.find(w => w.id === row.wave_id); return wave ? `Wave ${wave.wave_number}` : '-'; } },
    { key: 'gate_type', header: 'Type', render: v => <span className="pill blue">{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[String(v)] || 'gray'}`}>{String(v)}</span> },
    { key: 'threshold_value', header: 'Threshold', render: v => `${v}%` },
    { key: 'actual_value', header: 'Actual', render: v => v !== null ? `${v}%` : '-' },
    { key: 'evaluated_by_name', header: 'Evaluated By', render: v => v || '-' },
    { key: 'evaluated_at', header: 'Evaluated At', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Quality Gates</h1><p className="page-subtitle">Track quality gate evaluations</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ wave_id: waves[0]?.id || '', gate_type: 'test_coverage', threshold_value: 80 }); setShowModal(true); }}>+ Add Quality Gate</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id} onChange={e => setFilters({ ...filters, wave_id: e.target.value })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.gate_type} onChange={e => setFilters({ ...filters, gate_type: e.target.value as GateType | '' })}>
            <option value="">All Types</option>
            {GATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value as QualityGateStatus | '' })}>
            <option value="">All</option>
            {QUALITY_GATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={gates} columns={columns} loading={loading} emptyMessage="No quality gates found." actions={row => (
        <>
          {row.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={() => { setEditing(row); setEvalForm({ actual_value: 0, evaluated_by_id: members[0]?.id || '' }); setShowEvalModal(true); }}>Evaluate</button>}
          {row.status === 'failed' && <button className="btn btn-sm btn-secondary" onClick={() => { const reason = prompt('Waiver reason?'); if (reason) handleWaive(row, reason); }}>Waive</button>}
          <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </>
      )} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Quality Gate</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-input" value={form.wave_id} onChange={e => setForm({ ...form, wave_id: e.target.value })}>
                  <option value="">Select Wave</option>
                  {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Gate Type</label>
                <select className="form-input" value={form.gate_type} onChange={e => setForm({ ...form, gate_type: e.target.value as GateType })}>
                  {GATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Threshold Value (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={form.threshold_value} onChange={e => setForm({ ...form, threshold_value: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEvalModal && editing && (
        <div className="modal-overlay" onClick={() => setShowEvalModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Evaluate Quality Gate</h2>
              <button className="modal-close" onClick={() => setShowEvalModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: 16, padding: 16, background: 'var(--bg-tertiary)', borderRadius: 8 }}>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Threshold: <strong>{editing.threshold_value}%</strong></div>
              </div>
              <div className="form-group">
                <label className="form-label required">Actual Value (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={evalForm.actual_value} onChange={e => setEvalForm({ ...evalForm, actual_value: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Evaluated By</label>
                <select className="form-input" value={evalForm.evaluated_by_id} onChange={e => setEvalForm({ ...evalForm, evaluated_by_id: e.target.value })}>
                  <option value="">Select evaluator</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEvalModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEvaluate}>Submit Evaluation</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}