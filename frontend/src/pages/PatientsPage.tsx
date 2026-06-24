import { useState, useEffect } from 'react';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Patient, PatientCreate, PatientUpdate, PatientListParams, Gender, BloodType } from '../types';
import { GENDER_OPTIONS, BLOOD_TYPE_OPTIONS } from '../types';
export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientCreate>({ name: '', email: '', phone: '', date_of_birth: '', gender: 'male' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients({ ...params, page, page_size: 20 });
      setPatients(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters((f) => ({ ...f, search: value })); setPage(1); }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const openCreateModal = () => {
    setEditingPatient(null);
    setForm({ name: '', email: '', phone: '', date_of_birth: '', gender: 'male' });
    setShowModal(true);
  };
  const openEditModal = (pat: Patient) => {
    setEditingPatient(pat);
    setForm({
      name: pat.name,
      email: pat.email,
      phone: pat.phone,
      date_of_birth: pat.date_of_birth,
      gender: pat.gender,
      address: pat.address,
      emergency_contact_name: pat.emergency_contact_name,
      emergency_contact_phone: pat.emergency_contact_phone,
      blood_type: pat.blood_type,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingPatient) {
        const updated = await update_patient(editingPatient.id, form as PatientUpdate);
        setPatients((d) => d.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Patient updated successfully');
      } else {
        const created = await create_patient(form);
        setPatients((d) => [...d, created]);
        setToast('Patient registered successfully');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return;
    try {
      await delete_patient(id);
      setPatients((d) => d.filter((x) => x.id !== id));
      setToast('Patient deleted successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const getGenderClass = (gender: Gender) => {
    switch (gender) {
      case 'male': return 'pill-blue';
      case 'female': return 'pill-pink';
      case 'other': return 'pill-purple';
      default: return 'pill-gray';
    }
  };
  const columns: Column<Patient>[] = [
    { key: 'patient_number', header: 'Patient #' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'gender', header: 'Gender', render: (_, row) => <span className={`pill ${getGenderClass(row.gender)}`}>{row.gender}</span> },
    { key: 'date_of_birth', header: 'Date of Birth' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Patient</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search by name, email, or phone..." onChange={(e) => handleSearchChange(e.target.value)} />
          <select className="filter-select" onChange={(e) => handleFilterChange('gender', e.target.value as Gender | '')}>
            <option value="">All Gender</option>
            {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : patients.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🏥</div>
            <div className="empty-state-text">No patients registered</div>
            <button className="btn btn-primary" onClick={openCreateModal}>+ Add Patient</button>
          </div>
        ) : (
          <>
            <DataTable data={patients} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPatient ? 'Edit Patient' : 'Register Patient'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender <span className="required">*</span></label>
                  <select className="form-select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}>
                    {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input type="text" className="form-input" value={form.emergency_contact_phone || ''} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Blood Type</label>
                <select className="form-select" value={form.blood_type || ''} onChange={(e) => setForm({ ...form, blood_type: e.target.value as BloodType || null })}>
                  <option value="">Select Blood Type</option>
                  {BLOOD_TYPE_OPTIONS.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}