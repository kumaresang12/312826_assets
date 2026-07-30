import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient, check_patient_duplicates, export_patients } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { PatientResponse, PatientListParams, PatientCreateRequest, PatientUpdateRequest, DuplicateCheckResponse } from '../types';
import { GENDER_OPTIONS, STATUS_OPTIONS } from '../types';
export default function PatientsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreateRequest>({ first_name: '', last_name: '', date_of_birth: '', gender: 'Male', mobile_phone: '', address_line1: '', city: '', state: '', postal_code: '' });
  const [saving, setSaving] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateCheckResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const userStr = localStorage.getItem('user');
  const isAdmin = userStr ? JSON.parse(userStr).role === 'admin' : false;
  useEffect(() => {
    if (location.state?.openCreate) {
      setModalOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);
  const loadPatients = async (p: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(p);
      setPatients(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadPatients(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300));
  };
  const openCreate = () => {
    setEditPatient(null);
    setDuplicates(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'Male', mobile_phone: '', address_line1: '', city: '', state: '', postal_code: '' });
    setModalOpen(true);
  };
  const openEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setDuplicates(null);
    setForm({ first_name: p.first_name, middle_name: p.middle_name, last_name: p.last_name, preferred_name: p.preferred_name, date_of_birth: p.date_of_birth, gender: p.gender, mobile_phone: p.mobile_phone, email: p.email, alternate_phone: p.alternate_phone, address_line1: p.address_line1, address_line2: p.address_line2, city: p.city, state: p.state, postal_code: p.postal_code, emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone, emergency_contact_relationship: p.emergency_contact_relationship });
    setModalOpen(true);
  };
  const handleCheckDuplicates = async () => {
    try {
      const res = await check_patient_duplicates({ first_name: form.first_name, last_name: form.last_name, date_of_birth: form.date_of_birth, mobile_phone: form.mobile_phone });
      setDuplicates(res);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleSave = async (forceCreate = false) => {
    setSaving(true);
    try {
      if (editPatient) {
        const updateData: PatientUpdateRequest = { ...form };
        await update_patient(editPatient.id, updateData);
        setToast('Patient updated successfully');
      } else {
        await create_patient({ ...form, force_create: forceCreate });
        setToast('Patient created successfully');
      }
      setModalOpen(false);
      loadPatients(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deleted');
      loadPatients(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleExport = async () => {
    try {
      const blob = await export_patients(filters.status);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'patients.csv';
      a.click();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'patient_id', header: 'Patient ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'date_of_birth', header: 'DOB', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'age', header: 'Age' },
    { key: 'gender', header: 'Gender', render: v => <span className={`pill ${v === 'Male' ? 'pill-blue' : v === 'Female' ? 'pill-pink' : 'pill-gray'}`}>{v as string}</span> },
    { key: 'mobile_phone', header: 'Phone' },
    { key: 'city', header: 'City' },
    { key: 'state', header: 'State' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'active' ? 'pill-green' : 'pill-gray'}`}>{v as string}</span> },
    { key: 'created_at', header: 'Registered', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => navigate(`/patients/${row.id}`)}>👁️</button>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        {isAdmin && <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Patients ({total})</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          {isAdmin && <button className="btn btn-secondary" onClick={handleExport}>📥 Export</button>}
          <button className="btn btn-primary" onClick={openCreate}>+ Add Patient</button>
        </div>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name, ID, Phone..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Gender</label>
          <select className="filter-select" value={filters.gender || ''} onChange={e => setFilters({ ...filters, gender: e.target.value as PatientListParams['gender'], page: 1 })}>
            <option value="">All</option>
            {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">City</label>
          <input className="filter-input" value={filters.city || ''} onChange={e => setFilters({ ...filters, city: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">State</label>
          <input className="filter-input" value={filters.state || ''} onChange={e => setFilters({ ...filters, state: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as PatientListParams['status'], page: 1 })}>
            <option value="">All</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={patients} columns={columns} loading={loading} emptyMessage="No patients found" onRowClick={p => navigate(`/patients/${p.id}`)} />
      <div className="card pagination">
        <div className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</div>
        <div className="pagination-btns">
          <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editPatient ? 'Edit Patient' : 'Register New Patient'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              {duplicates && duplicates.has_potential_duplicates && (
                <div className="warning-banner">
                  <div className="warning-title">⚠️ Potential Duplicates Found</div>
                  <ul className="warning-list">
                    {duplicates.potential_duplicates.map(d => (
                      <li key={d.patient.id}>{d.patient.first_name} {d.patient.last_name} ({d.patient.patient_id}) - {d.match_score}% match</li>
                    ))}
                  </ul>
                  <div className="warning-actions">
                    <button className="btn btn-secondary" onClick={() => setDuplicates(null)}>Cancel</button>
                    <button className="btn btn-primary" onClick={() => handleSave(true)}>Proceed Anyway</button>
                  </div>
                </div>
              )}
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input className="form-input" value={form.middle_name || ''} onChange={e => setForm({ ...form, middle_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Name</label>
                  <input className="form-input" value={form.preferred_name || ''} onChange={e => setForm({ ...form, preferred_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender <span className="required">*</span></label>
                  <select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as PatientCreateRequest['gender'] })}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile Phone <span className="required">*</span></label>
                  <input type="tel" className="form-input" placeholder="+1234567890" value={form.mobile_phone} onChange={e => setForm({ ...form, mobile_phone: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Alternate Phone</label>
                  <input type="tel" className="form-input" value={form.alternate_phone || ''} onChange={e => setForm({ ...form, alternate_phone: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Address Line 1 <span className="required">*</span></label>
                  <input className="form-input" value={form.address_line1} onChange={e => setForm({ ...form, address_line1: e.target.value })} required />
                </div>
                <div className="form-group full">
                  <label className="form-label">Address Line 2</label>
                  <input className="form-input" value={form.address_line2 || ''} onChange={e => setForm({ ...form, address_line2: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">City <span className="required">*</span></label>
                  <input className="form-input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">State <span className="required">*</span></label>
                  <input className="form-input" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Postal Code <span className="required">*</span></label>
                  <input className="form-input" value={form.postal_code} onChange={e => setForm({ ...form, postal_code: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input type="tel" className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Relationship</label>
                  <input className="form-input" value={form.emergency_contact_relationship || ''} onChange={e => setForm({ ...form, emergency_contact_relationship: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              {!editPatient && <button className="btn btn-secondary" onClick={handleCheckDuplicates}>Check Duplicates</button>}
              <button className="btn btn-primary" onClick={() => handleSave()} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}