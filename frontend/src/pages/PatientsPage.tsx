import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { list_patients, get_patient, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientStatus, BloodType } from '../types';
import { PATIENT_STATUS_OPTIONS, BLOOD_TYPE_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function PatientsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PatientListParams>({
    search: '',
    status: (searchParams.get('status') as PatientStatus) || undefined,
    blood_type: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<PatientCreate>({
    first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: ''
  });
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadPatients = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const data = await list_patients(params);
      setPatients(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients(filters);
  }, [filters]);

  useEffect(() => {
    if (id) {
      const load = async () => {
        try {
          const p = await get_patient(id);
          setSelectedPatient(p);
          setShowDetail(true);
        } catch (e) {
          setToast((e as Error).message);
          navigate('/patients');
        }
      };
      load();
    }
  }, [id, navigate]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    try {
      await create_patient(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
      setToast('Patient created successfully');
      loadPatients(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!selectedPatient) return;
    try {
      const updated = await update_patient(selectedPatient.id, editForm);
      setSelectedPatient(updated);
      setEditMode(false);
      setToast('Patient updated successfully');
      loadPatients(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (patient: PatientResponse) => {
    if (!window.confirm(`Delete patient ${patient.first_name} ${patient.last_name}?`)) return;
    try {
      await delete_patient(patient.id);
      setToast('Patient deleted');
      loadPatients(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (patient: PatientResponse, status: PatientStatus) => {
    try {
      await update_patient(patient.id, { status });
      setStatusDropdown(null);
      loadPatients(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (p: PatientResponse) => {
    setSelectedPatient(p);
    setEditForm({
      first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth,
      gender: p.gender, phone: p.phone, email: p.email, address: p.address,
      blood_type: p.blood_type, allergies: p.allergies, emergency_contact_name: p.emergency_contact_name,
      emergency_contact_phone: p.emergency_contact_phone, insurance_provider: p.insurance_provider,
      insurance_number: p.insurance_number, status: p.status
    });
    setEditMode(true);
    setShowDetail(true);
  };

  const columns: Column<PatientResponse>[] = [
    { key: 'patient_number', header: 'ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'date_of_birth', header: 'DOB' },
    { key: 'gender', header: 'Gender' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    {
      key: 'status', header: 'Status',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill pill-${row.status}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
            {row.status}
          </span>
          {statusDropdown === row.id && (
            <div className="pill-dropdown">
              {PATIENT_STATUS_OPTIONS.map(s => (
                <div key={s} className="pill-option" onClick={() => handleStatusChange(row, s)}>{s}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => { navigate(`/patients/${row.id}`); }} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  if (showDetail && selectedPatient) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Patient Details</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => { setShowDetail(false); setEditMode(false); navigate('/patients'); }}>← Back</button>
            <button className="btn btn-primary" onClick={() => setEditMode(true)}>Edit</button>
          </div>
        </div>
        {editMode ? (
          <div className="card">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input type="date" className="form-input" value={editForm.date_of_birth || ''} onChange={e => setEditForm({ ...editForm, date_of_birth: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Gender</label>
                <select className="form-select" value={editForm.gender || ''} onChange={e => setEditForm({ ...editForm, gender: e.target.value as typeof editForm.gender })}>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" value={editForm.address || ''} onChange={e => setEditForm({ ...editForm, address: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Blood Type</label>
                <select className="form-select" value={editForm.blood_type || ''} onChange={e => setEditForm({ ...editForm, blood_type: (e.target.value || undefined) as BloodType | undefined })}>
                  <option value="">Select...</option>
                  {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as PatientStatus })}>
                  {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Allergies</label>
              <textarea className="form-textarea" value={editForm.allergies || ''} onChange={e => setEditForm({ ...editForm, allergies: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input className="form-input" value={editForm.emergency_contact_name || ''} onChange={e => setEditForm({ ...editForm, emergency_contact_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input className="form-input" value={editForm.emergency_contact_phone || ''} onChange={e => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Insurance Provider</label>
                <input className="form-input" value={editForm.insurance_provider || ''} onChange={e => setEditForm({ ...editForm, insurance_provider: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Insurance Number</label>
                <input className="form-input" value={editForm.insurance_number || ''} onChange={e => setEditForm({ ...editForm, insurance_number: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
              <button className="btn btn-secondary" onClick={() => setEditMode(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Patient Number</div><div className="detail-value">{selectedPatient.patient_number}</div></div>
              <div className="detail-item"><div className="detail-label">Full Name</div><div className="detail-value">{selectedPatient.first_name} {selectedPatient.last_name}</div></div>
              <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{selectedPatient.date_of_birth}</div></div>
              <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{selectedPatient.gender}</div></div>
              <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{selectedPatient.phone}</div></div>
              <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{selectedPatient.email}</div></div>
              <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{selectedPatient.address || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Blood Type</div><div className="detail-value">{selectedPatient.blood_type || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{selectedPatient.allergies || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{selectedPatient.emergency_contact_name || '-'} {selectedPatient.emergency_contact_phone ? `(${selectedPatient.emergency_contact_phone})` : ''}</div></div>
              <div className="detail-item"><div className="detail-label">Insurance</div><div className="detail-value">{selectedPatient.insurance_provider || '-'} {selectedPatient.insurance_number ? `(${selectedPatient.insurance_number})` : ''}</div></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${selectedPatient.status}`}>{selectedPatient.status}</span></div></div>
              <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(selectedPatient.created_at).toLocaleString()}</div></div>
              <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(selectedPatient.updated_at).toLocaleString()}</div></div>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Patient</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name, email, phone..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as PatientStatus | undefined, page: 1 })}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Blood Type</label>
          <select className="filter-select" value={filters.blood_type || ''} onChange={e => setFilters({ ...filters, blood_type: (e.target.value || undefined) as BloodType | undefined, page: 1 })}>
            <option value="">All</option>
            {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={patients} columns={columns} loading={loading} emptyMessage="No patients found. Add your first patient!" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {patients.length} of {total} patients</div>
          <div className="pagination-controls">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Patient</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Gender</label>
                  <select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as typeof form.gender })}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Blood Type</label>
                  <select className="form-select" value={form.blood_type || ''} onChange={e => setForm({ ...form, blood_type: (e.target.value || undefined) as BloodType | undefined })}>
                    <option value="">Select...</option>
                    {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Allergies</label>
                  <input className="form-input" value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm({ ...form, insurance_provider: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Number</label>
                  <input className="form-input" value={form.insurance_number || ''} onChange={e => setForm({ ...form, insurance_number: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create Patient</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}