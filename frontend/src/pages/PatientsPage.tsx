import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams } from '../types';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({
    search: '', status: searchParams.get('status') as PatientListParams['status'] || undefined,
    insurance_provider: '', page: 1, page_size: 20
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({
    first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '',
    address_line1: '', address_line2: null, city: '', state: '', zip_code: '',
    insurance_provider: null, insurance_policy_number: null, emergency_contact_name: null, emergency_contact_phone: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadPatients();
  }, [filters]);
  const loadPatients = async () => {
    setLoading(true);
    try {
      const data = await list_patients(filters);
      setPatients(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_patient(form);
      setShowModal(false);
      resetForm();
      loadPatients();
      showToast('Patient created successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingPatient) return;
    setSubmitting(true);
    try {
      const updateData: PatientUpdate = { ...form };
      await update_patient(editingPatient.id, updateData);
      setShowModal(false);
      setEditingPatient(null);
      resetForm();
      loadPatients();
      showToast('Patient updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this patient?')) return;
    try {
      await delete_patient(id);
      loadPatients();
      showToast('Patient deactivated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openEdit = (patient: PatientResponse) => {
    setEditingPatient(patient);
    setForm({
      first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth,
      gender: patient.gender, phone: patient.phone, email: patient.email, address_line1: patient.address_line1 || '',
      address_line2: patient.address_line2, city: patient.city || '', state: patient.state || '', zip_code: patient.zip_code || '',
      insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number,
      emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({
      first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '',
      address_line1: '', address_line2: null, city: '', state: '', zip_code: '',
      insurance_provider: null, insurance_policy_number: null, emergency_contact_name: null, emergency_contact_phone: null
    });
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.last_name}, ${row.first_name}` },
    { key: 'date_of_birth', header: 'Date of Birth', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'gender', header: 'Gender', render: v => String(v).replace('_', ' ') },
    { key: 'phone', header: 'Phone' },
    { key: 'insurance_provider', header: 'Insurance Provider', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/patients/${row.id}`)}>View</button>
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ];
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => { setEditingPatient(null); resetForm(); setShowModal(true); }}>+ Add Patient</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by name, MRN, phone..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PatientListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input className="filter-input" placeholder="Insurance Provider" value={filters.insurance_provider || ''} onChange={e => setFilters(f => ({ ...f, insurance_provider: e.target.value, page: 1 }))} />
        </div>
        <DataTable data={patients} columns={columns} loading={loading} emptyMessage="No patients found." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Gender</label>
                  <select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientCreate['gender'] }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={form.address_line1 || ''} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={form.address_line2 || ''} onChange={e => setForm(f => ({ ...f, address_line2: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input className="form-input" value={form.zip_code || ''} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value }))} />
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
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={editingPatient ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : editingPatient ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}