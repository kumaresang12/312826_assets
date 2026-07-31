import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_work_order, list_test_results, list_inspections, list_defects, start_work_order_test, update_work_order } from '../api-client';
import type { WorkOrder, TestResult, Inspection, Defect, StartTestRequest, WorkOrderUpdate } from '../types';
import { WORK_ORDER_STATUS_OPTIONS, PRIORITY_OPTIONS, STATION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wo, setWo] = useState<WorkOrder | null>(null);
  const [tests, setTests] = useState<TestResult[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showStart, setShowStart] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [startForm, setStartForm] = useState<StartTestRequest>({ operator_id: '', serial_number: '' });
  const [editForm, setEditForm] = useState<WorkOrderUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [w, t, i, d] = await Promise.all([
        get_work_order(id),
        list_test_results({ work_order_id: id }),
        list_inspections({ work_order_id: id }),
        list_defects({ work_order_id: id }),
      ]);
      setWo(w);
      setTests(t.items);
      setInspections(i.items);
      setDefects(d.items);
      setEditForm({ status: w.status, priority: w.priority, current_station: w.current_station, scheduled_date: w.scheduled_date });
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const statusPill = (s: string) => {
    const cls = s === 'pending' ? 'pill-gray' : s === 'in_progress' ? 'pill-blue' : s === 'completed' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
  };
  const resultPill = (r: string | null) => {
    if (!r) return '-';
    const cls = r === 'pass' ? 'pill-green' : r === 'fail' ? 'pill-red' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{r}</span>;
  };
  const severityPill = (s: string) => {
    const cls = s === 'critical' ? 'pill-red' : s === 'major' ? 'pill-orange' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{s}</span>;
  };
  const testCols: Column<TestResult>[] = [
    { key: 'serial_number', header: 'Serial' },
    { key: 'voltage', header: 'Voltage' },
    { key: 'current', header: 'Current' },
    { key: 'resistance', header: 'Resistance' },
    { key: 'result', header: 'Result', render: (v) => resultPill(String(v)) },
    { key: 'operator_id', header: 'Operator' },
    { key: 'tested_at', header: 'Tested At', render: (v) => new Date(String(v)).toLocaleString() },
  ];
  const inspCols: Column<Inspection>[] = [
    { key: 'serial_number', header: 'Serial' },
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'overall_result', header: 'Result', render: (v) => resultPill(v as string | null) },
    { key: 'operator_id', header: 'Operator' },
    { key: 'signature_timestamp', header: 'Signed', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
  ];
  const defectCols: Column<Defect>[] = [
    { key: 'defect_number', header: 'Defect #' },
    { key: 'serial_number', header: 'Serial' },
    { key: 'defect_code', header: 'Code' },
    { key: 'severity', header: 'Severity', render: (v) => severityPill(String(v)) },
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'reported_by', header: 'Reported By' },
  ];
  const handleStartTest = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await start_work_order_test(id, startForm);
      setShowStart(false);
      setStartForm({ operator_id: '', serial_number: '' });
      setToast('Test started');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_work_order(id, editForm);
      setShowEdit(false);
      setToast('Work order updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>{error}</div>;
  if (!wo) return <div className="card">Work order not found</div>;
  return (
    <div>
      <div className="page-header flex-between">
        <div><button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button></div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-primary" onClick={() => setShowStart(true)}>Start Test</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Work Order Details</div>
          <div className="detail-row"><span className="detail-label">WO Number</span><span className="detail-value">{wo.wo_number}</span></div>
          <div className="detail-row"><span className="detail-label">Product</span><span className="detail-value">{wo.product_code} - {wo.product_name}</span></div>
          <div className="detail-row"><span className="detail-label">Quantity</span><span className="detail-value">{wo.completed_quantity} / {wo.quantity}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{statusPill(wo.status)}</span></div>
          <div className="detail-row"><span className="detail-label">Station</span><span className="detail-value">{wo.current_station.replace('_', ' ')}</span></div>
          <div className="detail-row"><span className="detail-label">Priority</span><span className="detail-value">{wo.priority}</span></div>
          <div className="detail-row"><span className="detail-label">Scheduled</span><span className="detail-value">{wo.scheduled_date}</span></div>
        </div>
      </div>
      <div className="card mt-1">
        <div className="card-title">Test Results</div>
        <DataTable<TestResult> data={tests} columns={testCols} keyField="id" />
      </div>
      <div className="card">
        <div className="card-title">Inspections</div>
        <DataTable<Inspection> data={inspections} columns={inspCols} keyField="id" onRowClick={(row) => navigate(`/inspections/${row.id}`)} />
      </div>
      <div className="card">
        <div className="card-title">Defects</div>
        <DataTable<Defect> data={defects} columns={defectCols} keyField="id" onRowClick={(row) => navigate(`/defects`)} />
      </div>
      {showStart && (
        <div className="modal-overlay" onClick={() => setShowStart(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Start Test</span><button className="modal-close" onClick={() => setShowStart(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Operator ID <span className="form-required">*</span></label><input className="form-input" value={startForm.operator_id} onChange={(e) => setStartForm({ ...startForm, operator_id: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Serial Number <span className="form-required">*</span></label><input className="form-input scan-input" value={startForm.serial_number} onChange={(e) => setStartForm({ ...startForm, serial_number: e.target.value })} placeholder="Scan barcode" /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowStart(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleStartTest}>{submitting ? 'Starting...' : 'Start'}</button></div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Work Order</span><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as WorkOrderUpdate['status'] })}>{WORK_ORDER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Station</label><select className="form-input" value={editForm.current_station || ''} onChange={(e) => setEditForm({ ...editForm, current_station: e.target.value as WorkOrderUpdate['current_station'] })}>{STATION_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as WorkOrderUpdate['priority'] })}>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Scheduled Date</label><input type="date" className="form-input" value={editForm.scheduled_date || ''} onChange={(e) => setEditForm({ ...editForm, scheduled_date: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}