import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams } from '../types';
import { GRADE_LEVEL_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({
    first_name: '', last_name: '', date_of_birth: '', grade_level: 'K', enrollment_status: 'active',
    has_iep: false, has_504_plan: false
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_students({ ...filters, page, page_size: 20 });
      setStudents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounce(timer);
  };
  const handleFilter = (key: keyof StudentListParams, value: string | boolean) => {
    setPage(1);
    if (key === 'has_accommodation') {
      setFilters(f => ({ ...f, [key]: value === true ? true : undefined }));
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined }));
    }
  };
  const openCreate = () => {
    setEditingStudent(null);
    setForm({
      first_name: '', last_name: '', date_of_birth: '', grade_level: 'K', enrollment_status: 'active',
      has_iep: false, has_504_plan: false
    });
    setShowModal(true);
  };
  const openEdit = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      middle_name: student.middle_name,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      enrollment_status: student.enrollment_status,
      email: student.email,
      phone: student.phone,
      address: student.address,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone,
      emergency_contact_relationship: student.emergency_contact_relationship,
      has_iep: student.has_iep,
      has_504_plan: student.has_504_plan,
      accommodation_notes: student.accommodation_notes
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingStudent) {
        await update_student(editingStudent.id, form as StudentUpdate);
        setToast('Student updated successfully');
      } else {
        await create_student(form);
        setToast('Student created successfully');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast('Student deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'enrollment_status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'has_accommodation', header: 'Accom.', render: (_, row) => (
      <>
        {row.has_iep && <span className="badge badge-iep">IEP</span>}
        {row.has_504_plan && <span className="badge badge-504">504</span>}
        {!row.has_iep && !row.has_504_plan && '-'}
      </>
    )},
    { key: 'email', header: 'Email', render: v => v || '-' },
    { key: 'phone', header: 'Phone', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}`); }}>View</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{total} students total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Name or ID..."
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade Level</label>
          <select className="input" onChange={e => handleFilter('grade_level', e.target.value)}>
            <option value="">All Grades</option>
            {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" onChange={e => handleFilter('enrollment_status', e.target.value)}>
            <option value="">All Status</option>
            {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="checkbox-group">
          <input
            type="checkbox"
            id="has_accommodation"
            onChange={e => handleFilter('has_accommodation', e.target.checked)}
          />
          <label htmlFor="has_accommodation">With Accommodations</label>
        </div>
      </div>
      <DataTable data={students} columns={columns} loading={loading} emptyMessage="No students found. Add your first student." />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <div className="pagination-controls">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add New Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input className="form-input" required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input className="form-input" required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Middle Name</label>
                    <input className="form-input" value={form.middle_name || ''} onChange={e => setForm(f => ({ ...f, middle_name: e.target.value || null }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input className="form-input" type="date" required value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Grade Level</label>
                    <select className="form-input" required value={form.grade_level} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value as StudentCreate['grade_level'] }))}>
                      {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Enrollment Status</label>
                    <select className="form-input" required value={form.enrollment_status} onChange={e => setForm(f => ({ ...f, enrollment_status: e.target.value as StudentCreate['enrollment_status'] }))}>
                      {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || null }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value || null }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Relationship</label>
                  <input className="form-input" value={form.emergency_contact_relationship || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_relationship: e.target.value || null }))} />
                </div>
                <div style={{ display: 'flex', gap: '24px', marginBottom: '16px' }}>
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.has_iep || false} onChange={e => setForm(f => ({ ...f, has_iep: e.target.checked }))} />
                    Has IEP
                  </label>
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.has_504_plan || false} onChange={e => setForm(f => ({ ...f, has_504_plan: e.target.checked }))} />
                    Has 504 Plan
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Accommodation Notes</label>
                  <textarea className="form-input" value={form.accommodation_notes || ''} onChange={e => setForm(f => ({ ...f, accommodation_notes: e.target.value || null }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingStudent ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}