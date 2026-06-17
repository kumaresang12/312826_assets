import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: PatientListParams) => {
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
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_patient(form);
      setToast('Patient created successfully');
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editPatient) return;
    try {
      const updateData: PatientUpdate = { ...form };
      await update_patient(editPatient.id, updateData);
      setToast('Patient updated successfully');
      setEditPatient(null);
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this patient?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deactivated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const resetForm = () => setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
  const openEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({ first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth, gender: p.gender, phone: p.phone, email: p.email, address_line1: p.address_line1, address_line2: p.address_line2, city: p.city, state: p.state, zip_code: p.zip_code, emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone, insurance_provider: p.insurance_provider, insurance_policy_number: p.insurance_policy_number, allergies: p.allergies });
    setShowModal(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'date_of_birth', header: 'DOB', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'gender', header: 'Gender', render: v => String(v).charAt(0).toUpperCase() + String(v).slice(1) },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); navigate(`/patients/${r.id}`); }}>View</button>
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEdit(r); }}>✏️</button>
        <button className="icon-btn delete" onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients ({total})</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditPatient(null); setShowModal(true); }}>+ Add Patient</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Name, MRN, Phone..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select onChange={e => setFilters(f => ({ ...f, status: e.target.value as PatientListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Gender</label>
          <select onChange={e => setFilters(f => ({ ...f, gender: e.target.value as PatientListParams['gender'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : <DataTable data={patients} columns={columns} />}
      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="required">First Name</label><input value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="required">Last Name</label><input value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Date of Birth</label><input type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="required">Gender</label><select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as PatientCreate['gender'] })}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Phone</label><input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="form-group"><label className="required">Email</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Address Line 1</label><input value={form.address_line1 || ''} onChange={e => setForm({ ...form, address_line1: e.target.value })} /></div>
              <div className="form-group"><label>Address Line 2</label><input value={form.address_line2 || ''} onChange={e => setForm({ ...form, address_line2: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>City</label><input value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} /></div>
                <div className="form-group"><label>State</label><input value={form.state || ''} onChange={e => setForm({ ...form, state: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Zip Code</label><input value={form.zip_code || ''} onChange={e => setForm({ ...form, zip_code: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Emergency Contact</label><input value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} /></div>
                <div className="form-group"><label>Emergency Phone</label><input value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Insurance Provider</label><input value={form.insurance_provider || ''} onChange={e => setForm({ ...form, insurance_provider: e.target.value })} /></div>
                <div className="form-group"><label>Policy Number</label><input value={form.insurance_policy_number || ''} onChange={e => setForm({ ...form, insurance_policy_number: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Allergies</label><textarea value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editPatient ? handleUpdate : handleCreate}>{editPatient ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}