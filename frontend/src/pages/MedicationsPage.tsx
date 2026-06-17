import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_medications, create_medication, update_medication, delete_medication, administer_medication, list_patients } from '../api-client';
import type { MedicationResponse, MedicationCreate, MedicationUpdate, MedicationAdminister, MedicationListParams, MedicationStatus, MedicationRoute, PatientResponse } from '../types';
import { MEDICATION_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MedicationsPage() {
  const [searchParams] = useSearchParams();
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MedicationListParams>({ status: searchParams.get('status') as MedicationStatus || undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editMed, setEditMed] = useState<MedicationResponse | null>(null);
  const [administerMed, setAdministerMed] = useState<MedicationResponse | null>(null);
  const [form, setForm] = useState<MedicationCreate>({ patient_id: '', drug_name: '', dose: '', route: 'oral', frequency: '', scheduled_time: '', instructions: '', is_controlled: false });
  const [adminForm, setAdminForm] = useState<MedicationAdminister>({ administered_by: '', notes: '' });
  const loadData = async () => {
    setLoading(true);
    try {
      const [medData, patientData] = await Promise.all([
        list_medications(filters),
        list_patients({ status: 'admitted', page_size: 100 }),
      ]);
      setMedications(medData.items);
      setTotal(medData.total);
      setPatients(patientData.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_medication(form);
      setShowModal(false);
      setForm({ patient_id: '', drug_name: '', dose: '', route: 'oral', frequency: '', scheduled_time: '', instructions: '', is_controlled: false });
      setToast('Medication created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editMed) return;
    const update: MedicationUpdate = { dose: form.dose, route: form.route, frequency: form.frequency, scheduled_time: form.scheduled_time, instructions: form.instructions };
    try {
      await update_medication(editMed.id, update);
      setEditMed(null);
      setToast('Medication updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this medication?')) return;
    try {
      await delete_medication(id);
      setToast('Medication deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAdminister = async () => {
    if (!administerMed) return;
    try {
      await administer_medication(administerMed.id, adminForm);
      setAdministerMed(null);
      setAdminForm({ administered_by: '', notes: '' });
      setToast('Medication administered');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleString();
  const columns: Column<MedicationResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'drug_name', header: 'Drug' },
    { key: 'dose', header: 'Dose' },
    { key: 'route', header: 'Route' },
    { key: 'scheduled_time', header: 'Scheduled', render: v => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'administered_by', header: 'Administered By', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.status === 'scheduled' && <button className="btn btn-sm btn-primary" onClick={e => { e.stopPropagation(); setAdministerMed(row); }}>Administer</button>}
        <button className="btn-icon" onClick={e => { e.stopPropagation(); setEditMed(row); setForm({ patient_id: row.patient_id, drug_name: row.drug_name, dose: row.dose, route: row.route, frequency: row.frequency, scheduled_time: row.scheduled_time.slice(0, 16), instructions: row.instructions || '', is_controlled: row.is_controlled }); }}>✏️</button>
        <button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Medication</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Patient</label>
          <select value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as MedicationStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button className="btn btn-secondary" style={{ alignSelf: 'flex-end' }} onClick={loadData}>Apply</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={medications} columns={columns} />}
        <div className="pagination">
          <span className="pagination-info">Showing {medications.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={medications.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {(showModal || editMed) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditMed(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editMed ? 'Edit Medication' : 'Add Medication'}</h2>
              <button className="btn-icon" onClick={() => { setShowModal(false); setEditMed(null); }}>✕</button>
            </div>
            <div className="modal-body">
              {!editMed && (
                <div className="form-group">
                  <label className="required">Patient</label>
                  <select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}>
                    <option value="">Select patient</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="required">Drug Name</label><input type="text" value={form.drug_name} onChange={e => setForm({ ...form, drug_name: e.target.value })} disabled={!!editMed} /></div>
              <div className="form-row">
                <div className="form-group"><label className="required">Dose</label><input type="text" value={form.dose} onChange={e => setForm({ ...form, dose: e.target.value })} /></div>
                <div className="form-group">
                  <label className="required">Route</label>
                  <select value={form.route} onChange={e => setForm({ ...form, route: e.target.value as MedicationRoute })}>
                    {MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Frequency</label><input type="text" value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })} /></div>
                <div className="form-group"><label className="required">Scheduled Time</label><input type="datetime-local" value={form.scheduled_time} onChange={e => setForm({ ...form, scheduled_time: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Instructions</label><textarea value={form.instructions || ''} onChange={e => setForm({ ...form, instructions: e.target.value })} /></div>
              {!editMed && <div className="form-group"><label><input type="checkbox" checked={form.is_controlled} onChange={e => setForm({ ...form, is_controlled: e.target.checked })} /> Controlled Substance</label></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditMed(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editMed ? handleUpdate : handleCreate}>{editMed ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {administerMed && (
        <div className="modal-overlay" onClick={() => setAdministerMed(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Administer Medication</h2>
              <button className="btn-icon" onClick={() => setAdministerMed(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p><strong>{administerMed.drug_name}</strong> - {administerMed.dose} ({administerMed.route})</p>
              <p>Patient: {administerMed.patient_name}</p>
              <div className="form-group"><label className="required">Administered By</label><input type="text" value={adminForm.administered_by} onChange={e => setAdminForm({ ...adminForm, administered_by: e.target.value })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={adminForm.notes || ''} onChange={e => setAdminForm({ ...adminForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAdministerMed(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdminister}>Confirm Administration</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}