import { useState, useEffect } from 'react';
import { list_quality_gates, create_quality_gate, update_quality_gate, delete_quality_gate, list_waves, list_components } from '../api-client';
import type { QualityGateResponse, QualityGateCreate, QualityGateUpdate, QualityGateListParams, WaveResponse, ComponentResponse, GateType, GateResult } from '../types';
import { GATE_TYPE_OPTIONS, GATE_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function QualityGatesPage() {
  const [gates, setGates] = useState<QualityGateResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityGateListParams>({ page: 1, page_size: 20, sort_by: 'assessed_at', order: 'desc' });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editGate, setEditGate] = useState<QualityGateResponse | null>(null);
  const [form, setForm] = useState<QualityGateCreate>({
    wave_id: '', component_id: '', gate_type: 'functional_parity', result: 'pending', threshold_value: undefined, actual_value: undefined, notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [modalComponents, setModalComponents] = useState<ComponentResponse[]>([]);
  const loadGates = async (params: QualityGateListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_quality_gates(params);
      setGates(data.items);
      setTotalPages(data.total_pages);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error(e);
    }
  };
  const loadComponents = async (waveId?: string) => {
    try {
      const data = await list_components({ wave_id: waveId, page_size: 100 });
      setComponents(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadModalComponents = async (waveId: string) => {
    try {
      const data = await list_components({ wave_id: waveId, page_size: 100 });
      setModalComponents(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadWaves(); loadComponents(); }, []);
  useEffect(() => { loadGates(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditGate(null);
    setForm({ wave_id: waves[0]?.id || '', component_id: '', gate_type: 'functional_parity', result: 'pending', threshold_value: undefined, actual_value: undefined, notes: '' });
    if (waves[0]?.id) loadModalComponents(waves[0].id);
    setModalOpen(true);
  };
  const openEdit = (gate: QualityGateResponse) => {
    setEditGate(gate);
    setForm({
      wave_id: gate.wave_id, component_id: gate.component_id, gate_type: gate.gate_type,
      result: gate.result, threshold_value: gate.threshold_value, actual_value: gate.actual_value, notes: gate.notes || ''
    });
    loadModalComponents(gate.wave_id);
    setModalOpen(true);
  };
  const handleWaveChange = (waveId: string) => {
    setForm(f => ({ ...f, wave_id: waveId, component_id: '' }));
    if (waveId) loadModalComponents(waveId);
    else setModalComponents([]);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editGate) {
        const updateData: QualityGateUpdate = { result: form.result, actual_value: form.actual_value, notes: form.notes };
        await update_quality_gate(editGate.id, updateData);
        setToast('Quality gate updated successfully');
      } else {
        await create_quality_gate(form);
        setToast('Quality gate created successfully');
      }
      setModalOpen(false);
      loadGates(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this quality gate?')) return;
    try {
      await delete_quality_gate(id);
      setToast('Quality gate deleted successfully');
      loadGates(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleFilterWaveChange = (waveId: string) => {
    setFilters(f => ({ ...f, wave_id: waveId || undefined, component_id: undefined, page: 1 }));
    if (waveId) loadComponents(waveId);
    else loadComponents();
  };
  const getResultPill = (result: GateResult) => {
    const classes: Record<GateResult, string> = { pending: 'pill-gray', pass: 'pill-green', fail: 'pill-red' };
    return <span className={`pill ${classes[result]}`}>{result}</span>;
  };
  const formatGateType = (type: GateType) => type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const columns: Column<QualityGateResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'wave_name', header: 'Wave' },
    { key: 'gate_type', header: 'Gate Type', render: (v) => formatGateType(v as GateType) },
    { key: 'result', header: 'Result', render: (v) => getResultPill(v as GateResult) },
    { key: 'threshold_value', header: 'Threshold', render: (v) => v !== undefined && v !== null ? String(v) : '-' },
    { key: 'actual_value', header: 'Actual', render: (v) => v !== undefined && v !== null ? String(v) : '-' },
    { key: 'assessed_at', header: 'Assessed At', render: (v) => formatDate(v as string) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  const isFormValid = form.wave_id && form.component_id && form.gate_type;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Gates</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Assessment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={e => handleFilterWaveChange(e.target.value)}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="select" value={filters.component_id || ''} onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Components</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select className="select" value={filters.result || ''} onChange={e => setFilters(f => ({ ...f, result: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {GATE_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <>
          <DataTable data={gates} columns={columns} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editGate ? 'Edit Quality Gate' : 'Create Quality Gate'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={form.wave_id} onChange={e => handleWaveChange(e.target.value)} disabled={!!editGate}>
                  <option value="">Select a wave</option>
                  {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component <span className="required">*</span></label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))} disabled={!!editGate}>
                  <option value="">Select a component</option>
                  {modalComponents.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Gate Type <span className="required">*</span></label>
                <select className="form-select" value={form.gate_type} onChange={e => setForm(f => ({ ...f, gate_type: e.target.value as GateType }))} disabled={!!editGate}>
                  {GATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{formatGateType(t)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Result</label>
                <select className="form-select" value={form.result} onChange={e => setForm(f => ({ ...f, result: e.target.value as GateResult }))}>
                  {GATE_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Threshold Value</label>
                <input className="form-input" type="number" step="0.01" value={form.threshold_value ?? ''} onChange={e => setForm(f => ({ ...f, threshold_value: e.target.value ? Number(e.target.value) : undefined }))} disabled={!!editGate} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Value</label>
                <input className="form-input" type="number" step="0.01" value={form.actual_value ?? ''} onChange={e => setForm(f => ({ ...f, actual_value: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} maxLength={1000} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!isFormValid || submitting}>
                {submitting ? 'Saving...' : editGate ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}