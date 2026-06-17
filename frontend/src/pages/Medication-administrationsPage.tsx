import { useState, useEffect } from 'react';
import { list_medication_administrations, create_medication_administration, update_medication_administration, delete_medication_administration, list_patients } from '../api-client';
import type { MedicationAdministrationResponse, MedicationAdministrationCreate, MedicationAdministrationUpdate, MedicationListParams, PatientResponse } from '../types';
import { MEDICATION_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MedicationAdministrationsPage() {
  const [medications, setMedications] = useState<MedicationAdministrationResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MedicationListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingMed, setEditingMed] = useState<MedicationAdministrationResponse | null>(null);
  const [form, setForm] = useState<MedicationAdministrationCreate>({ patient_id: '', medication_name: '', dosage: '', route: 'oral', scheduled_time: '', notes: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [administering, setAdministering] = useState<string | null>(null);
  const loadMedications = async () => {
    setLoading(true);
    try {
      const data = await list_medication_administrations(filters);
      setMedications(data.items);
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
  useEffect(() => { loadMedications(); }, [filters]);
  useEffect(() => { loadPatients(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_medication_administration(form);
      setShowModal(false);
      setForm({ patient_id: '', medication_name: '', dosage: '', route: 'oral', scheduled_time: '', notes: '' });
      setToast('Medication scheduled');
      loadMedications();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingMed) return;
    try {
      const updateData: MedicationAdministrationUpdate = { status: editingMed.status, administered_by: editingMed.administered_by, notes: editingMed.notes };
      await update_medication_administration(editingMed.id, updateData);
      setEditingMed(null);
      setToast('Medication updated');
      loadMedications();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAdminister = async (med: MedicationAdministrationResponse) => {
    setAdministering(med.id);
    try {
      await update_medication_administration(med.id, { status: 'administered', administered_time: new Date().toISOString(), administered_by: 'Current Nurse' });
      setToast('Medication administered');
      loadMedications();
    } catch (e) { setToast((e as Error).message); }
    finally { setAdministering(null); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this medication record?')) return;
    try {
      await delete_medication_administration(id);
      setToast('Medication deleted');
      loadMedications();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<MedicationAdministrationResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'medication_name', header: 'Medication' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'route', header: 'Route' },
    { key: 'scheduled_time', header: 'Scheduled', render: v => new Date(String(v)).toLocaleString() },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'administered_by', header: 'Administered By', render: v => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medication Administration</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Schedule Medication</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Patient</label>
          <select value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Date From</label>
          <input type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Date To</label>
          <input type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={medications} columns={columns} actions={row => (
            <>
              {row.status === 'scheduled' && (
                <button className="btn btn-sm btn-primary" disabled={administering === row.id} onClick={() => handleAdminister(row)}>
                  {administering === row.id ? 'Administering...' : 'Administer'}
                </button>
              )}
              <button className="btn btn-icon" onClick={() => setEditingMed(row)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {medications.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-sm btn-secondary" disabled={medications.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Schedule Medication</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Patient *</label><select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}</select></div>
              <div className="form-group"><label>Medication Name *</label><input value={form.medication_name} onChange={e => setForm({ ...form, medication_name: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Dosage *</label><input value={form.dosage} onChange={e => setForm({ ...form, dosage: e.target.value })} /></div>
                <div className="form-group"><label>Route *</label><select value={form.route} onChange={e => setForm({ ...form, route: e.target.value as MedicationAdministrationCreate['route'] })}>{MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Scheduled Time *</label><input type="datetime-local" value={form.scheduled_time} onChange={e => setForm({ ...form, scheduled_time: e.target.value })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Schedule</button></div>
          </div>
        </div>
      )}
      {editingMed && (
        <div className="modal-overlay" onClick={() => setEditingMed(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Medication</h2><button className="modal-close" onClick={() => setEditingMed(null)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Status</label><select value={editingMed.status} onChange={e => setEditingMed({ ...editingMed, status: e.target.value as MedicationAdministrationResponse['status'] })}>{MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Administered By</label><input value={editingMed.administered_by || ''} onChange={e => setEditingMed({ ...editingMed, administered_by: e.target.value })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={editingMed.notes || ''} onChange={e => setEditingMed({ ...editingMed, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingMed(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}