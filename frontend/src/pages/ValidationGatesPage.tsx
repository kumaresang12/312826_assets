import { useState, useEffect } from 'react';
import { list_validation_gates, create_validation_gate, update_validation_gate, evaluate_validation_gate, list_waves } from '../api-client';
import type { ValidationGateResponse, ValidationGateCreateRequest, ValidationGateUpdateRequest, ValidationGateListParams, WaveResponse } from '../types';
import { GATE_STATUS_OPTIONS, GATE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ValidationGatesPage() {
  const [items, setItems] = useState<ValidationGateResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ValidationGateListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ValidationGateResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [evaluating, setEvaluating] = useState<string | null>(null);
  const [form, setForm] = useState<ValidationGateCreateRequest>({ name: '', criteria: {}, wave_id: '', gate_type: 'pre_migration' });
  const [criteriaStr, setCriteriaStr] = useState('{}');
  const loadData = async () => {
    setLoading(true);
    try {
      const [gates, w] = await Promise.all([list_validation_gates(filters), list_waves()]);
      setItems(gates.items);
      setWaves(w.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      let parsedCriteria: Record<string, unknown> = {};
      try { parsedCriteria = JSON.parse(criteriaStr); } catch { setToast('Invalid JSON in criteria'); return; }
      await create_validation_gate({ ...form, criteria: parsedCriteria });
      setShowModal(false);
      setForm({ name: '', criteria: {}, wave_id: '', gate_type: 'pre_migration' });
      setCriteriaStr('{}');
      loadData();
      setToast('Validation gate created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      let parsedCriteria: Record<string, unknown> = {};
      try { parsedCriteria = JSON.parse(criteriaStr); } catch { setToast('Invalid JSON in criteria'); return; }
      const updateData: ValidationGateUpdateRequest = { name: form.name, description: form.description, criteria: parsedCriteria };
      await update_validation_gate(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      loadData();
      setToast('Validation gate updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleEvaluate = async (item: ValidationGateResponse) => {
    setEvaluating(item.id);
    try {
      await evaluate_validation_gate(item.id);
      setToast('Gate evaluation started');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setEvaluating(null); }
  };
  const openEdit = (item: ValidationGateResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    const criteriaJson = JSON.stringify(item.criteria || {}, null, 2);
    setForm({ name: item.name, description: item.description || '', wave_id: item.wave_id || '', gate_type: item.gate_type || 'pre_migration', criteria: item.criteria });
    setCriteriaStr(criteriaJson);
    setShowModal(true);
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', passed: 'pill-green', failed: 'pill-red', blocked: 'pill-orange' };
    return <span className={`pill ${colors[s]}`}>{s}</span>;
  };
  const columns: Column<ValidationGateResponse>[] = [
    { key: 'name', header: 'Name', render: v => <strong>{String(v)}</strong> },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'wave_name', header: 'Wave', render: v => v ? String(v) : '-' },
    { key: 'criteria', header: 'Criteria', render: v => <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>{JSON.stringify(v).substring(0, 50)}{JSON.stringify(v).length > 50 ? '...' : ''}</span> },
    { key: 'evaluated_at', header: 'Last Evaluated', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-primary btn-sm" onClick={() => handleEvaluate(row)} disabled={evaluating === row.id}>{evaluating === row.id ? '⏳' : '✓ Evaluate'}</button>
        <button className="btn btn-ghost btn-sm" onClick={e => openEdit(row, e)}>✏️</button>
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editItem ? 'Edit Validation Gate' : 'Create Validation Gate'}</h3>
          <button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Name <span className="required">*</span></label>
            <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Wave <span className="required">*</span></label>
            <select className="select" value={form.wave_id} onChange={e => setForm({ ...form, wave_id: e.target.value })} disabled={!!editItem}>
              <option value="">Select wave</option>
              {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Gate Type <span className="required">*</span></label>
            <select className="select" value={form.gate_type} onChange={e => setForm({ ...form, gate_type: e.target.value as ValidationGateCreateRequest['gate_type'] })} disabled={!!editItem}>
              {GATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Criteria (JSON) <span className="required">*</span></label>
            <textarea className="input textarea" value={criteriaStr} onChange={e => setCriteriaStr(e.target.value)} placeholder='{"key": "value"}' />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="input textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
          <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
        </div>
      </div>
    </div>
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validation Gates</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', criteria: {}, wave_id: '', gate_type: 'pre_migration' }); setCriteriaStr('{}'); setShowModal(true); }}>+ Add Gate</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ValidationGateListParams['status'] || undefined })}>
            <option value="">All Statuses</option>
            {GATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading validation gates...</div> : items.length === 0 ? <div className="empty-state">No validation gates found.</div> : <DataTable<ValidationGateResponse> data={items} columns={columns} />}
      </div>
      {showModal && renderModal()}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}