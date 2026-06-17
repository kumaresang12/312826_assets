import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams } from '../types';
import { PATIENT_STATUS_OPTIONS, INSURANCE_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPill = (s: string) => {
  const cls = s === 'active' ? 'pill-green' : s === 'inactive' ? 'pill-gray' : 'pill-black';
  return <span className={`pill ${cls}`}>{s}</span>;
};
const insurancePill = (s: string) => {
  const cls = s === 'verified' ? 'pill-green' : s === 'pending' ? 'pill-yellow' : s === 'expired' ? 'pill-red' : 'pill-gray';
  return <span className={`pill ${cls}`}>{s}</span>;
};
export default function PatientsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({
    search: '',
    status: searchParams.get('status') as PatientListParams['status'] || undefined,
    insurance_status: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({
    first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(p);
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '' });
    setShowModal(true);
  };
  const openEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({
      first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth,
      gender: p.gender, phone: p.phone, email: p.email, address_line1: p.address_line1,
      address_line2: p.address_line2, city: p.city, state: p.state, zip_code: p.zip_code,
      insurance_provider: p.insurance_provider, insurance_policy_number: p.insurance_policy_number,
      emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editPatient) {
        const updated = await update_patient(editPatient.id, form as PatientUpdate);
        setPatients(ps => ps.map(p => p.id === updated.id ? updated : p));
        setToast('Patient updated');
      } else {
        const created = await create_patient(form);
        setPatients(ps => [created, ...ps]);
        setToast('Patient created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Deactivate this patient?')) return;
    try {
      await delete_patient(id);
      setPatients(ps => ps.filter(p => p.id !== id));
      setToast('Patient deactivated');
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'phone', header: 'Phone' },
    { key: 'insurance_status', header: 'Insurance', render: v => insurancePill(v as string) },
    { key: 'status', header: 'Status', render: v => statusPill(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Patient</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search by name, MRN, phone..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PatientListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.insurance_status || ''} onChange={e => setFilters(f => ({ ...f, insurance_status: e.target.value as PatientListParams['insurance_status'] || undefined, page: 1 }))}>
          <option value="">All Insurance</option>
          {INSURANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : patients.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No patients found.</div>
            <button className="btn btn-primary" onClick={openCreate}>Add Patient</button>
          </div>
        ) : (
          <>
            <DataTable data={patients} columns={columns} onRowClick={p => navigate(`/patients/${p.id}`)} actions={p => (
              <>
                <button className="btn-icon" onClick={() => openEdit(p)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(p.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {patients.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Gender</label><select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientCreate['gender'] }))}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address Line 1</label><input className="form-input" value={form.address_line1 || ''} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Address Line 2</label><input className="form-input" value={form.address_line2 || ''} onChange={e => setForm(f => ({ ...f, address_line2: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">City</label><input className="form-input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="form-input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Zip Code</label><input className="form-input" value={form.zip_code || ''} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Insurance Provider</label><input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm(f => ({ ...f, insurance_provider: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Policy Number</label><input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm(f => ({ ...f, insurance_policy_number: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Emergency Contact</label><input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Emergency Phone</label><input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}