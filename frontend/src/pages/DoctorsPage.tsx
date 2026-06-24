import { useState, useEffect } from 'react';
import { list_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Doctor, DoctorCreate, DoctorUpdate, DoctorListParams, DoctorStatus } from '../types';
import { DOCTOR_STATUS_OPTIONS } from '../types';
export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DoctorListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [form, setForm] = useState<DoctorCreate>({ name: '', email: '', specialization: '', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DoctorListParams) => {
    setLoading(true);
    try {
      const res = await list_doctors({ ...params, page, page_size: 20 });
      setDoctors(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters((f) => ({ ...f, search: value })); setPage(1); }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof DoctorListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const openCreateModal = () => {
    setEditingDoctor(null);
    setForm({ name: '', email: '', specialization: '', status: 'active' });
    setShowModal(true);
  };
  const openEditModal = (doc: Doctor) => {
    setEditingDoctor(doc);
    setForm({
      name: doc.name,
      email: doc.email,
      phone: doc.phone,
      specialization: doc.specialization,
      qualification: doc.qualification,
      experience_years: doc.experience_years,
      consultation_fee: doc.consultation_fee,
      status: doc.status,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingDoctor) {
        const updated = await update_doctor(editingDoctor.id, form as DoctorUpdate);
        setDoctors((d) => d.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Doctor updated successfully');
      } else {
        const created = await create_doctor(form);
        setDoctors((d) => [...d, created]);
        setToast('Doctor created successfully');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this doctor?')) return;
    try {
      await delete_doctor(id);
      setDoctors((d) => d.filter((x) => x.id !== id));
      setToast('Doctor deleted successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusClass = (status: DoctorStatus) => {
    switch (status) {
      case 'active': return 'pill-green';
      case 'on_leave': return 'pill-yellow';
      case 'inactive': return 'pill-gray';
      default: return 'pill-gray';
    }
  };
  const columns: Column<Doctor>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'name', header: 'Name' },
    { key: 'specialization', header: 'Specialization' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'experience_years', header: 'Experience', render: (v) => `${v} yrs` },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`pill ${getStatusClass(row.status)}`}>{row.status}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Doctor</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={(e) => handleSearchChange(e.target.value)} />
          <input type="text" className="filter-input" placeholder="Specialization..." onChange={(e) => handleFilterChange('specialization', e.target.value)} />
          <select className="filter-select" onChange={(e) => handleFilterChange('status', e.target.value as DoctorStatus | '')}>
            <option value="">All Status</option>
            {DOCTOR_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : doctors.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👨‍⚕️</div>
            <div className="empty-state-text">No doctors found</div>
            <button className="btn btn-primary" onClick={openCreateModal}>+ Add Doctor</button>
          </div>
        ) : (
          <>
            <DataTable data={doctors} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingDoctor ? 'Edit Doctor' : 'Add Doctor'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Specialization <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Qualification</label>
                  <input type="text" className="form-input" value={form.qualification || ''} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Experience (years)</label>
                  <input type="number" className="form-input" min="0" value={form.experience_years ?? ''} onChange={(e) => setForm({ ...form, experience_years: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee</label>
                  <input type="number" className="form-input" min="0" step="0.01" value={form.consultation_fee ?? ''} onChange={(e) => setForm({ ...form, consultation_fee: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as DoctorStatus })}>
                  {DOCTOR_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}