import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientListParams, PatientStatus } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate & { status?: PatientStatus }>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_patient(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '' });
      setToast('Patient created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editPatient) return;
    try {
      const updateData = { ...form, status: form.status };
      await update_patient(editPatient.id, updateData);
      setEditPatient(null);
      setToast('Patient updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({ first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth, gender: p.gender, phone: p.phone, email: p.email, address: p.address, emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone, insurance_provider: p.insurance_provider, insurance_policy_number: p.insurance_policy_number, allergies: p.allergies, medical_notes: p.medical_notes, status: p.status });
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Full Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'date_of_birth', header: 'Date of Birth', render: (v) => formatDate(String(v)) },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getStatusColor(String(v))}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => { setShowModal(true); setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '' }); }}>+ Add Patient</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name, MRN, phone..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PatientListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
      <DataTable data={patients} columns={columns} loading={loading} keyField="id" onRowClick={(row) => navigate(`/patients/${row.id}`)} />
      <div className="pagination">
        <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
        {[...Array(Math.min(totalPages, 5))].map((_, i) => (
          <button key={i + 1} className={`pagination-btn ${filters.page === i + 1 ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}>{i + 1}</button>
        ))}
        <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
      </div>
      {(showModal || editPatient) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditPatient(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</h3>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditPatient(null); }}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender <span className="required">*</span></label>
                  <select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as typeof form.gender })}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm({ ...form, insurance_provider: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Policy Number</label>
                  <input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm({ ...form, insurance_policy_number: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Medical Notes</label>
                <textarea className="form-textarea" value={form.medical_notes || ''} onChange={e => setForm({ ...form, medical_notes: e.target.value || null })} />
              </div>
              {editPatient && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || editPatient.status} onChange={e => setForm({ ...form, status: e.target.value as PatientStatus })}>
                    {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditPatient(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editPatient ? handleUpdate : handleCreate}>{editPatient ? 'Save Changes' : 'Create Patient'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function getStatusColor(status: string): string {
  const colors: Record<string, string> = { active: 'green', inactive: 'gray', deceased: 'dark' };
  return colors[status] || 'gray';
}