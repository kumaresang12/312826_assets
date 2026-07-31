import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_work_orders, create_work_order, start_work_order_test } from '../api-client';
import type { WorkOrder, WorkOrderListParams, WorkOrderCreate, StartTestRequest } from '../types';
import { WORK_ORDER_STATUS_OPTIONS, STATION_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WorkOrdersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorkOrderListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [showStart, setShowStart] = useState<WorkOrder | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<WorkOrderCreate>({ wo_number: '', product_code: '', product_name: '', quantity: 1, priority: 'normal', scheduled_date: '' });
  const [startForm, setStartForm] = useState<StartTestRequest>({ operator_id: '', serial_number: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try { const res = await list_work_orders(filters); setItems(res.items); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const statusPill = (s: string) => {
    const cls = s === 'pending' ? 'pill-gray' : s === 'in_progress' ? 'pill-blue' : s === 'completed' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
  };
  const priorityPill = (p: string) => {
    const cls = p === 'urgent' ? 'pill-red' : p === 'high' ? 'pill-orange' : p === 'normal' ? 'pill-blue' : 'pill-gray';
    return <span className={`pill ${cls}`}>{p}</span>;
  };
  const columns: Column<WorkOrder>[] = [
    { key: 'wo_number', header: 'WO Number' },
    { key: 'product_code', header: 'Product Code' },
    { key: 'product_name', header: 'Product Name' },
    { key: 'quantity', header: 'Qty' },
    { key: 'completed_quantity', header: 'Completed' },
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'priority', header: 'Priority', render: (v) => priorityPill(String(v)) },
    { key: 'scheduled_date', header: 'Scheduled' },
  ];
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_work_order(form);
      setShowCreate(false);
      setForm({ wo_number: '', product_code: '', product_name: '', quantity: 1, priority: 'normal', scheduled_date: '' });
      setToast('Work order created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleStartTest = async () => {
    if (!showStart) return;
    setSubmitting(true);
    try {
      await start_work_order_test(showStart.id, startForm);
      setShowStart(null);
      setStartForm({ operator_id: '', serial_number: '' });
      setToast('Test started');
      navigate(`/work-orders/${showStart.id}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header flex-between">
        <div><h1 className="page-title">Work Orders</h1><p className="page-subtitle">Manage production work orders</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Work Order</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {WORK_ORDER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Station</label>
          <select value={filters.station || ''} onChange={(e) => setFilters({ ...filters, station: e.target.value || undefined })}>
            <option value="">All</option>
            {STATION_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })} />
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable<WorkOrder> data={items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/work-orders/${row.id}`)} />
        </div>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Work Order</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">WO Number <span className="form-required">*</span></label><input className="form-input" value={form.wo_number} onChange={(e) => setForm({ ...form, wo_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Product Code <span className="form-required">*</span></label><input className="form-input" value={form.product_code} onChange={(e) => setForm({ ...form, product_code: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Product Name <span className="form-required">*</span></label><input className="form-input" value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Quantity <span className="form-required">*</span></label><input type="number" className="form-input" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as WorkOrderCreate['priority'] })}>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Scheduled Date <span className="form-required">*</span></label><input type="date" className="form-input" value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showStart && (
        <div className="modal-overlay" onClick={() => setShowStart(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Start Test - {showStart.wo_number}</span><button className="modal-close" onClick={() => setShowStart(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Operator ID <span className="form-required">*</span></label><input className="form-input" value={startForm.operator_id} onChange={(e) => setStartForm({ ...startForm, operator_id: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Serial Number <span className="form-required">*</span></label><input className="form-input scan-input" value={startForm.serial_number} onChange={(e) => setStartForm({ ...startForm, serial_number: e.target.value })} placeholder="Scan barcode" /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowStart(null)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleStartTest}>{submitting ? 'Starting...' : 'Start Test'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}