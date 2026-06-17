import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
  const [saving, setSaving] = useState(false);
  const loadPatients = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadPatients(filters); }, [filters]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: search || undefined, page: 1 })), 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
    setModalOpen(true);
  };
  const openEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({ first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth, gender: p.gender, phone: p.phone, email: p.email, address_street: p.address_street, address_city: p.address_city, address_state: p.address_state, address_zip: p.address_zip, emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone, insurance_provider: p.insurance_provider, insurance_policy_number: p.insurance_policy_number, allergies: p.allergies, notes: p.notes });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editPatient) {
        const updated = await update_patient(editPatient.id, form as PatientUpdate);
        setPatients(prev => prev.map(p => p.id === editPatient.id ? updated : p));
        setToast({ msg: 'Patient updated', type: 'success' });
      } else {
        const created = await create_patient(form);
        setPatients(prev => [created, ...prev]);
        setTotal(t => t + 1);
        setToast({ msg: 'Patient created', type: 'success' });
      }
      setModalOpen(false);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (p: PatientResponse) => {
    if (!window.confirm('Deactivate this patient?')) return;
    try {
      await delete_patient(p.id);
      setPatients(prev => prev.map(pt => pt.id === p.id ? { ...pt, status: 'inactive' } : pt));
      setToast({ msg: 'Patient deactivated', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'last_name', header: 'Name', render: (_, row) => `${row.last_name}, ${row.first_name}` },
    { key: 'date_of_birth', header: 'Date of Birth', render: v => formatDate(v as string) },
    { key: 'gender', header: 'Gender', render: v => (v as string).charAt(0).toUpperCase() + (v as string).slice(1) },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{v as string}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="View" onClick={(e) => { e.stopPropagation(); navigate(`/patients/${row.id}`); }}>👁️</button>
        <button className="icon-btn" title="Edit" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="icon-btn danger" title="Deactivate" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Patient</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search name, MRN, phone..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PatientListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.gender || ''} onChange={e => setFilters(f => ({ ...f, gender: e.target.value as PatientListParams['gender'] || undefined, page: 1 }))}>
          <option value="">All Genders</option>
          {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>
      <DataTable data={patients} columns={columns} keyField="id" loading={loading} emptyMessage="No patients found." page={filters.page} pageSize={filters.page_size} total={total} onPageChange={p => setFilters(f => ({ ...f, page: p }))} />
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Gender</label><select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientCreate['gender'] }))}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Street Address</label><input className="form-input" value={form.address_street || ''} onChange={e => setForm(f => ({ ...f, address_street: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">City</label><input className="form-input" value={form.address_city || ''} onChange={e => setForm(f => ({ ...f, address_city: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="form-input" value={form.address_state || ''} onChange={e => setForm(f => ({ ...f, address_state: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">ZIP</label><input className="form-input" value={form.address_zip || ''} onChange={e => setForm(f => ({ ...f, address_zip: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Emergency Contact Name</label><input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact Phone</label><input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Insurance Provider</label><input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm(f => ({ ...f, insurance_provider: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Policy Number</label><input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm(f => ({ ...f, insurance_policy_number: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Allergies</label><textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}