import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { DOCTOR_STATUS_OPTIONS, WORKING_DAY_OPTIONS } from '../types';
import type { DoctorResponse, DoctorCreate, DoctorUpdate, DoctorListParams, DoctorStatus, WorkingDay } from '../types';
function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
function getStatusPill(status: DoctorStatus) {
  const map: Record<DoctorStatus, string> = { active: 'pill-green', inactive: 'pill-gray', on_leave: 'pill-yellow' };
  return map[status];
}
export default function DoctorsPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DoctorListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editDoctor, setEditDoctor] = useState<DoctorResponse | null>(null);
  const [form, setForm] = useState<DoctorCreate>({ first_name: '', last_name: '', email: '', phone: '', specialization: '', license_number: '', working_days: [] });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DoctorListParams) => {
    setLoading(true);
    try {
      const res = await get_doctors(params);
      setDoctors(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleSpecialization = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, specialization: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_doctor(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', email: '', phone: '', specialization: '', license_number: '', working_days: [] });
      loadData(filters);
      setToast('Doctor created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editDoctor) return;
    setSubmitting(true);
    try {
      const data: DoctorUpdate = { ...form };
      await update_doctor(editDoctor.id, data);
      setEditDoctor(null);
      loadData(filters);
      setToast('Doctor updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this doctor?')) return;
    try {
      await delete_doctor(id);
      loadData(filters);
      setToast('Doctor deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleDay = (day: WorkingDay) => {
    setForm(f => {
      const days = f.working_days || [];
      if (days.includes(day)) return { ...f, working_days: days.filter(d => d !== day) };
      return { ...f, working_days: [...days, day] };
    });
  };
  const columns: Column<DoctorResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'specialization', header: 'Specialization' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'consultation_fee', header: 'Fee', render: v => formatCurrency(Number(v)) },
    { key: 'rating', header: 'Rating', render: v => `${Number(v).toFixed(1)} ⭐` },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as DoctorStatus)}`}>{String(v).replace('_', ' ')}</span> }
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Doctor</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
          <input className="filter-input" placeholder="Specialization..." onChange={e => handleSpecialization(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DoctorStatus || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : doctors.length === 0 ? <div className="empty">No doctors found</div> : (
          <>
            <DataTable data={doctors} columns={columns} onRowClick={row => navigate(`/doctors/${row.id}`)} actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => { setEditDoctor(row); setForm({ first_name: row.first_name, last_name: row.last_name, email: row.email, phone: row.phone, specialization: row.specialization, license_number: row.license_number, qualifications: row.qualifications, consultation_fee: row.consultation_fee, working_hours_start: row.working_hours_start, working_hours_end: row.working_hours_end, working_days: row.working_days as WorkingDay[] }); }}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {Math.ceil(total / 20)}</span>
              <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {(showModal || editDoctor) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditDoctor(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editDoctor ? 'Edit Doctor' : 'Add Doctor'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditDoctor(null); }}>&times;</button>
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
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Specialization <span className="required">*</span></label>
                  <input className="form-input" value={form.specialization} onChange={e => setForm(f => ({ ...f, specialization: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number <span className="required">*</span></label>
                  <input className="form-input" value={form.license_number} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Qualifications</label>
                <textarea className="form-textarea" value={form.qualifications || ''} onChange={e => setForm(f => ({ ...f, qualifications: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Consultation Fee</label>
                  <input className="form-input" type="number" step="0.01" value={form.consultation_fee || ''} onChange={e => setForm(f => ({ ...f, consultation_fee: parseFloat(e.target.value) || 0 }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Working Hours Start</label>
                  <input className="form-input" type="time" value={form.working_hours_start || ''} onChange={e => setForm(f => ({ ...f, working_hours_start: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Working Hours End</label>
                  <input className="form-input" type="time" value={form.working_hours_end || ''} onChange={e => setForm(f => ({ ...f, working_hours_end: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Working Days</label>
                <div className="checkbox-group">
                  {WORKING_DAY_OPTIONS.map(day => (
                    <label key={day} className="checkbox-label">
                      <input type="checkbox" checked={(form.working_days || []).includes(day)} onChange={() => toggleDay(day)} />
                      {day}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditDoctor(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editDoctor ? handleUpdate : handleCreate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}