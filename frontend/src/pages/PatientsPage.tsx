import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { get_patients, create_patient, update_patient, delete_patient, check_patient_duplicates } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { PatientResponse, PatientCreateRequest, PatientUpdateRequest, PatientListParams, DuplicateCheckResponse, PotentialDuplicate } from '../types';
import { GENDER_OPTIONS } from '../types';
type Gender = typeof GENDER_OPTIONS[number];
const initialForm: PatientCreateRequest = {
  first_name: '', last_name: '', middle_name: null, preferred_name: null,
  date_of_birth: '', gender: 'male', mobile_phone: '',
  email: null, alternate_phone: null, address_line_1: null, address_line_2: null,
  city: null, state_province: null, postal_code: null,
  emergency_contact_name: null, emergency_contact_phone: null, emergency_contact_relationship: null,
  force_create: false
};
export default function PatientsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  const isAdmin = user?.role === 'admin';
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreateRequest>(initialForm);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateCheckResponse | null>(null);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);
  useEffect(() => {
    if ((location.state as { openCreate?: boolean })?.openCreate) {
      setShowModal(true);
      window.history.replaceState({}, document.title);
    }
  }, [location]);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await get_patients(filters);
      setPatients(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as PatientListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const calculateAge = (dob: string) => {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'patient_number', header: 'Patient #', render: v => <span className="patient-number">{String(v)}</span> },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB', render: v => <>{formatDate(String(v))} ({calculateAge(String(v))})</> },
    { key: 'gender', header: 'Gender', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'mobile_phone', header: 'Phone' },
    { key: 'city', header: 'City', render: v => v ?? '—' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill pill-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => navigate(`/patients/${row.id}`)}>👁</button>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(row)}>✏️</button>
          {isAdmin && <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>}
        </div>
      )
    }
  ];
  const openCreate = () => {
    setEditPatient(null);
    setForm(initialForm);
    setStep(1);
    setDuplicates(null);
    setShowDuplicateWarning(false);
    setShowModal(true);
  };
  const openEdit = (patient: PatientResponse) => {
    setEditPatient(patient);
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      middle_name: patient.middle_name,
      preferred_name: patient.preferred_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      mobile_phone: patient.mobile_phone,
      email: patient.email,
      alternate_phone: patient.alternate_phone,
      address_line_1: patient.address_line_1,
      address_line_2: patient.address_line_2,
      city: patient.city,
      state_province: patient.state_province,
      postal_code: patient.postal_code,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      emergency_contact_relationship: patient.emergency_contact_relationship,
      force_create: false
    });
    setStep(1);
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this patient?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deactivated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const checkDuplicates = async () => {
    try {
      const res = await check_patient_duplicates({
        first_name: form.first_name,
        last_name: form.last_name,
        date_of_birth: form.date_of_birth,
        mobile_phone: form.mobile_phone || null
      });
      setDuplicates(res);
      if (res.has_potential_duplicates) {
        setShowDuplicateWarning(true);
      } else {
        setStep(2);
      }
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleNext = () => {
    if (step === 1 && !editPatient) {
      checkDuplicates();
    } else {
      setStep(s => s + 1);
    }
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editPatient) {
        const updateData: PatientUpdateRequest = { ...form };
        await update_patient(editPatient.id, updateData);
        setToast('Patient updated');
      } else {
        await create_patient(form);
        setToast('Patient registered');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const continueWithDuplicate = () => {
    setForm(f => ({ ...f, force_create: true }));
    setShowDuplicateWarning(false);
    setStep(2);
  };
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Register Patient</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              className="input input-search"
              placeholder="Name or phone..."
              value={searchInput}
              onChange={e => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Gender</label>
            <select
              className="select"
              value={filters.gender ?? ''}
              onChange={e => setFilters(f => ({ ...f, gender: e.target.value as Gender || undefined, page: 1 }))}
            >
              <option value="">All</option>
              {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.is_active === undefined ? '' : filters.is_active ? 'true' : 'false'}
              onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
        <DataTable
          data={patients}
          columns={columns}
          loading={loading}
          keyExtractor={p => p.id}
          onRowClick={p => navigate(`/patients/${p.id}`)}
          sortBy={filters.sort_by}
          order={filters.order}
          onSort={handleSort}
        />
        <div className="pagination">
          <div className="pagination-info">
            Showing {patients.length} of {total} patients
          </div>
          <div className="pagination-buttons">
            <button
              className="btn btn-secondary btn-sm"
              disabled={filters.page === 1}
              onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >Previous</button>
            <span style={{ padding: '0 1rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={filters.page === totalPages}
              onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editPatient ? `Edit Patient — ${editPatient.patient_number}` : 'Register New Patient'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editPatient && (
                <div className="step-indicator">
                  <div className={`step ${step >= 1 ? (step > 1 ? 'completed' : 'active') : ''}`}>
                    <div className="step-number">{step > 1 ? '✓' : '1'}</div>
                    <div className="step-label">Demographics</div>
                  </div>
                  <div className="step-divider" />
                  <div className={`step ${step >= 2 ? (step > 2 ? 'completed' : 'active') : ''}`}>
                    <div className="step-number">{step > 2 ? '✓' : '2'}</div>
                    <div className="step-label">Contact Info</div>
                  </div>
                  <div className="step-divider" />
                  <div className={`step ${step >= 3 ? 'active' : ''}`}>
                    <div className="step-number">3</div>
                    <div className="step-label">Emergency Contact</div>
                  </div>
                </div>
              )}
              {showDuplicateWarning && duplicates?.has_potential_duplicates && (
                <div className="duplicate-warning">
                  <div className="duplicate-warning-title">⚠️ Potential Duplicates Found</div>
                  <p style={{ marginBottom: '1rem', fontSize: '0.875rem' }}>
                    The following patients have similar information:
                  </p>
                  <table style={{ width: '100%', marginBottom: '1rem' }}>
                    <thead>
                      <tr>
                        <th>Patient #</th>
                        <th>Name</th>
                        <th>DOB</th>
                        <th>Match</th>
                      </tr>
                    </thead>
                    <tbody>
                      {duplicates.potential_duplicates.map((d: PotentialDuplicate) => (
                        <tr key={d.patient.id}>
                          <td className="patient-number">{d.patient.patient_number}</td>
                          <td>{d.patient.last_name}, {d.patient.first_name}</td>
                          <td>{formatDate(d.patient.date_of_birth)}</td>
                          <td className="match-score">{d.match_score}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button className="btn btn-secondary" onClick={() => setShowDuplicateWarning(false)}>Cancel</button>
                    <button className="btn btn-primary" onClick={continueWithDuplicate}>Continue Anyway</button>
                  </div>
                </div>
              )}
              {!showDuplicateWarning && (
                <>
                  {(step === 1 || editPatient) && (
                    <>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">First Name <span className="required">*</span></label>
                          <input className="input form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Last Name <span className="required">*</span></label>
                          <input className="input form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} required />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Middle Name</label>
                          <input className="input form-input" value={form.middle_name ?? ''} onChange={e => setForm(f => ({ ...f, middle_name: e.target.value || null }))} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Preferred Name</label>
                          <input className="input form-input" value={form.preferred_name ?? ''} onChange={e => setForm(f => ({ ...f, preferred_name: e.target.value || null }))} />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Date of Birth <span className="required">*</span></label>
                          <input type="date" className="input form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Gender <span className="required">*</span></label>
                          <select className="select form-input" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as Gender }))}>
                            {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </div>
                      </div>
                    </>
                  )}
                  {(step === 2 || editPatient) && (
                    <>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Mobile Phone <span className="required">*</span></label>
                          <input type="tel" className="input form-input" value={form.mobile_phone} onChange={e => setForm(f => ({ ...f, mobile_phone: e.target.value }))} required placeholder="+1234567890" />
                          <div className="form-hint">E.164 format: +[country code][number]</div>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Email</label>
                          <input type="email" className="input form-input" value={form.email ?? ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || null }))} />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Alternate Phone</label>
                          <input type="tel" className="input form-input" value={form.alternate_phone ?? ''} onChange={e => setForm(f => ({ ...f, alternate_phone: e.target.value || null }))} placeholder="+1234567890" />
                        </div>
                        <div className="form-group" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Address Line 1</label>
                        <input className="input form-input" value={form.address_line_1 ?? ''} onChange={e => setForm(f => ({ ...f, address_line_1: e.target.value || null }))} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Address Line 2</label>
                        <input className="input form-input" value={form.address_line_2 ?? ''} onChange={e => setForm(f => ({ ...f, address_line_2: e.target.value || null }))} />
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">City</label>
                          <input className="input form-input" value={form.city ?? ''} onChange={e => setForm(f => ({ ...f, city: e.target.value || null }))} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">State/Province</label>
                          <input className="input form-input" value={form.state_province ?? ''} onChange={e => setForm(f => ({ ...f, state_province: e.target.value || null }))} />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Postal Code</label>
                          <input className="input form-input" value={form.postal_code ?? ''} onChange={e => setForm(f => ({ ...f, postal_code: e.target.value || null }))} />
                        </div>
                        <div className="form-group" />
                      </div>
                    </>
                  )}
                  {(step === 3 || editPatient) && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Emergency Contact Name</label>
                        <input className="input form-input" value={form.emergency_contact_name ?? ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Emergency Contact Phone</label>
                          <input type="tel" className="input form-input" value={form.emergency_contact_phone ?? ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} placeholder="+1234567890" />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Relationship</label>
                          <input className="input form-input" value={form.emergency_contact_relationship ?? ''} onChange={e => setForm(f => ({ ...f, emergency_contact_relationship: e.target.value || null }))} />
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
            {!showDuplicateWarning && (
              <div className="modal-footer">
                {!editPatient && step > 1 && <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>Previous</button>}
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                {editPatient ? (
                  <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                ) : step < 3 ? (
                  <button className="btn btn-primary" onClick={handleNext}>Next</button>
                ) : (
                  <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Register Patient'}</button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>{toast}</div>}
    </div>
  );
}