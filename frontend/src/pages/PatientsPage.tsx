import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, Gender, PatientStatus } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'Male', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients({ ...params, page });
      setPatients(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const t = setTimeout(() => { setPage(1); setFilters(f => ({ ...f, search: value || undefined })); }, 300);
    setDebounceTimer(t);
  };

  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    setPage(1);
    setFilters(f => ({ ...f, [key]: value || undefined }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'Male', phone: '' });
    setModalOpen(true);
  };

  const openEdit = (item: PatientResponse) => {
    setEditItem(item);
    setForm({
      first_name: item.first_name,
      last_name: item.last_name,
      date_of_birth: item.date_of_birth,
      gender: item.gender,
      phone: item.phone,
      ssn: item.ssn,
      email: item.email,
      address_line1: item.address_line1,
      address_city: item.address_city,
      address_state: item.address_state,
      address_zip: item.address_zip,
      emergency_contact_name: item.emergency_contact_name,
      emergency_contact_phone: item.emergency_contact_phone,
      insurance_provider: item.insurance_provider,
      insurance_policy_number: item.insurance_policy_number,
      insurance_group_number: item.insurance_group_number,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: PatientUpdate = { ...form };
        await update_patient(editItem.id, updateData);
        setToast('Patient updated successfully');
      } else {
        await create_patient(form);
        setToast('Patient created successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deleted');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'date_of_birth', header: 'Date of Birth', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'gender', header: 'Gender' },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon" onClick={() => navigate(`/patients/${row.id}`)} title="View">👁</button>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Patient</button>
      </div>
      <div className="filters-row">
        <input type="text" className="filter-input" placeholder="Search by name, MRN, phone..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={e => handleFilterChange('gender', e.target.value)}>
          <option value="">All Genders</option>
          {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <select className="filter-select" onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<PatientResponse> data={patients} columns={columns} loading={loading} emptyMessage="No patients found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Gender</label>
                    <select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as Gender })} required>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Phone</label>
                    <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value || null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">SSN</label>
                  <input className="form-input" value={form.ssn || ''} onChange={e => setForm({ ...form, ssn: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="form-input" placeholder="Street Address" value={form.address_line1 || ''} onChange={e => setForm({ ...form, address_line1: e.target.value || null })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <input className="form-input" placeholder="City" value={form.address_city || ''} onChange={e => setForm({ ...form, address_city: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <input className="form-input" placeholder="State" value={form.address_state || ''} onChange={e => setForm({ ...form, address_state: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <input className="form-input" placeholder="ZIP" value={form.address_zip || ''} onChange={e => setForm({ ...form, address_zip: e.target.value || null })} />
                  </div>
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
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm({ ...form, insurance_provider: e.target.value || null })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Policy Number</label>
                    <input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm({ ...form, insurance_policy_number: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Group Number</label>
                    <input className="form-input" value={form.insurance_group_number || ''} onChange={e => setForm({ ...form, insurance_group_number: e.target.value || null })} />
                  </div>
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