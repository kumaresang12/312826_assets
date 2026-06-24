import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Patient, PatientCreate, PatientUpdate, PatientListParams, PatientStatus } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US');
}
function getStatusClass(s: PatientStatus): string {
  if (s === 'active') return 'pill-green';
  if (s === 'inactive') return 'pill-gray';
  return 'pill-black';
}
function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '' });
    setShowModal(true);
  };

  const openEdit = (p: Patient) => {
    setEditPatient(p);
    setForm({
      first_name: p.first_name,
      last_name: p.last_name,
      date_of_birth: p.date_of_birth,
      gender: p.gender,
      phone: p.phone,
      email: p.email,
      address: p.address,
      emergency_contact_name: p.emergency_contact_name,
      emergency_contact_phone: p.emergency_contact_phone,
      insurance_provider: p.insurance_provider,
      insurance_policy_number: p.insurance_policy_number,
      allergies: p.allergies,
      notes: p.notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editPatient) {
        await update_patient(editPatient.id, form as PatientUpdate);
        setToast('Patient updated');
      } else {
        await create_patient(form);
        setToast('Patient created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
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

  const handleStatusChange = async (p: Patient, status: PatientStatus) => {
    try {
      await update_patient(p.id, { status });
      setToast('Status updated');
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Patient>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'date_of_birth', header: 'Date of Birth', render: (v) => formatDate(v as string) },
    { key: 'gender', header: 'Gender', render: (v) => capitalize(v as string) },
    { key: 'phone', header: 'Phone' },
    {
      key: 'status', header: 'Status', render: (v, r) => (
        <div className="inline-dropdown">
          <span className={`pill ${getStatusClass(v as PatientStatus)}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === r.id ? null : r.id); }} style={{ cursor: 'pointer' }}>
            {capitalize(v as string)}
          </span>
          {statusDropdown === r.id && (
            <div className="dropdown-menu">
              {PATIENT_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(r, s); }}>{capitalize(s)}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, r) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => openEdit(r)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(r.id)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Patient</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Name or MRN..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PatientStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{capitalize(s)}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={patients} columns={columns} loading={loading} onRowClick={r => navigate(`/patients/${r.id}`)} emptyMessage="No patients found." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender <span className="required">*</span></label>
                  <select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as any }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{capitalize(g)}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm(f => ({ ...f, insurance_provider: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Policy Number</label>
                  <input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm(f => ({ ...f, insurance_policy_number: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}