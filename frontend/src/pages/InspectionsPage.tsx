import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_inspections, create_inspection } from '../api-client';
import type { Inspection, InspectionListParams, InspectionCreate } from '../types';
import { INSPECTION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function InspectionsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<InspectionListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<InspectionCreate>({ work_order_id: '', serial_number: '', operator_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try { const res = await list_inspections(filters); setItems(res.items); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const statusPill = (s: string) => {
    const cls = s === 'pending' ? 'pill-gray' : s === 'in_progress' ? 'pill-blue' : 'pill-green';
    return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
  };
  const resultPill = (r: string | null) => {
    if (!r) return '-';
    const cls = r === 'pass' ? 'pill-green' : r === 'fail' ? 'pill-red' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{r}</span>;
  };
  const columns: Column<Inspection>[] = [
    { key: 'serial_number', header: 'Serial Number' },
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'overall_result', header: 'Result', render: (v) => resultPill(v as string | null) },
    { key: 'operator_id', header: 'Operator' },
    { key: 'signature_timestamp', header: 'Signed', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
  ];
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const result = await create_inspection(form);
      setShowCreate(false);
      setForm({ work_order_id: '', serial_number: '', operator_id: '' });
      setToast('Inspection created');
      navigate(`/inspections/${result.id}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  return (
    <div>
      <div className="page-header flex-between">
        <div><h1 className="page-title">Inspections</h1><p className="page-subtitle">Visual inspection checklists</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Inspection</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {INSPECTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Serial Number</label>
          <input type="text" value={filters.serial_number || ''} onChange={(e) => setFilters({ ...filters, serial_number: e.target.value || undefined })} placeholder="Search serial..." />
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card"><DataTable<Inspection> data={items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/inspections/${row.id}`)} /></div>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Inspection</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Work Order ID <span className="form-required">*</span></label><input className="form-input" value={form.work_order_id} onChange={(e) => setForm({ ...form, work_order_id: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Serial Number <span className="form-required">*</span></label><input className="form-input" value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Operator ID <span className="form-required">*</span></label><input className="form-input" value={form.operator_id} onChange={(e) => setForm({ ...form, operator_id: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}