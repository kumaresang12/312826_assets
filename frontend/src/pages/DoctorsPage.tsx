import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_doctors, create_doctor, update_doctor } from '../api-client';
import type { DoctorResponse, DoctorRequest, DoctorListParams } from '../types';
import { DOCTOR_DEPARTMENT_OPTIONS } from '../types';

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DoctorListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorResponse | null>(null);
  const [form, setForm] = useState<DoctorRequest>({
    first_name: '',
    last_name: '',
    npi: '',
    department: 'general_medicine',
    specialization: '',
    phone: '',
    email: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: DoctorListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_doctors(params);
      setDoctors(response.doctors);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingDoctor) {
        const updated = await update_doctor(editingDoctor.id, form);
        setDoctors(doctors.map(d => d.id === updated.id ? updated : d));
        setToast('Doctor updated successfully');
      } else {
        const created = await create_doctor(form);
        setDoctors([...doctors, created]);
        setToast('Doctor created successfully');
      }
      setShowModal(false);
      setEditingDoctor(null);
      setForm({
        first_name: '',
        last_name: '',
        npi: '',
        department: 'general_medicine',
        specialization: '',
        phone: '',
        email: ''
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (doctor: DoctorResponse) => {
    setEditingDoctor(doctor);
    setForm({
      first_name: doctor.first_name,
      last_name: doctor.last_name,
      npi: doctor.npi,
      department: doctor.department,
      specialization: doctor.specialization,
      phone: doctor.phone,
      email: doctor.email,
      office_address: doctor.office_address
    });
    setShowModal(true);
  };

  const columns: Column<DoctorResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'npi', header: 'NPI', render: (value) => <span className="monospace">{value}</span> },
    { key: 'department', header: 'Department', render: (value) => <span className="status-pill">{value}</span> },
    { key: 'specialization', header: 'Specialization' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleEdit(row)} className="btn btn-secondary btn-sm">Edit</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <p className="page-subtitle">Manage doctor records</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or NPI"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Department</label>
          <select
            className="form-select"
            value={filters.department || ''}
            onChange={(e) => setFilters({ ...filters, department: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {DOCTOR_DEPARTMENT_OPTIONS.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          Add Doctor
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading doctors...</div>
      ) : (
        <DataTable data={doctors} columns={columns} />
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingDoctor ? 'Edit Doctor' : 'Add Doctor'}</h2>
              <button onClick={() => setShowModal(false)} className="btn btn-secondary btn-sm">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.first_name}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.last_name}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">NPI *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.npi}
                      onChange={(e) => setForm({ ...form, npi: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department *</label>
                    <select
                      className="form-select"
                      required
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value as any })}
                    >
                      {DOCTOR_DEPARTMENT_OPTIONS.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Specialization *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.specialization}
                      onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Office Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.office_address || ''}
                      onChange={(e) => setForm({ ...form, office_address: e.target.value || undefined })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">{editingDoctor ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}