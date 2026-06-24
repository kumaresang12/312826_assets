import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_patients, get_departments, get_staff, create_patient, update_patient, delete_patient } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import type { PatientResponse, PatientListParams, PatientCreate, PatientUpdate, DepartmentResponse, StaffResponse, PatientStatus, Gender } from '../types';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [doctors, setDoctors] = useState<StaffResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', department_id: '' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [deptRes, staffRes] = await Promise.all([get_departments({ page_size: 100 }), get_staff({ role: 'doctor', page_size: 100 })]);
        setDepartments(deptRes.items);
        setDoctors(staffRes.items);
      } catch (e) { setError((e as Error).message); }
    };
    loadRefs();
  }, []);
  useEffect(() => {
    loadPatients();
  }, [filters, page]);
  const loadPatients = async () => {
    setLoading(true);
    try {
      const res = await get_patients({ ...filters, page, page_size: 20 });
      setPatients(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300);
    setDebounce(t);
  };
  const handleCreate = () => {
    setEditingPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', department_id: departments[0]?.id || '' });
    setShowModal(true);
  };
  const handleEdit = (patient: PatientResponse) => {
    setEditingPatient(patient);
    setForm({
      first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth,
      gender: patient.gender, department_id: patient.department_id, assigned_doctor_id: patient.assigned_doctor_id,
      room_number: patient.room_number, bed_number: patient.bed_number, diagnosis: patient.diagnosis,
      allergies: patient.allergies, emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone
    });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this patient?')) return;
    try { await delete_patient(id); setToast('Patient deleted'); loadPatients(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingPatient) {
        await update_patient(editingPatient.id, form as PatientUpdate);
        setToast('Patient updated');
      } else {
        await create_patient(form);
        setToast('Patient created');
      }
      setShowModal(false);
      loadPatients();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleStatusChange = async (patient: PatientResponse, status: PatientStatus) => {
    try {
      await update_patient(patient.id, { status });
      loadPatients();
    } catch (e) { setToast((e as Error).message); }
  };
  const statusPillClass = (status: PatientStatus) => {
    if (status === 'admitted') return 'pill pill-green';
    if (status === 'discharged') return 'pill pill-gray';
    return 'pill pill-blue';
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'department_name', header: 'Department' },
    { key: 'room_number', header: 'Room/Bed', render: (_, row) => row.room_number ? `${row.room_number}/${row.bed_number || '-'}` : '-' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value as PatientStatus)}>
        {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'admission_date', header: 'Admission Date', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'assigned_doctor_name', header: 'Assigned Doctor', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => navigate(`/patients/${row.id}`)}>👁️</button>
        <button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Patient</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search name or MRN..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as PatientStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.department_id || ''} onChange={e => { setFilters(f => ({ ...f, department_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Departments</option>
          {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={patients} columns={columns} keyField="id" />}
        <div className="pagination">
          <span className="pagination-info">Showing {patients.length} of {total}</span>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Gender</label>
                <select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as Gender }))}>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Department</label>
                <select className="form-select" value={form.department_id} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))}>
                  <option value="">Select...</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Doctor</label>
                <select className="form-select" value={form.assigned_doctor_id || ''} onChange={e => setForm(f => ({ ...f, assigned_doctor_id: e.target.value || null }))}>
                  <option value="">None</option>
                  {doctors.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Room Number</label>
                <input className="form-input" value={form.room_number || ''} onChange={e => setForm(f => ({ ...f, room_number: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Bed Number</label>
                <input className="form-input" value={form.bed_number || ''} onChange={e => setForm(f => ({ ...f, bed_number: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Diagnosis</label>
                <textarea className="form-textarea" value={form.diagnosis || ''} onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}