import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient, list_beds } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, BedResponse } from '../types';
import { PATIENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [vacantBeds, setVacantBeds] = useState<BedResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', medical_record_number: '', diagnosis: '', acuity_level: 3, allergies: '', attending_physician: '', bed_id: null });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadPatients = async () => {
    setLoading(true);
    try {
      const data = await list_patients(filters);
      setPatients(data.items);
      setTotal(data.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadVacantBeds = async () => {
    try {
      const data = await list_beds({ status: 'vacant', page_size: 100 });
      setVacantBeds(data.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadPatients(); }, [filters]);
  useEffect(() => { loadVacantBeds(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters({ ...filters, search: value || undefined, page: 1 }), 300));
  };
  const handleCreate = async () => {
    try {
      await create_patient(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', date_of_birth: '', medical_record_number: '', diagnosis: '', acuity_level: 3, allergies: '', attending_physician: '', bed_id: null });
      setToast('Patient admitted successfully');
      loadPatients();
      loadVacantBeds();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingPatient) return;
    try {
      const updateData: PatientUpdate = { diagnosis: editingPatient.diagnosis, acuity_level: editingPatient.acuity_level, allergies: editingPatient.allergies, status: editingPatient.status, attending_physician: editingPatient.attending_physician, bed_id: editingPatient.bed_id };
      await update_patient(editingPatient.id, updateData);
      setEditingPatient(null);
      setToast('Patient updated successfully');
      loadPatients();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient record?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deleted successfully');
      loadPatients();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'medical_record_number', header: 'MRN' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'diagnosis', header: 'Diagnosis', render: v => v || '-' },
    { key: 'acuity_level', header: 'Acuity', render: v => <span className={`pill acuity-${v}`}>{String(v)}</span> },
    { key: 'bed_number', header: 'Bed', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'admission_date', header: 'Admitted', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => { setShowModal(true); loadVacantBeds(); }}>+ Admit Patient</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Name or MRN..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={patients} columns={columns} actions={row => (
            <>
              <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/patients/${row.id}`)}>View</button>
              <button className="btn btn-icon" onClick={() => setEditingPatient(row)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {patients.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-sm btn-secondary" disabled={patients.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Admit New Patient</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>First Name *</label><input value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="form-group"><label>Last Name *</label><input value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Date of Birth *</label><input type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label>MRN *</label><input value={form.medical_record_number} onChange={e => setForm({ ...form, medical_record_number: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Diagnosis</label><input value={form.diagnosis || ''} onChange={e => setForm({ ...form, diagnosis: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Acuity Level</label><select value={form.acuity_level || 3} onChange={e => setForm({ ...form, acuity_level: Number(e.target.value) })}>{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
                <div className="form-group"><label>Bed</label><select value={form.bed_id || ''} onChange={e => setForm({ ...form, bed_id: e.target.value || null })}><option value="">No bed assigned</option>{vacantBeds.map(b => <option key={b.id} value={b.id}>{b.bed_number} - {b.ward}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Allergies</label><textarea value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value })} /></div>
              <div className="form-group"><label>Attending Physician</label><input value={form.attending_physician || ''} onChange={e => setForm({ ...form, attending_physician: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Admit Patient</button>
            </div>
          </div>
        </div>
      )}
      {editingPatient && (
        <div className="modal-overlay" onClick={() => setEditingPatient(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setEditingPatient(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label>Diagnosis</label><input value={editingPatient.diagnosis || ''} onChange={e => setEditingPatient({ ...editingPatient, diagnosis: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Acuity Level</label><select value={editingPatient.acuity_level} onChange={e => setEditingPatient({ ...editingPatient, acuity_level: Number(e.target.value) })}>{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
                <div className="form-group"><label>Status</label><select value={editingPatient.status} onChange={e => setEditingPatient({ ...editingPatient, status: e.target.value as PatientResponse['status'] })}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Allergies</label><textarea value={editingPatient.allergies || ''} onChange={e => setEditingPatient({ ...editingPatient, allergies: e.target.value })} /></div>
              <div className="form-group"><label>Attending Physician</label><input value={editingPatient.attending_physician || ''} onChange={e => setEditingPatient({ ...editingPatient, attending_physician: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingPatient(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}