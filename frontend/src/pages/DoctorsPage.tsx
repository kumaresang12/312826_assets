import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { list_doctors, get_doctor, create_doctor, update_doctor, delete_doctor } from '../api-client';
import type { DoctorResponse, DoctorCreate, DoctorUpdate, DoctorListParams, DoctorStatus, Specialization } from '../types';
import { DOCTOR_STATUS_OPTIONS, SPECIALIZATION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DoctorsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DoctorListParams>({
    search: '',
    specialization: undefined,
    status: (searchParams.get('status') as DoctorStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<DoctorCreate>({
    first_name: '', last_name: '', specialization: 'general_practice', phone: '', email: '', license_number: ''
  });
  const [editForm, setEditForm] = useState<DoctorUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadDoctors = async (params: DoctorListParams) => {
    setLoading(true);
    try {
      const data = await list_doctors(params);
      setDoctors(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors(filters);
  }, [filters]);

  useEffect(() => {
    if (id) {
      const load = async () => {
        try {
          const d = await get_doctor(id);
          setSelectedDoctor(d);
          setShowDetail(true);
        } catch (e) {
          setToast((e as Error).message);
          navigate('/doctors');
        }
      };
      load();
    }
  }, [id, navigate]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    try {
      await create_doctor(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', specialization: 'general_practice', phone: '', email: '', license_number: '' });
      setToast('Doctor added successfully');
      loadDoctors(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!selectedDoctor) return;
    try {
      const updated = await update_doctor(selectedDoctor.id, editForm);
      setSelectedDoctor(updated);
      setEditMode(false);
      setToast('Doctor updated successfully');
      loadDoctors(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (doctor: DoctorResponse) => {
    if (!window.confirm(`Delete Dr. ${doctor.first_name} ${doctor.last_name}?`)) return;
    try {
      await delete_doctor(doctor.id);
      setToast('Doctor deleted');
      loadDoctors(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (doctor: DoctorResponse, status: DoctorStatus) => {
    try {
      await update_doctor(doctor.id, { status });
      setStatusDropdown(null);
      loadDoctors(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (d: DoctorResponse) => {
    setSelectedDoctor(d);
    setEditForm({
      first_name: d.first_name, last_name: d.last_name, specialization: d.specialization,
      phone: d.phone, email: d.email, license_number: d.license_number,
      office_number: d.office_number, consultation_fee: d.consultation_fee, status: d.status
    });
    setEditMode(true);
    setShowDetail(true);
  };

  const columns: Column<DoctorResponse>[] = [
    { key: 'employee_id', header: 'ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'specialization', header: 'Specialization', render: v => String(v).replace('_', ' ') },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    {
      key: 'status', header: 'Status',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill pill-${row.status}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="pill-dropdown">
              {DOCTOR_STATUS_OPTIONS.map(s => (
                <div key={s} className="pill-option" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/doctors/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  if (showDetail && selectedDoctor) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Doctor Details</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => { setShowDetail(false); setEditMode(false); navigate('/doctors'); }}>← Back</button>
            <button className="btn btn-primary" onClick={() => setEditMode(true)}>Edit</button>
          </div>
        </div>
        {editMode ? (
          <div className="card">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Specialization</label>
                <select className="form-select" value={editForm.specialization || ''} onChange={e => setEditForm({ ...editForm, specialization: e.target.value as Specialization })}>
                  {SPECIALIZATION_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">License Number</label>
                <input className="form-input" value={editForm.license_number || ''} onChange={e => setEditForm({ ...editForm, license_number: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Office Number</label>
                <input className="form-input" value={editForm.office_number || ''} onChange={e => setEditForm({ ...editForm, office_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Consultation Fee</label>
                <input type="number" className="form-input" value={editForm.consultation_fee || ''} onChange={e => setEditForm({ ...editForm, consultation_fee: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as DoctorStatus })}>
                {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
              <button className="btn btn-secondary" onClick={() => setEditMode(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Employee ID</div><div className="detail-value">{selectedDoctor.employee_id}</div></div>
              <div className="detail-item"><div className="detail-label">Full Name</div><div className="detail-value">Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}</div></div>
              <div className="detail-item"><div className="detail-label">Specialization</div><div className="detail-value">{selectedDoctor.specialization.replace('_', ' ')}</div></div>
              <div className="detail-item"><div className="detail-label">License Number</div><div className="detail-value">{selectedDoctor.license_number}</div></div>
              <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{selectedDoctor.phone}</div></div>
              <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{selectedDoctor.email}</div></div>
              <div className="detail-item"><div className="detail-label">Office Number</div><div className="detail-value">{selectedDoctor.office_number || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Consultation Fee</div><div className="detail-value">{selectedDoctor.consultation_fee ? `$${selectedDoctor.consultation_fee}` : '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${selectedDoctor.status}`}>{selectedDoctor.status.replace('_', ' ')}</span></div></div>
              <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(selectedDoctor.created_at).toLocaleString()}</div></div>
              <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(selectedDoctor.updated_at).toLocaleString()}</div></div>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Doctor</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or specialization..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Specialization</label>
          <select className="filter-select" value={filters.specialization || ''} onChange={e => setFilters({ ...filters, specialization: (e.target.value || undefined) as Specialization | undefined, page: 1 })}>
            <option value="">All</option>
            {SPECIALIZATION_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as DoctorStatus | undefined, page: 1 })}>
            <option value="">All</option>
            {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={doctors} columns={columns} loading={loading} emptyMessage="No doctors found. Add your first doctor!" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {doctors.length} of {total} doctors</div>
          <div className="pagination-controls">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Doctor</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Specialization</label>
                  <select className="form-select" value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value as Specialization })}>
                    {SPECIALIZATION_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">License Number</label>
                  <input className="form-input" value={form.license_number} onChange={e => setForm({ ...form, license_number: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Office Number</label>
                  <input className="form-input" value={form.office_number || ''} onChange={e => setForm({ ...form, office_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee</label>
                  <input type="number" className="form-input" value={form.consultation_fee || ''} onChange={e => setForm({ ...form, consultation_fee: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Add Doctor</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}