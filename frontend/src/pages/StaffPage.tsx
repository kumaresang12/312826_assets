import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_staff, create_staff, update_staff } from '../api-client';
import type { StaffResponse, StaffRequest, StaffListParams } from '../types';
import { STAFF_ROLE_OPTIONS, STAFF_STATUS_OPTIONS } from '../types';

export default function StaffPage() {
  const navigate = useNavigate();
  const [staff, setStaff] = useState<StaffResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<StaffListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffResponse | null>(null);
  const [form, setForm] = useState<StaffRequest>({
    first_name: '',
    last_name: '',
    role: 'doctor',
    department: '',
    specialization: '',
    license_number: '',
    email: '',
    phone: '',
    hire_date: '',
    status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadStaff = async (params: StaffListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_staff({ ...params, page });
      setStaff(response.staff);
      setTotal(response.total);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadStaff(filters);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof StaffListParams, value: string) => {
    if (key === 'department') {
      if (debounceTimer) clearTimeout(debounceTimer);
      setDebounceTimer(setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value || undefined }));
        setPage(1);
      }, 500));
    } else {
      setFilters(prev => ({ ...prev, [key]: value || undefined }));
      setPage(1);
    }
  };

  const handleCreateStaff = () => {
    setEditingStaff(null);
    setForm({
      first_name: '',
      last_name: '',
      role: 'doctor',
      department: '',
      specialization: '',
      license_number: '',
      email: '',
      phone: '',
      hire_date: '',
      status: 'active'
    });
    setShowModal(true);
  };

  const handleEditStaff = (staffMember: StaffResponse) => {
    setEditingStaff(staffMember);
    setForm({
      first_name: staffMember.first_name,
      last_name: staffMember.last_name,
      role: staffMember.role,
      department: staffMember.department,
      specialization: staffMember.specialization || '',
      license_number: staffMember.license_number || '',
      email: staffMember.email,
      phone: staffMember.phone,
      hire_date: staffMember.hire_date || '',
      status: staffMember.status
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingStaff) {
        const updated = await update_staff(editingStaff.id, form);
        setStaff(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Staff member updated successfully');
      } else {
        const created = await create_staff(form);
        setStaff(prev => [created, ...prev]);
        setToast('Staff member created successfully');
      }
      setShowModal(false);
    } catch (error) {
      setToast((error as Error).message);
    }
    setSubmitting(false);
  };

  const columns: Column<StaffResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`role-badge role-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'department', header: 'Department' },
    { key: 'specialization', header: 'Specialization' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => handleEditStaff(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => navigate(`/staff/${row.id}`)}
          >
            View Details
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Staff</h1>
        <button className="btn btn-primary" onClick={handleCreateStaff}>
          + Add Staff
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Role</label>
          <select
            className="form-select"
            value={filters.role || ''}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="">All</option>
            {STAFF_ROLE_OPTIONS.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by department"
            onChange={(e) => handleFilterChange('department', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {STAFF_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={staff} columns={columns} loading={loading} />

      <div className="pagination">
        <div className="pagination-info">
          Showing {staff.length} of {total} staff members
        </div>
        <div className="pagination-controls">
          <button 
            className="btn btn-secondary" 
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </button>
          <span>Page {page}</span>
          <button 
            className="btn btn-secondary" 
            disabled={staff.length < 20}
            onClick={() => setPage(p => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.first_name}
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.last_name}
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select
                      className="form-select"
                      required
                      value={form.role}
                      onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value as 'doctor' | 'nurse' | 'admin' | 'lab_tech' | 'pharmacist' }))}
                    >
                      {STAFF_ROLE_OPTIONS.map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.department}
                      onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialization</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.specialization}
                      onChange={(e) => setForm(prev => ({ ...prev, specialization: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">License Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.license_number}
                      onChange={(e) => setForm(prev => ({ ...prev, license_number: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={form.email}
                      onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={form.phone}
                      onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hire Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.hire_date}
                      onChange={(e) => setForm(prev => ({ ...prev, hire_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' | 'on_leave' }))}
                    >
                      {STAFF_STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : (editingStaff ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  );
}