import { useEffect, useState } from 'react';
import { list_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client';
import type { DoctorResponse, DoctorCreate, DoctorUpdate, DoctorListParams } from '../types';
import { SPECIALTY_OPTIONS, DOCTOR_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatSpecialty = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const getStatusPillClass = (status: string) => {
  switch (status) {
    case 'active': return 'pill pill-green';
    case 'inactive': return 'pill pill-gray';
    case 'on_leave': return 'pill pill-yellow';
    default: return 'pill pill-gray';
  }
};
export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DoctorListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState<DoctorResponse | null>(null);
  const [form, setForm] = useState<DoctorCreate>({ name: '', email: '', phone: '', specialty: 'general_practice', status: 'active', consultation_duration_minutes: 30, working_hours_start: '09:00', working_hours_end: '17:00' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadDoctors = async (params: DoctorListParams) => {
    setLoading(true);
    try {
      const res = await list_doctors({ ...params, page, page_size: 20 });
      setDoctors(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadDoctors(filters); }, [filters, page]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditDoctor(null);
    setForm({ name: '', email: '', phone: '', specialty: 'general_practice', status: 'active', consultation_duration_minutes: 30, working_hours_start: '09:00', working_hours_end: '17:00' });
    setModalOpen(true);
  };
  const openEdit = (doc: DoctorResponse) => {
    setEditDoctor(doc);
    setForm({ name: doc.name, email: doc.email, phone: doc.phone, specialty: doc.specialty, status: doc.status, consultation_duration_minutes: doc.consultation_duration_minutes, working_hours_start: doc.working_hours_start, working_hours_end: doc.working_hours_end });
    setModalOpen(true);
  };
  const handleDelete = async (doc: DoctorResponse) => {
    if (!window.confirm(`Delete doctor "${doc.name}"?`)) return;
    try {
      await delete_doctor(doc.id);
      showToast('Doctor deleted', 'success');
      loadDoctors(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editDoctor) {
        const updateData: DoctorUpdate = { ...form };
        await update_doctor(editDoctor.id, updateData);
        showToast('Doctor updated', 'success');
      } else {
        await create_doctor(form);
        showToast('Doctor created', 'success');
      }
      setModalOpen(false);
      loadDoctors(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<DoctorResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'specialty', header: 'Specialty', render: (v) => formatSpecialty(String(v)) },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(String(v))}>{String(v).replace('_', ' ')}</span> },
    { key: 'consultation_duration_minutes', header: 'Duration (min)' },
    { key: 'working_hours_start', header: 'Start' },
    { key: 'working_hours_end', header: 'End' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Doctor</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search by name or email" value={filters.search || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, search: e.target.value }); }} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Specialty</label>
          <select className="select" value={filters.specialty || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, specialty: e.target.value || undefined }); }}>
            <option value="">All Specialties</option>
            {SPECIALTY_OPTIONS.map((s) => <option key={s} value={s}>{formatSpecialty(s)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value || undefined }); }}>
            <option value="">All Statuses</option>
            {DOCTOR_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={doctors} columns={columns} loading={loading} onEdit={openEdit} onDelete={handleDelete} emptyMessage="No doctors found. Click '+Add Doctor' to create one." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {doctors.length} of {total} doctors</div>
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
              <h3 className="modal-title">{editDoctor ? 'Edit Doctor' : 'Add Doctor'}</h3>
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
                    <label className="form-label">Specialty <span className="required">*</span></label>
                    <select className="form-select" required value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value as typeof form.specialty })}>
                      {SPECIALTY_OPTIONS.map((s) => <option key={s} value={s}>{formatSpecialty(s)}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || 'active'} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                      {DOCTOR_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Duration (minutes)</label>
                  <input className="form-input" type="number" min={15} max={120} value={form.consultation_duration_minutes || 30} onChange={(e) => setForm({ ...form, consultation_duration_minutes: Number(e.target.value) })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Working Hours Start</label>
                    <input className="form-input" type="time" value={form.working_hours_start || '09:00'} onChange={(e) => setForm({ ...form, working_hours_start: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Working Hours End</label>
                    <input className="form-input" type="time" value={form.working_hours_end || '17:00'} onChange={(e) => setForm({ ...form, working_hours_end: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editDoctor ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}