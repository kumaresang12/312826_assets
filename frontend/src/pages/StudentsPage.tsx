import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, StudentStatus, Gender } from '../types';
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS, BLOOD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({
    search: searchParams.get('search') || '',
    grade_level: searchParams.get('grade_level') || '',
    section: searchParams.get('section') || '',
    status: (searchParams.get('status') as StudentStatus) || undefined,
    chronic_absenteeism: searchParams.get('chronic_absenteeism') === 'true' || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreateRequest>({
    student_id_number: '',
    first_name: '',
    last_name: '',
    date_of_birth: '',
    grade_level: '',
    section: '',
    status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents({ ...filters, page });
  }, [page]);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setPage(1); loadStudents({ ...filters, page: 1 }); }, 300);
    setDebounce(t);
    return () => { if (t) clearTimeout(t); };
  }, [filters.search, filters.grade_level, filters.section, filters.status, filters.chronic_absenteeism]);

  const handleCreate = async () => {
    try {
      await create_student(form);
      setToast('Student created successfully');
      setShowModal(false);
      resetForm();
      loadStudents({ ...filters, page });
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editStudent) return;
    try {
      const updateData: StudentUpdateRequest = { ...form };
      await update_student(editStudent.id, updateData);
      setToast('Student updated successfully');
      setShowModal(false);
      setEditStudent(null);
      resetForm();
      loadStudents({ ...filters, page });
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast('Student deleted successfully');
      loadStudents({ ...filters, page });
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      student_id_number: '',
      first_name: '',
      last_name: '',
      date_of_birth: '',
      grade_level: '',
      section: '',
      status: 'active'
    });
  };

  const openEditModal = (student: StudentResponse) => {
    setEditStudent(student);
    setForm({
      student_id_number: student.student_id_number,
      first_name: student.first_name,
      middle_name: student.middle_name || '',
      last_name: student.last_name,
      suffix: student.suffix || '',
      date_of_birth: student.date_of_birth,
      gender: student.gender || undefined,
      grade_level: student.grade_level,
      section: student.section,
      status: student.status,
      email: student.email || '',
      phone: student.phone || ''
    });
    setShowModal(true);
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id_number', header: 'ID' },
    { key: 'full_name', header: 'Name', render: (_, row) => (
      <div>
        <span>{row.full_name}</span>
        {row.is_chronic_absentee && <span className="chronic-badge" style={{ marginLeft: '8px' }}>Chronic</span>}
      </div>
    )},
    { key: 'grade_level', header: 'Grade' },
    { key: 'section', header: 'Section' },
    { key: 'status', header: 'Status', render: (v) => {
      const statusColors: Record<string, string> = { active: 'badge-green', inactive: 'badge-gray', transferred: 'badge-yellow', graduated: 'badge-blue' };
      return <span className={`badge ${statusColors[String(v)] || 'badge-gray'}`}>{String(v)}</span>;
    }},
    { key: 'attendance_percentage', header: 'Attendance', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'emergency_contacts', header: 'Contacts', render: (v) => String((v as unknown[])?.length || 0) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}`); }}>👁️</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{students.length} students found</p>
        </div>
        <div className="flex gap-1">
          <button className="btn btn-secondary" onClick={() => navigate('/students/bulk-import')}>📥 Import</button>
          <button className="btn btn-secondary" onClick={() => navigate('/students/export')}>📤 Export</button>
          <button className="btn btn-secondary" onClick={() => navigate('/students/duplicates')}>🔍 Duplicates</button>
          <button className="btn btn-primary" onClick={() => { resetForm(); setEditStudent(null); setShowModal(true); }}>+ Add Student</button>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-group" style={{ flex: 1 }}>
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, ID, or email..."
            value={filters.search}
            onChange={e => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade Level</label>
          <select className="form-select" value={filters.grade_level || ''} onChange={e => setFilters({ ...filters, grade_level: e.target.value })}>
            <option value="">All Grades</option>
            {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as StudentStatus || undefined })}>
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">&nbsp;</label>
          <label className="form-checkbox-group">
            <input type="checkbox" className="form-checkbox" checked={filters.chronic_absenteeism || false} onChange={e => setFilters({ ...filters, chronic_absenteeism: e.target.checked || undefined })} />
            Chronic Only
          </label>
        </div>
      </div>

      <div className="card">
        <DataTable data={students} columns={columns} keyField="id" loading={loading} emptyMessage="No students found." />
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Student ID *</label>
                  <input className="form-input" value={form.student_id_number} onChange={e => setForm({ ...form, student_id_number: e.target.value })} disabled={!!editStudent} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as StudentStatus })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input className="form-input" value={form.middle_name || ''} onChange={e => setForm({ ...form, middle_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={form.gender || ''} onChange={e => setForm({ ...form, gender: e.target.value as Gender || undefined })}>
                    <option value="">Select</option>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Type</label>
                  <select className="form-select" value={form.blood_type || ''} onChange={e => setForm({ ...form, blood_type: (e.target.value as typeof BLOOD_TYPE_OPTIONS[number]) || undefined })}>
                    <option value="">Select</option>
                    {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Grade Level *</label>
                  <select className="form-select" value={form.grade_level} onChange={e => setForm({ ...form, grade_level: e.target.value })}>
                    <option value="">Select Grade</option>
                    {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Section *</label>
                  <input className="form-input" value={form.section} onChange={e => setForm({ ...form, section: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editStudent ? handleUpdate : handleCreate}>
                {editStudent ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}