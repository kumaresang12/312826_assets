import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client';
import type { DoctorResponse, DoctorCreate, DoctorUpdate, DoctorListParams } from '../types';
import { DEPARTMENT_OPTIONS, DOCTOR_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DoctorsPage() {
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DoctorListParams>({
    search: '',
    department: undefined,
    status: (searchParams.get('status') as DoctorListParams['status']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editDoctor, setEditDoctor] = useState<DoctorResponse | null>(null);
  const [form, setForm] = useState<DoctorCreate>({
    first_name: '', last_name: '', department: 'general_medicine', specialization: '', phone_number: '', email: ''
  });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DoctorListParams) => {
    setLoading(true);
    try {
      const res = await list_doctors(params);
      setDoctors(res.items);
      setTotal(res.total);
      setPage(res.page);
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
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleFilterChange = (key: keyof DoctorListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditDoctor(null);
    setForm({ first_name: '', last_name: '', department: 'general_medicine', specialization: '', phone_number: '', email: '' });
    setShowModal(true);
  };
  const openEdit = (d: DoctorResponse) => {
    setEditDoctor(d);
    setForm({
      first_name: d.first_name, last_name: d.last_name, department: d.department, specialization: d.specialization,
      phone_number: d.phone_number, email: d.email, license_number: d.license_number, years_of_experience: d.years_of_experience
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editDoctor) {
        const updated = await update_doctor(editDoctor.id, form as DoctorUpdate);
        setDoctors(ds => ds.map(d => d.id === updated.id ? updated : d));
        setToast('Doctor updated');
      } else {
        await create_doctor(form);
        loadData(filters);
        setToast('Doctor added');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_doctor(id);
      setDoctors(ds => ds.filter(d => d.id !== id));
      setToast('Doctor deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const getStatusPill = (s: string) => {
    const cls = s === 'active' ? 'pill-green' : s === 'on_leave' ? 'pill-yellow' : 'pill-gray';
    return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
  };
  const getDeptPill = (d: string) => <span className="pill pill-blue">{d.replace('_', ' ')}</span>;
  const columns: Column<DoctorResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'first_name', header: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'department', header: 'Department', render: v => getDeptPill(String(v)) },
    { key: 'specialization', header: 'Specialization' },
    { key: 'phone_number', header: 'Phone' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="action-btn edit" title="Edit" onClick={() => openEdit(r)}>✏️</button>
        <button className="action-btn delete" title="Delete" onClick={() => handleDelete(r.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Doctor</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or ID" defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select className="filter-select" value={filters.department || ''} onChange={e => handleFilterChange('department', e.target.value)}>
            <option value="">All</option>
            {DEPARTMENT_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="table-container">
        {loading ? <div className="loading"><div className="spinner" /></div> :
         error ? <div className="empty-state" style={{ color: 'var(--danger)' }}>Error: {error}</div> :
         <DataTable data={doctors} columns={columns} keyField="id" />}
        {!loading && !error && totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {doctors.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editDoctor ? 'Edit Doctor' : 'Add Doctor'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department <span className="required">*</span></label>
                    <select className="form-select" required value={form.department} onChange={e => setForm({ ...form, department: e.target.value as typeof form.department })}>
                      {DEPARTMENT_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialization <span className="required">*</span></label>
                    <input className="form-input" required value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone <span className="required">*</span></label>
                    <input className="form-input" required value={form.phone_number} onChange={e => setForm({ ...form, phone_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email <span className="required">*</span></label>
                    <input className="form-input" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">License Number</label>
                    <input className="form-input" value={form.license_number || ''} onChange={e => setForm({ ...form, license_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Years of Experience</label>
                    <input className="form-input" type="number" min={0} value={form.years_of_experience ?? ''} onChange={e => setForm({ ...form, years_of_experience: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}