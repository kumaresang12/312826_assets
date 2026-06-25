import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_patients, create_patient, update_patient, delete_patient } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS, BLOOD_TYPE_OPTIONS } from '../types';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientStatus, Gender, BloodType } from '../types';
function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: PatientStatus) {
  const map: Record<PatientStatus, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
  return map[status];
}
function getGenderPill(gender: Gender) {
  const map: Record<Gender, string> = { male: 'pill-blue', female: 'pill-pink', other: 'pill-gray' };
  return map[gender];
}
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', gender: 'male' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await get_patients(params);
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_patient(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', gender: 'male' });
      loadData(filters);
      setToast('Patient created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editPatient) return;
    setSubmitting(true);
    try {
      const data: PatientUpdate = { ...form };
      await update_patient(editPatient.id, data);
      setEditPatient(null);
      loadData(filters);
      setToast('Patient updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this patient?')) return;
    try {
      await delete_patient(id);
      loadData(filters);
      setToast('Patient deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'gender', header: 'Gender', render: v => <span className={`pill ${getGenderPill(v as Gender)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as PatientStatus)}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created At', render: v => formatDate(String(v)) }
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Patient</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by name, email, MRN..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PatientStatus || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : patients.length === 0 ? <div className="empty">No patients found</div> : (
          <>
            <DataTable data={patients} columns={columns} onRowClick={row => navigate(`/patients/${row.id}`)} actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => { setEditPatient(row); setForm({ first_name: row.first_name, last_name: row.last_name, email: row.email, phone: row.phone, date_of_birth: row.date_of_birth, gender: row.gender, address: row.address || '', blood_type: row.blood_type as BloodType || undefined, allergies: row.allergies, emergency_contact_name: row.emergency_contact_name, emergency_contact_phone: row.emergency_contact_phone, insurance_provider: row.insurance_provider, insurance_policy_number: row.insurance_policy_number }); }}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {Math.ceil(total / 20)}</span>
              <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {(showModal || editPatient) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditPatient(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditPatient(null); }}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender <span className="required">*</span></label>
                  <select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as Gender }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Blood Type</label>
                  <select className="form-select" value={form.blood_type || ''} onChange={e => setForm(f => ({ ...f, blood_type: e.target.value as BloodType || null }))}>
                    <option value="">Select</option>
                    {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Allergies</label>
                  <textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm(f => ({ ...f, insurance_provider: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Policy Number</label>
                  <input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm(f => ({ ...f, insurance_policy_number: e.target.value || null }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditPatient(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editPatient ? handleUpdate : handleCreate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}