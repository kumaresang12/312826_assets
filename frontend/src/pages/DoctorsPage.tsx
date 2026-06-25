import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client';
import type { DoctorResponse, DoctorCreate, DoctorListParams, DoctorStatus } from '../types';
import { DOCTOR_STATUS_OPTIONS } from '../types';
export default function DoctorsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DoctorListParams>({ page: 1, page_size: 20, status: searchParams.get('status') as DoctorListParams['status'] || undefined });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editDoctor, setEditDoctor] = useState<DoctorResponse | null>(null);
  const [form, setForm] = useState<DoctorCreate & { status?: DoctorStatus }>({ first_name: '', last_name: '', specialty: '', phone: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DoctorListParams) => {
    setLoading(true);
    try {
      const res = await list_doctors(params);
      setDoctors(res.items);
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
  const handleSpecialty = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, specialty: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_doctor(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', specialty: '', phone: '' });
      setToast('Doctor created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editDoctor) return;
    try {
      const updateData = { ...form, status: form.status };
      await update_doctor(editDoctor.id, updateData);
      setEditDoctor(null);
      setToast('Doctor updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_doctor(id);
      setToast('Doctor deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (d: DoctorResponse) => {
    setEditDoctor(d);
    setForm({ first_name: d.first_name, last_name: d.last_name, specialty: d.specialty, license_number: d.license_number, phone: d.phone, email: d.email, consultation_fee: d.consultation_fee, bio: d.bio, status: d.status });
  };
  const columns: Column<DoctorResponse>[] = [
    { key: 'first_name', header: 'Full Name', render: (_, row) => `Dr. ${row.first_name} ${row.last_name}` },
    { key: 'specialty', header: 'Specialty' },
    { key: 'phone', header: 'Phone' },
    { key: 'license_number', header: 'License #', render: (v) => String(v || '-') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getDoctorStatusColor(String(v))}`}>{String(v)}</span> },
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
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={() => { setShowModal(true); setForm({ first_name: '', last_name: '', specialty: '', phone: '' }); }}>+ Add Doctor</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name or specialty..." onChange={e => handleSearch(e.target.value)} />
        <input type="text" className="filter-input" placeholder="Filter by specialty..." onChange={e => handleSpecialty(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DoctorListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
      <DataTable data={doctors} columns={columns} loading={loading} keyField="id" onRowClick={(row) => navigate(`/doctors/${row.id}`)} />
      <div className="pagination">
        <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
        {[...Array(Math.min(totalPages, 5))].map((_, i) => (
          <button key={i + 1} className={`pagination-btn ${filters.page === i + 1 ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}>{i + 1}</button>
        ))}
        <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
      </div>
      {(showModal || editDoctor) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditDoctor(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editDoctor ? 'Edit Doctor' : 'Add Doctor'}</h3>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditDoctor(null); }}>×</button>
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
                  <label className="form-label">Specialty <span className="required">*</span></label>
                  <input className="form-input" value={form.specialty} onChange={e => setForm({ ...form, specialty: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input className="form-input" value={form.license_number || ''} onChange={e => setForm({ ...form, license_number: e.target.value || null })} />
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
                <label className="form-label">Consultation Fee</label>
                <input type="number" className="form-input" value={form.consultation_fee || ''} onChange={e => setForm({ ...form, consultation_fee: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="form-textarea" value={form.bio || ''} onChange={e => setForm({ ...form, bio: e.target.value || null })} />
              </div>
              {editDoctor && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || editDoctor.status} onChange={e => setForm({ ...form, status: e.target.value as DoctorStatus })}>
                    {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditDoctor(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editDoctor ? handleUpdate : handleCreate}>{editDoctor ? 'Save Changes' : 'Create Doctor'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function getDoctorStatusColor(status: string): string {
  const colors: Record<string, string> = { active: 'green', on_leave: 'yellow', inactive: 'gray' };
  return colors[status] || 'gray';
}