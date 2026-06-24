import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS, BLOOD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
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
    status: (searchParams.get('status') as PatientListParams['status']) || undefined,
    gender: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({
    first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone_number: ''
  });
  const [saving, setSaving] = useState(false);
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
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone_number: '' });
    setShowModal(true);
  };
  const openEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({
      first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth,
      gender: p.gender, phone_number: p.phone_number, email: p.email, address: p.address,
      emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone,
      insurance_provider: p.insurance_provider, insurance_policy_number: p.insurance_policy_number,
      blood_type: p.blood_type, allergies: p.allergies
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editPatient) {
        const updated = await update_patient(editPatient.id, form as PatientUpdate);
        setPatients(ps => ps.map(p => p.id === updated.id ? updated : p));
        setToast('Patient updated');
      } else {
        await create_patient(form);
        loadData(filters);
        setToast('Patient created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_patient(id);
      setPatients(ps => ps.filter(p => p.id !== id));
      setToast('Patient deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const getStatusPill = (s: string) => {
    const cls = s === 'active' ? 'pill-green' : s === 'discharged' ? 'pill-blue' : 'pill-gray';
    return <span className={`pill ${cls}`}>{s}</span>;
  };
  const getGenderClass = (g: string) => g === 'male' ? 'text-male' : g === 'female' ? 'text-female' : 'text-other';
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'date_of_birth', header: 'Date of Birth', render: v => formatDate(String(v)) },
    { key: 'gender', header: 'Gender', render: v => <span className={getGenderClass(String(v))}>{String(v)}</span> },
    { key: 'phone_number', header: 'Phone' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="action-btn view" title="View" onClick={() => navigate(`/patients/${r.id}`)}>👁️</button>
        <button className="action-btn edit" title="Edit" onClick={() => openEdit(r)}>✏️</button>
        <button className="action-btn delete" title="Delete" onClick={() => handleDelete(r.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Patient</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or MRN" defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Gender</label>
          <select className="filter-select" value={filters.gender || ''} onChange={e => handleFilterChange('gender', e.target.value)}>
            <option value="">All</option>
            {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <div className="table-container">
        {loading ? <div className="loading"><div className="spinner" /></div> :
         error ? <div className="empty-state" style={{ color: 'var(--danger)' }}>Error: {error}</div> :
         <DataTable data={patients} columns={columns} keyField="id" />}
        {!loading && !error && totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {patients.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input className="form-input" type="date" required value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender <span className="required">*</span></label>
                    <select className="form-select" required value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as typeof form.gender })}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone <span className="required">*</span></label>
                    <input className="form-input" required value={form.phone_number} onChange={e => setForm({ ...form, phone_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Provider</label>
                    <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm({ ...form, insurance_provider: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Policy Number</label>
                    <input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm({ ...form, insurance_policy_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Type</label>
                    <select className="form-select" value={form.blood_type || ''} onChange={e => setForm({ ...form, blood_type: e.target.value as typeof form.blood_type || undefined })}>
                      <option value="">Select</option>
                      {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Allergies</label>
                    <textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}