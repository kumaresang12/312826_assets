import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: PatientListParams) => {
    setLoading(true);
    try {
      const data = await list_patients(p);
      setPatients(data.items);
      setTotal(data.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const handleStatusFilter = (val: string) => {
    setFilters(f => ({ ...f, status: val === '' ? undefined : val as PatientListParams['status'], page: 1 }));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '' });
    setShowModal(true);
  };
  const openEdit = (p: PatientResponse) => {
    setEditItem(p);
    setForm({ first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth, gender: p.gender, phone: p.phone, email: p.email, address: p.address, allergies: p.allergies, medical_conditions: p.medical_conditions, emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const upd: PatientUpdate = { ...form };
        await update_patient(editItem.id, upd);
        setToast('Patient updated');
      } else {
        await create_patient(form);
        setToast('Patient created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this patient?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'date_of_birth', header: 'Date of Birth', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'gender', header: 'Gender', render: v => String(v).charAt(0).toUpperCase() + String(v).slice(1) },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(r)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(r.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Patient</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Search</label>
            <input placeholder="Name or MRN..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Status</label>
            <select onChange={e => handleStatusFilter(e.target.value)}>
              <option value="">All</option>
              {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <DataTable data={patients} columns={columns} loading={loading} onRowClick={r => navigate(`/patients/${r.id}`)} emptyMessage="No patients found." />
        <div className="pagination">
          <div className="pagination-info">Showing {patients.length} of {total}</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={patients.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="required">First Name</label>
                <input value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="required">Last Name</label>
                <input value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="required">Date of Birth</label>
                <input type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="required">Gender</label>
                <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as typeof form.gender })}>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="required">Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Address</label>
                <textarea value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Allergies</label>
                <textarea value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Medical Conditions</label>
                <textarea value={form.medical_conditions || ''} onChange={e => setForm({ ...form, medical_conditions: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Emergency Contact Name</label>
                <input value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Emergency Contact Phone</label>
                <input value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}