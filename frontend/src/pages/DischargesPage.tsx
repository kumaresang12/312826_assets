import { useState, useEffect } from 'react';
import { list_discharges, create_discharge, update_discharge, delete_discharge, complete_discharge, list_patients } from '../api-client';
import type { DischargeResponse, DischargeCreate, DischargeUpdate, DischargeListParams, DischargeStatus, DischargeDestination, PatientResponse } from '../types';
import { DISCHARGE_STATUS_OPTIONS, DISCHARGE_DESTINATION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DischargesPage() {
  const [discharges, setDischarges] = useState<DischargeResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DischargeListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editDischarge, setEditDischarge] = useState<DischargeResponse | null>(null);
  const [form, setForm] = useState<DischargeCreate>({ patient_id: '', planned_discharge_date: '', discharge_destination: 'home', follow_up_instructions: '', medication_reconciliation_complete: false, insurance_cleared: false });
  const [completing, setCompleting] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [dischargeData, patientData] = await Promise.all([
        list_discharges(filters),
        list_patients({ status: 'admitted', page_size: 100 }),
      ]);
      setDischarges(dischargeData.items);
      setTotal(dischargeData.total);
      setPatients(patientData.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_discharge(form);
      setShowModal(false);
      setForm({ patient_id: '', planned_discharge_date: '', discharge_destination: 'home', follow_up_instructions: '', medication_reconciliation_complete: false, insurance_cleared: false });
      setToast('Discharge plan created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editDischarge) return;
    const update: DischargeUpdate = { planned_discharge_date: form.planned_discharge_date, discharge_destination: form.discharge_destination, follow_up_instructions: form.follow_up_instructions, medication_reconciliation_complete: form.medication_reconciliation_complete, insurance_cleared: form.insurance_cleared };
    try {
      await update_discharge(editDischarge.id, update);
      setEditDischarge(null);
      setToast('Discharge plan updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this discharge plan?')) return;
    try {
      await delete_discharge(id);
      setToast('Discharge plan deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleComplete = async (id: string) => {
    if (!window.confirm('Complete this discharge and release patient?')) return;
    setCompleting(id);
    try {
      await complete_discharge(id);
      setToast('Patient discharged');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setCompleting(null); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<DischargeResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'planned_discharge_date', header: 'Planned Date', render: v => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'medication_reconciliation_complete', header: 'Med Recon', render: v => v ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span> },
    { key: 'insurance_cleared', header: 'Insurance', render: v => v ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span> },
    { key: 'discharge_destination', header: 'Destination' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.status === 'ready' && <button className="btn btn-sm btn-primary" disabled={completing === row.id} onClick={e => { e.stopPropagation(); handleComplete(row.id); }}>{completing === row.id ? 'Processing...' : 'Complete'}</button>}
        <button className="btn-icon" onClick={e => { e.stopPropagation(); setEditDischarge(row); setForm({ patient_id: row.patient_id, planned_discharge_date: row.planned_discharge_date, discharge_destination: row.discharge_destination, follow_up_instructions: row.follow_up_instructions || '', medication_reconciliation_complete: row.medication_reconciliation_complete, insurance_cleared: row.insurance_cleared }); }}>✏️</button>
        <button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Discharge Planning</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Discharge Plan</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DischargeStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {DISCHARGE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button className="btn btn-secondary" style={{ alignSelf: 'flex-end' }} onClick={loadData}>Apply</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={discharges} columns={columns} />}
        <div className="pagination">
          <span className="pagination-info">Showing {discharges.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={discharges.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {(showModal || editDischarge) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditDischarge(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editDischarge ? 'Edit Discharge Plan' : 'New Discharge Plan'}</h2>
              <button className="btn-icon" onClick={() => { setShowModal(false); setEditDischarge(null); }}>✕</button>
            </div>
            <div className="modal-body">
              {!editDischarge && (
                <div className="form-group">
                  <label className="required">Patient</label>
                  <select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}>
                    <option value="">Select patient</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group"><label className="required">Planned Discharge Date</label><input type="date" value={form.planned_discharge_date} onChange={e => setForm({ ...form, planned_discharge_date: e.target.value })} /></div>
                <div className="form-group">
                  <label>Destination</label>
                  <select value={form.discharge_destination} onChange={e => setForm({ ...form, discharge_destination: e.target.value as DischargeDestination })}>
                    {DISCHARGE_DESTINATION_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group"><label>Follow-up Instructions</label><textarea value={form.follow_up_instructions || ''} onChange={e => setForm({ ...form, follow_up_instructions: e.target.value })} /></div>
              <div className="form-group"><label><input type="checkbox" checked={form.medication_reconciliation_complete} onChange={e => setForm({ ...form, medication_reconciliation_complete: e.target.checked })} /> Medication Reconciliation Complete</label></div>
              <div className="form-group"><label><input type="checkbox" checked={form.insurance_cleared} onChange={e => setForm({ ...form, insurance_cleared: e.target.checked })} /> Insurance Cleared</label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditDischarge(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editDischarge ? handleUpdate : handleCreate}>{editDischarge ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}