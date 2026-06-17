import { useState, useEffect } from 'react';
import { list_discharges, create_discharge, update_discharge, delete_discharge, list_patients } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Discharge, DischargeCreate, DischargeUpdate, DischargeListParams, DischargeStatus, Patient } from '../types';
import { DISCHARGE_STATUS_OPTIONS } from '../types';

export default function DischargesPage() {
  const [discharges, setDischarges] = useState<Discharge[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DischargeListParams>({ status: '', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Discharge | null>(null);
  const [form, setForm] = useState<DischargeCreate>({ patient_id: '', planned_date: '', discharge_diagnosis: '', discharge_instructions: '', follow_up_appointment: '' });
  const [editForm, setEditForm] = useState<DischargeUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);

  const loadData = async (params: DischargeListParams) => {
    setLoading(true);
    try {
      const res = await list_discharges(params);
      setDischarges(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const res = await list_patients({ status: 'admitted', page_size: 100 });
      setPatients(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadPatients();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ patient_id: '', planned_date: '', discharge_diagnosis: '', discharge_instructions: '', follow_up_appointment: '' });
    setModalOpen(true);
  };

  const openEditModal = (discharge: Discharge) => {
    setEditItem(discharge);
    setEditForm({ status: discharge.status, planned_date: discharge.planned_date, actual_date: discharge.actual_date, discharge_diagnosis: discharge.discharge_diagnosis, discharge_instructions: discharge.discharge_instructions || '', follow_up_appointment: discharge.follow_up_appointment || '', medication_reconciled: discharge.medication_reconciled, insurance_cleared: discharge.insurance_cleared, transport_arranged: discharge.transport_arranged, discharge_summary: discharge.discharge_summary || '' });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        await update_discharge(editItem.id, { ...editForm, discharge_instructions: editForm.discharge_instructions || null, follow_up_appointment: editForm.follow_up_appointment || null, actual_date: editForm.actual_date || null, discharge_summary: editForm.discharge_summary || null });
        setToast('Discharge plan updated successfully');
      } else {
        await create_discharge({ ...form, discharge_instructions: form.discharge_instructions || null, follow_up_appointment: form.follow_up_appointment || null });
        setToast('Discharge plan created successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (discharge: Discharge) => {
    if (!window.confirm('Complete this discharge?')) return;
    try {
      await update_discharge(discharge.id, { status: 'completed', actual_date: new Date().toISOString().split('T')[0] });
      setToast('Discharge completed');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this discharge plan?')) return;
    try {
      await delete_discharge(id);
      setToast('Discharge plan cancelled');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: DischargeStatus) => {
    const classes: Record<DischargeStatus, string> = {
      pending: 'pill pill-warning',
      ready: 'pill pill-info',
      completed: 'pill pill-success',
      cancelled: 'pill pill-gray'
    };
    return <span className={classes[status]}>{status}</span>;
  };

  const columns: Column<Discharge>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as DischargeStatus) },
    { key: 'planned_date', header: 'Planned Date' },
    { key: 'medication_reconciled', header: 'Meds', render: (v) => v ? '✅' : '❌' },
    { key: 'insurance_cleared', header: 'Insurance', render: (v) => v ? '✅' : '❌' },
    { key: 'transport_arranged', header: 'Transport', render: (v) => v ? '✅' : '❌' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        {row.status === 'ready' && <button className="btn btn-success btn-sm" onClick={() => handleComplete(row)}>Complete</button>}
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Cancel">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Discharge Planning</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Create Discharge Plan</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
            <option value="">All</option>
            {DISCHARGE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={discharges} columns={columns} keyExtractor={d => d.id} />
            <div className="pagination">
              <span className="pagination-info">Showing {discharges.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={discharges.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Discharge Plan' : 'Create Discharge Plan'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem ? (
                <>
                  <div className="form-group">
                    <label className="form-label required">Patient</label>
                    <select className="form-select" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}>
                      <option value="">Select Patient</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Planned Date</label>
                    <input className="form-input" type="date" value={form.planned_date} onChange={e => setForm({ ...form, planned_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Discharge Diagnosis</label>
                    <textarea className="form-textarea" value={form.discharge_diagnosis} onChange={e => setForm({ ...form, discharge_diagnosis: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Discharge Instructions</label>
                    <textarea className="form-textarea" value={form.discharge_instructions || ''} onChange={e => setForm({ ...form, discharge_instructions: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Follow-up Appointment</label>
                    <input className="form-input" type="date" value={form.follow_up_appointment || ''} onChange={e => setForm({ ...form, follow_up_appointment: e.target.value })} />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value as DischargeStatus })}>
                      {DISCHARGE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Planned Date</label>
                    <input className="form-input" type="date" value={editForm.planned_date || ''} onChange={e => setEditForm({ ...editForm, planned_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Date</label>
                    <input className="form-input" type="date" value={editForm.actual_date || ''} onChange={e => setEditForm({ ...editForm, actual_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Discharge Diagnosis</label>
                    <textarea className="form-textarea" value={editForm.discharge_diagnosis || ''} onChange={e => setEditForm({ ...editForm, discharge_diagnosis: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Discharge Instructions</label>
                    <textarea className="form-textarea" value={editForm.discharge_instructions || ''} onChange={e => setEditForm({ ...editForm, discharge_instructions: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Follow-up Appointment</label>
                    <input className="form-input" type="date" value={editForm.follow_up_appointment || ''} onChange={e => setEditForm({ ...editForm, follow_up_appointment: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-checkbox">
                      <input type="checkbox" checked={editForm.medication_reconciled || false} onChange={e => setEditForm({ ...editForm, medication_reconciled: e.target.checked })} />
                      Medication Reconciled
                    </label>
                  </div>
                  <div className="form-group">
                    <label className="form-checkbox">
                      <input type="checkbox" checked={editForm.insurance_cleared || false} onChange={e => setEditForm({ ...editForm, insurance_cleared: e.target.checked })} />
                      Insurance Cleared
                    </label>
                  </div>
                  <div className="form-group">
                    <label className="form-checkbox">
                      <input type="checkbox" checked={editForm.transport_arranged || false} onChange={e => setEditForm({ ...editForm, transport_arranged: e.target.checked })} />
                      Transport Arranged
                    </label>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Discharge Summary</label>
                    <textarea className="form-textarea" value={editForm.discharge_summary || ''} onChange={e => setEditForm({ ...editForm, discharge_summary: e.target.value })} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}