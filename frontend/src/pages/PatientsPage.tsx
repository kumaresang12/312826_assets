import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, GENDER_OPTIONS, BLOOD_TYPE_OPTIONS, Gender, BloodType } from '../types';

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function genderPillClass(g: Gender): string {
  if (g === 'male') return 'pill pill-blue';
  if (g === 'female') return 'pill pill-pink';
  return 'pill pill-gray';
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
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

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const openCreate = () => {
    setEditPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
    setModalOpen(true);
  };

  const openEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({
      first_name: p.first_name,
      last_name: p.last_name,
      date_of_birth: p.date_of_birth,
      gender: p.gender,
      blood_type: p.blood_type,
      phone: p.phone,
      email: p.email,
      address: p.address,
      emergency_contact_name: p.emergency_contact_name,
      emergency_contact_phone: p.emergency_contact_phone,
      medical_notes: p.medical_notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editPatient) {
        const updateData: PatientUpdate = { ...form };
        await update_patient(editPatient.id, updateData);
        showToast('Patient updated');
      } else {
        await create_patient(form);
        showToast('Patient created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return;
    try {
      await delete_patient(id);
      showToast('Patient deleted');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const columns: Column<PatientResponse>[] = [
    { key: 'patient_number', header: 'Patient #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'gender', header: 'Gender', render: (v) => <span className={genderPillClass(v as Gender)}>{String(v)}</span> },
    { key: 'blood_type', header: 'Blood Type', render: (v) => v ? String(v) : '-' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="action-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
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
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name, email, phone..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Gender</label>
          <select className="filter-select" onChange={e => handleFilterChange('gender', e.target.value)}>
            <option value="">All</option>
            {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Blood Type</label>
          <select className="filter-select" onChange={e => handleFilterChange('blood_type', e.target.value)}>
            <option value="">All</option>
            {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={patients} columns={columns} loading={loading} emptyMessage="No patients found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button key={i + 1} className={`page-btn ${filters.page === i + 1 ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}>{i + 1}</button>
            ))}
            <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input type="text" className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input type="text" className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Gender</label>
                    <select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as Gender }))} required>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Blood Type</label>
                    <select className="form-select" value={form.blood_type || ''} onChange={e => setForm(f => ({ ...f, blood_type: e.target.value as BloodType || undefined }))}>
                      <option value="">Select...</option>
                      {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Phone</label>
                    <input type="tel" className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input type="tel" className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Medical Notes</label>
                  <textarea className="form-textarea" value={form.medical_notes || ''} onChange={e => setForm(f => ({ ...f, medical_notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}