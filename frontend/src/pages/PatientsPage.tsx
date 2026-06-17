import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreateRequest, PatientUpdateRequest, PatientListParams } from '../types';
import { PATIENT_STATUS_OPTIONS, INSURANCE_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatPhone(p: string) {
  const clean = p.replace(/\D/g, '');
  if (clean.length === 10) return `(${clean.slice(0,3)}) ${clean.slice(3,6)}-${clean.slice(6)}`;
  return p;
}
function getStatusPill(status?: string) {
  const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-black' };
  return <span className={`pill ${colors[status || ''] || 'pill-gray'}`}>{status || 'N/A'}</span>;
}
function getInsurancePill(status?: string) {
  const colors: Record<string, string> = { verified: 'pill-green', pending: 'pill-yellow', expired: 'pill-red', none: 'pill-gray' };
  return <span className={`pill ${colors[status || ''] || 'pill-gray'}`}>{status || 'none'}</span>;
}
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreateRequest>({ first_name: '', last_name: '', date_of_birth: '', gender: 'unknown', phone: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = () => {
    setEditPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'unknown', phone: '' });
    setShowModal(true);
  };
  const handleEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({
      first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth,
      gender: p.gender, phone: p.phone, email: p.email, address_line1: p.address_line1,
      address_line2: p.address_line2, city: p.city, state: p.state, zip_code: p.zip_code,
      insurance_provider: p.insurance_provider, insurance_policy_number: p.insurance_policy_number,
      insurance_group_number: p.insurance_group_number, emergency_contact_name: p.emergency_contact_name,
      emergency_contact_phone: p.emergency_contact_phone
    });
    setShowModal(true);
  };
  const handleDelete = async (p: PatientResponse) => {
    if (!window.confirm('Deactivate this patient?')) return;
    try {
      await delete_patient(p.id);
      setToast({ msg: 'Patient deactivated', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editPatient) {
        const upd: PatientUpdateRequest = { ...form };
        await update_patient(editPatient.id, upd);
        setToast({ msg: 'Patient updated', type: 'success' });
      } else {
        await create_patient(form);
        setToast({ msg: 'Patient created', type: 'success' });
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB', render: v => formatDate(v as string) },
    { key: 'phone', header: 'Phone', render: v => formatPhone(v as string) },
    { key: 'insurance_status', header: 'Insurance', render: v => getInsurancePill(v as string) },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Patient</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search name, MRN, phone..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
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
        {loading ? <div className="loading">Loading...</div> : patients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No patients found</p>
            <button className="btn btn-primary" onClick={handleCreate}>Add Patient</button>
          </div>
        ) : (
          <>
            <DataTable data={patients} columns={columns} onView={p => navigate(`/patients/${p.id}`)} onEdit={handleEdit} onDelete={handleDelete} />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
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
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input className="form-input" type="date" required value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender <span className="required">*</span></label>
                    <select className="form-select" required value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as typeof form.gender }))}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone <span className="required">*</span></label>
                    <input className="form-input" required value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1</label>
                  <input className="form-input" value={form.address_line1 || ''} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value || undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input className="form-input" value={form.address_line2 || ''} onChange={e => setForm(f => ({ ...f, address_line2: e.target.value || undefined }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input className="form-input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input className="form-input" value={form.zip_code || ''} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value || undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm(f => ({ ...f, insurance_provider: e.target.value || undefined }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Policy Number</label>
                    <input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm(f => ({ ...f, insurance_policy_number: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Group Number</label>
                    <input className="form-input" value={form.insurance_group_number || ''} onChange={e => setForm(f => ({ ...f, insurance_group_number: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact</label>
                    <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Phone</label>
                    <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || undefined }))} />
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
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}