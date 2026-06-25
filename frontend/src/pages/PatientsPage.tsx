import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { Patient, PatientCreate, PatientUpdate, PatientListParams, PatientGender, PatientStatus, BloodType } from '../types';
import { PATIENT_STATUS_OPTIONS, PATIENT_GENDER_OPTIONS, BLOOD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientCreate>({
    first_name: '', last_name: '', date_of_birth: '', gender: 'male', email: '', phone: '',
    address: '', emergency_contact_name: '', emergency_contact_phone: '',
    insurance_provider: null, insurance_policy_number: null, blood_type: null, allergies: null,
  });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setSearchDebounce(t);
  };
  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditPatient(null);
    setForm({
      first_name: '', last_name: '', date_of_birth: '', gender: 'male', email: '', phone: '',
      address: '', emergency_contact_name: '', emergency_contact_phone: '',
      insurance_provider: null, insurance_policy_number: null, blood_type: null, allergies: null,
    });
    setModalOpen(true);
  };
  const openEdit = (p: Patient) => {
    setEditPatient(p);
    setForm({
      first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth,
      gender: p.gender, email: p.email, phone: p.phone, address: p.address || '',
      emergency_contact_name: p.emergency_contact_name || '', emergency_contact_phone: p.emergency_contact_phone || '',
      insurance_provider: p.insurance_provider, insurance_policy_number: p.insurance_policy_number,
      blood_type: p.blood_type, allergies: p.allergies,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editPatient) {
        const data: PatientUpdate = { ...form, status: (document.getElementById('status-select') as HTMLSelectElement)?.value as PatientStatus };
        await update_patient(editPatient.id, data);
        setToast('Patient updated');
      } else {
        await create_patient(form);
        setToast('Patient created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this patient?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s}</span>;
  };
  const columns: Column<Patient>[] = [
    { key: 'patient_number', header: 'Patient #' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB', render: (v) => formatDate(v as string) },
    { key: 'gender', header: 'Gender', render: (v) => (v as string).charAt(0).toUpperCase() + (v as string).slice(1) },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={() => navigate(`/patients/${row.id}`)} title="View">👁️</button>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Patient</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input className="filter-input" placeholder="Name, email, phone..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Gender</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('gender', e.target.value)}>
            <option value="">All</option>
            {PATIENT_GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
          </select>
        </div>
      </div>
      <DataTable<Patient> data={patients} columns={columns} loading={loading} emptyMessage="No patients found" />
      <div className="pagination">
        <div className="pagination-info">Showing {patients.length} of {total} patients</div>
        <div className="pagination-buttons">
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Date of Birth <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Gender <span className="required">*</span></label>
                  <select className="form-select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as PatientGender })}>
                    {PATIENT_GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group full-width">
                  <label>Address</label>
                  <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={(e) => setForm({ ...form, insurance_provider: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label>Policy Number</label>
                  <input className="form-input" value={form.insurance_policy_number || ''} onChange={(e) => setForm({ ...form, insurance_policy_number: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label>Blood Type</label>
                  <select className="form-select" value={form.blood_type || ''} onChange={(e) => setForm({ ...form, blood_type: e.target.value as BloodType || null })}>
                    <option value="">Unknown</option>
                    {BLOOD_TYPE_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                {editPatient && (
                  <div className="form-group">
                    <label>Status</label>
                    <select id="status-select" className="form-select" defaultValue={editPatient.status}>
                      {PATIENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group full-width">
                  <label>Allergies</label>
                  <textarea className="form-textarea" value={form.allergies || ''} onChange={(e) => setForm({ ...form, allergies: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editPatient ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}