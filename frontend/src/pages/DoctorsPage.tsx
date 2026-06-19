import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client';
import { DoctorResponse, DoctorCreate, DoctorUpdate, DoctorListParams, DOCTOR_SPECIALTY_OPTIONS, DOCTOR_STATUS_OPTIONS, DoctorSpecialty, DoctorStatus } from '../types';

function statusPillClass(s: DoctorStatus): string {
  if (s === 'active') return 'pill pill-green';
  if (s === 'on_leave') return 'pill pill-yellow';
  return 'pill pill-red';
}

function formatCurrency(val?: number): string {
  if (val === undefined || val === null) return '-';
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DoctorListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState<DoctorResponse | null>(null);
  const [form, setForm] = useState<DoctorCreate>({ first_name: '', last_name: '', specialty: 'general_practice', phone: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: DoctorListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_doctors(params);
      setDoctors(res.items);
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

  const handleFilterChange = (key: keyof DoctorListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const openCreate = () => {
    setEditDoctor(null);
    setForm({ first_name: '', last_name: '', specialty: 'general_practice', phone: '', email: '', status: 'active' });
    setModalOpen(true);
  };

  const openEdit = (d: DoctorResponse) => {
    setEditDoctor(d);
    setForm({
      first_name: d.first_name,
      last_name: d.last_name,
      specialty: d.specialty,
      phone: d.phone,
      email: d.email,
      license_number: d.license_number,
      consultation_fee: d.consultation_fee,
      status: d.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editDoctor) {
        const updateData: DoctorUpdate = { ...form };
        await update_doctor(editDoctor.id, updateData);
        showToast('Doctor updated');
      } else {
        await create_doctor(form);
        showToast('Doctor created');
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
    if (!window.confirm('Are you sure you want to delete this doctor?')) return;
    try {
      await delete_doctor(id);
      showToast('Doctor deleted');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const columns: Column<DoctorResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'specialty', header: 'Specialty', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={statusPillClass(v as DoctorStatus)}>{String(v).replace('_', ' ')}</span> },
    { key: 'phone', header: 'Phone' },
    { key: 'consultation_fee', header: 'Fee', render: (v) => formatCurrency(v as number | undefined) },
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
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Doctor</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name or email..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Specialty</label>
          <select className="filter-select" onChange={e => handleFilterChange('specialty', e.target.value)}>
            <option value="">All</option>
            {DOCTOR_SPECIALTY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={doctors} columns={columns} loading={loading} emptyMessage="No doctors found" />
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
              <h2 className="modal-title">{editDoctor ? 'Edit Doctor' : 'Add Doctor'}</h2>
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
                    <label className="form-label required">Specialty</label>
                    <select className="form-select" value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value as DoctorSpecialty }))} required>
                      {DOCTOR_SPECIALTY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || 'active'} onChange={e => setForm(f => ({ ...f, status: e.target.value as DoctorStatus }))}>
                      {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Phone</label>
                    <input type="tel" className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Email</label>
                    <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">License Number</label>
                    <input type="text" className="form-input" value={form.license_number || ''} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Consultation Fee</label>
                    <input type="number" className="form-input" min="0" step="0.01" value={form.consultation_fee || ''} onChange={e => setForm(f => ({ ...f, consultation_fee: e.target.value ? parseFloat(e.target.value) : undefined }))} />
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