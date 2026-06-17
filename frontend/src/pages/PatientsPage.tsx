import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, list_beds } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientStatus, BedResponse } from '../types';
import { PATIENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [vacantBeds, setVacantBeds] = useState<BedResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', medical_record_number: '', admission_diagnosis: '', allergies: '', bed_id: null, acuity_level: 3 });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [patientData, bedData] = await Promise.all([
        list_patients(filters),
        list_beds({ status: 'vacant', page_size: 100 }),
      ]);
      setPatients(patientData.items);
      setTotal(patientData.total);
      setVacantBeds(bedData.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters({ ...filters, search: value || undefined, page: 1 }), 300));
  };
  const handleCreate = async () => {
    try {
      await create_patient(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', date_of_birth: '', medical_record_number: '', admission_diagnosis: '', allergies: '', bed_id: null, acuity_level: 3 });
      setToast('Patient admitted successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editPatient) return;
    const update: PatientUpdate = { admission_diagnosis: form.admission_diagnosis, allergies: form.allergies, bed_id: form.bed_id, acuity_level: form.acuity_level };
    try {
      await update_patient(editPatient.id, update);
      setEditPatient(null);
      setToast('Patient updated successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<PatientResponse>[] = [
    { key: 'medical_record_number', header: 'MRN' },
    { key: 'full_name', header: 'Name' },
    { key: 'ward', header: 'Ward', render: v => v || '-' },
    { key: 'bed_number', header: 'Bed', render: v => v || '-' },
    { key: 'acuity_level', header: 'Acuity', render: v => <span className={`pill pill-${Number(v) <= 2 ? 'low' : Number(v) === 3 ? 'medium' : Number(v) === 4 ? 'high' : 'critical'}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'admission_date', header: 'Admitted', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={e => { e.stopPropagation(); navigate(`/patients/${row.id}`); }}>👁️</button>
        <button className="btn-icon" onClick={e => { e.stopPropagation(); setEditPatient(row); setForm({ first_name: row.first_name, last_name: row.last_name, date_of_birth: row.date_of_birth, medical_record_number: row.medical_record_number, admission_diagnosis: row.admission_diagnosis, allergies: row.allergies, bed_id: row.bed_id, acuity_level: row.acuity_level }); }}>✏️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Admit Patient</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Name or MRN..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as PatientStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button className="btn btn-secondary" style={{ alignSelf: 'flex-end' }} onClick={loadData}>Apply</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={patients} columns={columns} onRowClick={row => navigate(`/patients/${row.id}`)} />}
        <div className="pagination">
          <span className="pagination-info">Showing {patients.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={patients.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {(showModal || editPatient) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditPatient(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editPatient ? 'Edit Patient' : 'Admit New Patient'}</h2>
              <button className="btn-icon" onClick={() => { setShowModal(false); setEditPatient(null); }}>✕</button>
            </div>
            <div className="modal-body">
              {!editPatient && (
                <>
                  <div className="form-row">
                    <div className="form-group"><label className="required">First Name</label><input type="text" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                    <div className="form-group"><label className="required">Last Name</label><input type="text" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label className="required">Date of Birth</label><input type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
                    <div className="form-group"><label className="required">MRN</label><input type="text" value={form.medical_record_number} onChange={e => setForm({ ...form, medical_record_number: e.target.value })} /></div>
                  </div>
                </>
              )}
              <div className="form-group"><label>Admission Diagnosis</label><textarea value={form.admission_diagnosis || ''} onChange={e => setForm({ ...form, admission_diagnosis: e.target.value })} /></div>
              <div className="form-group"><label>Allergies</label><input type="text" value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group">
                  <label>Assign Bed</label>
                  <select value={form.bed_id || ''} onChange={e => setForm({ ...form, bed_id: e.target.value || null })}>
                    <option value="">No bed</option>
                    {vacantBeds.map(b => <option key={b.id} value={b.id}>{b.bed_number} - {b.ward}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Acuity Level</label>
                  <select value={form.acuity_level} onChange={e => setForm({ ...form, acuity_level: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditPatient(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editPatient ? handleUpdate : handleCreate}>{editPatient ? 'Update' : 'Admit'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}