import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_students, create_student, update_student, get_advisors } from '../api-client'
import type { Student, StudentCreate, StudentUpdate, StudentsListParams, Advisor } from '../types'
import { STATUS_OPTIONS, POPULATION_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [filters, setFilters] = useState<StudentsListParams>({});
  const [searchParams, setSearchParams] = useSearchParams();
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const navigate = useNavigate();

  const loadData = async (params: StudentsListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_students(params);
      setStudents(data.items);
      setPagination({ page: data.page, pages: data.pages, total: data.total });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAdvisors = async () => {
    try {
      const data = await get_advisors({ available_only: true });
      setAdvisors(data.items);
    } catch (e) {
      console.error('Failed to load advisors:', e);
    }
  };

  useEffect(() => {
    const params: StudentsListParams = {};
    if (searchParams.get('status')) params.status = searchParams.get('status')!;
    if (searchParams.get('population')) params.population = searchParams.get('population')!;
    if (searchParams.get('search')) params.search = searchParams.get('search')!;
    if (searchParams.get('page')) params.page = Number(searchParams.get('page'));
    setFilters(params);
    loadData(params);
    loadAdvisors();
  }, [searchParams]);

  const updateFilters = (newFilters: Partial<StudentsListParams>) => {
    const updated = { ...filters, ...newFilters, page: 1 };
    setFilters(updated);
    const params = new URLSearchParams();
    Object.entries(updated).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    setSearchParams(params);
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: StudentCreate = {
      first_name: formData.get('first_name') as string,
      last_name: formData.get('last_name') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string || null,
      date_of_birth: formData.get('date_of_birth') as string || null,
      address: formData.get('address') as string || null,
      population: formData.get('population') as 'domestic' | 'international' | 'transfer' | 'graduate',
      advisor_id: formData.get('advisor_id') as string || null
    };
    
    try {
      await create_student(data);
      setShowCreateModal(false);
      setToast('Student created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!editingStudent) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: StudentUpdate = {
      first_name: formData.get('first_name') as string,
      last_name: formData.get('last_name') as string,
      phone: formData.get('phone') as string || null,
      date_of_birth: formData.get('date_of_birth') as string || null,
      address: formData.get('address') as string || null,
      status: formData.get('status') as 'admitted' | 'enrolled' | 'completed' | 'withdrawn',
      advisor_id: formData.get('advisor_id') as string || null,
      admission_offer_accepted: formData.get('admission_offer_accepted') === 'on',
      deposit_paid: formData.get('deposit_paid') === 'on'
    };
    
    try {
      const updated = await update_student(editingStudent.id, data);
      setEditingStudent(null);
      setToast('Student updated successfully');
      setStudents(students.map(s => s.id === updated.id ? updated : s));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Student>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value: Student[keyof Student]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'population', header: 'Population' },
    { key: 'created_at', header: 'Created', render: (value: Student[keyof Student]) => new Date(String(value)).toLocaleDateString() }
  ];

  if (loading && students.length === 0) {
    return <div className="loading">Loading students...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student records and enrollment</p>
      </div>

      <div className="card">
        <div className="filters">
          <input
            type="text"
            placeholder="Search students..."
            className="input"
            value={filters.search || ''}
            onChange={(e) => updateFilters({ search: e.target.value || undefined })}
          />
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value || undefined })}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.population || ''}
            onChange={(e) => updateFilters({ population: e.target.value || undefined })}
          >
            <option value="">All Population</option>
            {POPULATION_OPTIONS.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Student
          </button>
        </div>

        {error && <div className="toast error">{error}</div>}

        <DataTable
          data={students}
          columns={columns}
          onRowClick={(student) => navigate(`/students/${student.id}`)}
        />

        {pagination.pages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-outline"
              disabled={pagination.page === 1}
              onClick={() => updateFilters({ page: pagination.page - 1 })}
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button
              className="btn btn-outline"
              disabled={pagination.page === pagination.pages}
              onClick={() => updateFilters({ page: pagination.page + 1 })}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Create Student</h2>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input type="text" name="first_name" className="form-input" required />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input type="text" name="last_name" className="form-input" required />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" name="email" className="form-input" required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="tel" name="phone" className="form-input" />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" name="date_of_birth" className="form-input" />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea name="address" className="form-textarea"></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Population *</label>
                <select name="population" className="form-select" required>
                  <option value="">Select Population</option>
                  {POPULATION_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Advisor</label>
                <select name="advisor_id" className="form-select">
                  <option value="">Select Advisor</option>
                  {advisors.map(a => (
                    <option key={a.id} value={a.id}>{a.first_name} {a.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingStudent && (
        <div className="modal-overlay" onClick={() => setEditingStudent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Student</h2>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input type="text" name="first_name" className="form-input" defaultValue={editingStudent.first_name} required />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input type="text" name="last_name" className="form-input" defaultValue={editingStudent.last_name} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editingStudent.email} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="tel" name="phone" className="form-input" defaultValue={editingStudent.phone || ''} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" name="date_of_birth" className="form-input" defaultValue={editingStudent.date_of_birth || ''} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea name="address" className="form-textarea" defaultValue={editingStudent.address || ''}></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select name="status" className="form-select" defaultValue={editingStudent.status}>
                  {STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Advisor</label>
                <select name="advisor_id" className="form-select" defaultValue={editingStudent.advisor_id || ''}>
                  <option value="">Select Advisor</option>
                  {advisors.map(a => (
                    <option key={a.id} value={a.id}>{a.first_name} {a.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="checkbox-item">
                  <input type="checkbox" name="admission_offer_accepted" defaultChecked={editingStudent.admission_offer_accepted} />
                  Admission Offer Accepted
                </label>
              </div>
              <div className="form-group">
                <label className="checkbox-item">
                  <input type="checkbox" name="deposit_paid" defaultChecked={editingStudent.deposit_paid} />
                  Deposit Paid
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setEditingStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}