import { useState, useEffect } from 'react';
import { list_discharge_plans, create_discharge_plan, update_discharge_plan, delete_discharge_plan, list_patients } from '../api-client';
import type { DischargePlanResponse, DischargePlanCreate, DischargePlanUpdate, DischargePlanListParams, PatientResponse } from '../types';
import { DISCHARGE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DischargePlansPage() {
  const [plans, setPlans] = useState<DischargePlanResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DischargePlanListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<DischargePlanResponse | null>(null);
  const [form, setForm] = useState<DischargePlanCreate>({ patient_id: '', estimated_discharge_date: '', discharge_instructions: '', follow_up_appointments: '', medication_reconciliation: '', insurance_cleared: false });
  const [toast, setToast] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const loadPlans = async () => {
    setLoading(true);
    try {
      const data = await list_discharge_plans(filters);
      setPlans(data.items);
      setTotal(data.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadPatients = async () => {
    try {
      const data = await list_patients({ status: 'admitted', page_size: 100 });
      setPatients(data.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadPlans(); }, [filters]);
  useEffect(() => { loadPatients(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_discharge_plan(form);
      setShowModal(false);
      setForm({ patient_id: '', estimated_discharge_date: '', discharge_instructions: '', follow_up_appointments: '', medication_reconciliation: '', insurance_cleared: false });
      setToast('Discharge plan created');
      loadPlans();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingPlan) return;
    try {
      const updateData: DischargePlanUpdate = { estimated_discharge_date: editingPlan.estimated_discharge_date, actual_discharge_date: editingPlan.actual_discharge_date, discharge_instructions: editingPlan.discharge_instructions, follow_up_appointments: editingPlan.follow_up_appointments, medication_reconciliation: editingPlan.medication_reconciliation, insurance_cleared: editingPlan.insurance_cleared, status: editingPlan.status };
      await update_discharge_plan(editingPlan.id, updateData);
      setEditingPlan(null);
      setToast('Plan updated');
      loadPlans();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleApprove = async (plan: DischargePlanResponse) => {
    setProcessing(plan.id);
    try {
      await update_discharge_plan(plan.id, { status: 'approved' });
      setToast('Plan approved');
      loadPlans();
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(null); }
  };
  const handleComplete = async (plan: DischargePlanResponse) => {
    setProcessing(plan.id);
    try {
      await update_discharge_plan(plan.id, { status: 'completed', actual_discharge_date: new Date().toISOString().split('T')[0] });
      setToast('Discharge completed');
      loadPlans();
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessing(null); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this discharge plan?')) return;
    try {
      await delete_discharge_plan(id);
      setToast('Plan deleted');
      loadPlans();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<DischargePlanResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'estimated_discharge_date', header: 'Est. Discharge' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'insurance_cleared', header: 'Insurance', render: v => v ? '✅ Cleared' : '⏳ Pending' },
    { key: 'follow_up_appointments', header: 'Follow-up', render: v => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Discharge Planning</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Plan</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {DISCHARGE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Patient</label>
          <select value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={plans} columns={columns} actions={row => (
            <>
              {row.status === 'pending_approval' && (
                <button className="btn btn-sm btn-primary" disabled={processing === row.id} onClick={() => handleApprove(row)}>
                  {processing === row.id ? 'Processing...' : 'Approve'}
                </button>
              )}
              {row.status === 'approved' && (
                <button className="btn btn-sm btn-primary" disabled={processing === row.id} onClick={() => handleComplete(row)}>
                  {processing === row.id ? 'Processing...' : 'Complete'}
                </button>
              )}
              <button className="btn btn-icon" onClick={() => setEditingPlan(row)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {plans.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-sm btn-secondary" disabled={plans.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Discharge Plan</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Patient *</label><select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}</select></div>
              <div className="form-group"><label>Est. Discharge Date *</label><input type="date" value={form.estimated_discharge_date} onChange={e => setForm({ ...form, estimated_discharge_date: e.target.value })} /></div>
              <div className="form-group"><label>Discharge Instructions</label><textarea value={form.discharge_instructions || ''} onChange={e => setForm({ ...form, discharge_instructions: e.target.value })} /></div>
              <div className="form-group"><label>Follow-up Appointments</label><textarea value={form.follow_up_appointments || ''} onChange={e => setForm({ ...form, follow_up_appointments: e.target.value })} /></div>
              <div className="form-group"><label>Medication Reconciliation</label><textarea value={form.medication_reconciliation || ''} onChange={e => setForm({ ...form, medication_reconciliation: e.target.value })} /></div>
              <div className="form-group checkbox-group"><input type="checkbox" checked={form.insurance_cleared || false} onChange={e => setForm({ ...form, insurance_cleared: e.target.checked })} /><label>Insurance Cleared</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editingPlan && (
        <div className="modal-overlay" onClick={() => setEditingPlan(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Discharge Plan</h2><button className="modal-close" onClick={() => setEditingPlan(null)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>Est. Discharge</label><input type="date" value={editingPlan.estimated_discharge_date} onChange={e => setEditingPlan({ ...editingPlan, estimated_discharge_date: e.target.value })} /></div>
                <div className="form-group"><label>Actual Discharge</label><input type="date" value={editingPlan.actual_discharge_date || ''} onChange={e => setEditingPlan({ ...editingPlan, actual_discharge_date: e.target.value || null })} /></div>
              </div>
              <div className="form-group"><label>Status</label><select value={editingPlan.status} onChange={e => setEditingPlan({ ...editingPlan, status: e.target.value as DischargePlanResponse['status'] })}>{DISCHARGE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Discharge Instructions</label><textarea value={editingPlan.discharge_instructions || ''} onChange={e => setEditingPlan({ ...editingPlan, discharge_instructions: e.target.value })} /></div>
              <div className="form-group"><label>Follow-up Appointments</label><textarea value={editingPlan.follow_up_appointments || ''} onChange={e => setEditingPlan({ ...editingPlan, follow_up_appointments: e.target.value })} /></div>
              <div className="form-group"><label>Medication Reconciliation</label><textarea value={editingPlan.medication_reconciliation || ''} onChange={e => setEditingPlan({ ...editingPlan, medication_reconciliation: e.target.value })} /></div>
              <div className="form-group checkbox-group"><input type="checkbox" checked={editingPlan.insurance_cleared} onChange={e => setEditingPlan({ ...editingPlan, insurance_cleared: e.target.checked })} /><label>Insurance Cleared</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingPlan(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}