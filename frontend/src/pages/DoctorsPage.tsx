import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client';
import type { Doctor, DoctorCreate, DoctorUpdate, DoctorListParams, DoctorSpecialty, DoctorStatus } from '../types';
import { DOCTOR_SPECIALTY_OPTIONS, DOCTOR_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DoctorsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DoctorListParams>({
    page: 1, page_size: 20, status: searchParams.get('status') as DoctorStatus || undefined
  });
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState<Doctor | null>(null);
  const [form, setForm] = useState<DoctorCreate>({
    first_name: '', last_name: '', email: '', phone: '', specialty: 'general_practice',
    license_number: '', license_expiry: '', consultation_fee: 0, bio: null,
  });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: DoctorListParams) => {
    setLoading(true);
    try {
      const res = await list_doctors(params);
      setDoctors(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setSearchDebounce(t);
  };
  const handleFilterChange = (key: keyof DoctorListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditDoctor(null);
    setForm({
      first_name: '', last_name: '', email: '', phone: '', specialty: 'general_practice',
      license_number: '', license_expiry: '', consultation_fee: 0, bio: null,
    });
    setModalOpen(true);
  };
  const openEdit = (d: Doctor) => {
    setEditDoctor(d);
    setForm({
      first_name: d.first_name, last_name: d.last_name, email: d.email, phone: d.phone,
      specialty: d.specialty, license_number: d.license_number, license_expiry: d.license_expiry,
      consultation_fee: d.consultation_fee, bio: d.bio,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editDoctor) {
        const data: DoctorUpdate = { ...form, status: (document.getElementById('doc-status-select') as HTMLSelectElement)?.value as DoctorStatus };
        await update_doctor(editDoctor.id, data);
        setToast('Doctor updated');
      } else {
        await create_doctor(form);
        setToast('Doctor created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this doctor?')) return;
    try {
      await delete_doctor(id);
      setToast('Doctor deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatSpecialty = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { active: 'pill-green', on_leave: 'pill-yellow', inactive: 'pill-gray' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace(/_/g, ' ')}</span>;
  };
  const columns: Column<Doctor>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'specialty', header: 'Specialty', render: (v) => formatSpecialty(v as string) },
    { key: 'phone', header: 'Phone' },
    { key: 'consultation_fee', header: 'Fee', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={() => navigate(`/doctors/${row.id}`)} title="View">👁️</button>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Doctor</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input className="filter-input" placeholder="Name or specialty..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Specialty</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('specialty', e.target.value)}>
            <option value="">All</option>
            {DOCTOR_SPECIALTY_OPTIONS.map((s) => <option key={s} value={s}>{formatSpecialty(s)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {DOCTOR_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      <DataTable<Doctor> data={doctors} columns={columns} loading={loading} emptyMessage="No doctors found" />
      <div className="pagination">
        <div className="pagination-info">Showing {doctors.length} of {total} doctors</div>
        <div className="pagination-buttons">
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editDoctor ? 'Edit Doctor' : 'Add Doctor'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Specialty <span className="required">*</span></label>
                  <select className="form-select" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value as DoctorSpecialty })}>
                    {DOCTOR_SPECIALTY_OPTIONS.map((s) => <option key={s} value={s}>{formatSpecialty(s)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>License Number <span className="required">*</span></label>
                  <input className="form-input" value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>License Expiry <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.license_expiry} onChange={(e) => setForm({ ...form, license_expiry: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Consultation Fee <span className="required">*</span></label>
                  <input type="number" step="0.01" min="0" className="form-input" value={form.consultation_fee} onChange={(e) => setForm({ ...form, consultation_fee: Number(e.target.value) })} />
                </div>
                {editDoctor && (
                  <div className="form-group">
                    <label>Status</label>
                    <select id="doc-status-select" className="form-select" defaultValue={editDoctor.status}>
                      {DOCTOR_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group full-width">
                  <label>Bio</label>
                  <textarea className="form-textarea" value={form.bio || ''} onChange={(e) => setForm({ ...form, bio: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editDoctor ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}