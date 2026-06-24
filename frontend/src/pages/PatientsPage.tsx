import { useEffect, useState } from 'react';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams } from '../types';
import { GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const formatGender = (g: string | null) => g ? g.charAt(0).toUpperCase() + g.slice(1) : '-';
export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ name: '', email: '', phone: '', date_of_birth: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadPatients = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients({ ...params, page, page_size: 20 });
      setPatients(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadPatients(filters); }, [filters, page]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditPatient(null);
    setForm({ name: '', email: '', phone: '', date_of_birth: '', gender: null, address: null, emergency_contact_name: null, emergency_contact_phone: null, medical_notes: null });
    setModalOpen(true);
  };
  const openEdit = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({ name: p.name, email: p.email, phone: p.phone, date_of_birth: p.date_of_birth, gender: p.gender, address: p.address, emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone, medical_notes: p.medical_notes });
    setModalOpen(true);
  };
  const handleDelete = async (p: PatientResponse) => {
    if (!window.confirm(`Delete patient "${p.name}"?`)) return;
    try {
      await delete_patient(p.id);
      showToast('Patient deleted', 'success');
      loadPatients(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editPatient) {
        const updateData: PatientUpdate = { ...form };
        await update_patient(editPatient.id, updateData);
        showToast('Patient updated', 'success');
      } else {
        await create_patient(form);
        showToast('Patient created', 'success');
      }
      setModalOpen(false);
      loadPatients(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'date_of_birth', header: 'Date of Birth', render: (v) => formatDate(String(v)) },
    { key: 'gender', header: 'Gender', render: (v) => formatGender(v as string | null) },
    { key: 'address', header: 'Address', render: (v) => v || '-' },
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
          <input className="input" placeholder="Search by name, email, or phone" value={filters.search || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, search: e.target.value }); }} />
        </div>
      </div>
      <div className="card">
        <DataTable data={patients} columns={columns} loading={loading} onEdit={openEdit} onDelete={handleDelete} emptyMessage="No patients found. Click '+Add Patient' to register one." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {patients.length} of {total} patients</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email <span className="required">*</span></label>
                    <input className="form-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone <span className="required">*</span></label>
                    <input className="form-input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input className="form-input" type="date" required value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-select" value={form.gender || ''} onChange={(e) => setForm({ ...form, gender: e.target.value ? e.target.value as typeof form.gender : null })}>
                      <option value="">Select gender</option>
                      {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value || null })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input className="form-input" value={form.emergency_contact_name || ''} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input className="form-input" value={form.emergency_contact_phone || ''} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Medical Notes</label>
                  <textarea className="form-textarea" value={form.medical_notes || ''} onChange={(e) => setForm({ ...form, medical_notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editPatient ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}