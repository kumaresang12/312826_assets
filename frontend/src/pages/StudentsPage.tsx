import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_students, create_student, update_student, delete_student, export_students } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS, BLOOD_TYPE_OPTIONS } from '../types';

export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({
    first_name: '', last_name: '', date_of_birth: '', gender: 'male', grade_level: '', section: ''
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadStudents = async (params: StudentListParams = {}) => {
    setLoading(true);
    try {
      const data = await list_students({ ...params, page, page_size: pageSize });
      setStudents(data.items);
      setTotal(data.total);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStudents(filters); }, [filters, page]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleFilterChange = (key: keyof StudentListParams, value: string | boolean) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
    setPage(1);
  };

  const handleSubmit = async () => {
    try {
      if (editStudent) {
        await update_student(editStudent.id, form as StudentUpdate);
        setToast({ message: 'Student updated successfully', type: 'success' });
      } else {
        await create_student(form);
        setToast({ message: 'Student created successfully', type: 'success' });
      }
      setShowModal(false);
      setEditStudent(null);
      setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', grade_level: '', section: '' });
      loadStudents(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleEdit = (student: StudentResponse) => {
    setEditStudent(student);
    setForm({
      first_name: student.first_name,
      middle_name: student.middle_name || undefined,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      gender: student.gender,
      grade_level: student.grade_level,
      section: student.section,
      class_id: student.class_id || undefined,
      email: student.email || undefined,
      phone: student.phone || undefined,
      status: student.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast({ message: 'Student deleted successfully', type: 'success' });
      loadStudents(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    try {
      const blob = await export_students({ format, ...filters });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students.${format === 'excel' ? 'xlsx' : format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const getStatusPill = (status: StudentStatus) => {
    const colors: Record<StudentStatus, string> = { active: 'green', inactive: 'gray', transferred: 'blue', graduated: 'purple' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id_number', header: 'ID' },
    { key: 'full_name', header: 'Name', render: (_, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {row.full_name}
        {row.is_chronic_absentee && <span className="chronic-indicator" title="Chronic Absentee">⚠️</span>}
      </div>
    )},
    { key: 'grade_level', header: 'Grade' },
    { key: 'section', header: 'Section' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as StudentStatus) },
    { key: 'attendance_percentage', header: 'Attendance', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'emergency_contacts_count', header: 'Contacts' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}`); }} title="View">👁️</button>
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button>
      </div>
    )}
  ];

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students/bulk-import')}>📥 Import</button>
          <button className="btn btn-secondary" onClick={() => handleExport('csv')}>📤 Export</button>
          <button className="btn btn-secondary" onClick={() => navigate('/students/duplicates')}>🔍 Duplicates</button>
          <button className="btn btn-primary" onClick={() => { setEditStudent(null); setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', grade_level: '', section: '' }); setShowModal(true); }}>+ Add Student</button>
        </div>
      </div>

      <div className="filters-bar">
        <div className="search-input">
          <input type="text" placeholder="Search by name, ID, or email..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <select className="form-select" style={{ width: 150 }} onChange={(e) => handleFilterChange('grade_level', e.target.value)}>
          <option value="">All Grades</option>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>Grade {g}</option>)}
        </select>
        <select className="form-select" style={{ width: 150 }} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="form-checkbox">
          <input type="checkbox" onChange={(e) => handleFilterChange('chronic_absenteeism', e.target.checked)} />
          Chronic Absentees
        </label>
      </div>

      <DataTable<StudentResponse>
        data={students}
        columns={columns}
        keyField="id"
        loading={loading}
        emptyMessage="No students found. Add your first student."
        onRowClick={(row) => navigate(`/students/${row.id}`)}
      />

      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {students.length} of {total} students</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>←</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              if (pageNum > totalPages) return null;
              return (
                <button key={pageNum} className={`pagination-btn ${page === pageNum ? 'active' : ''}`} onClick={() => setPage(pageNum)}>{pageNum}</button>
              );
            })}
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>→</button>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input className="form-input" value={form.first_name} onChange={(e) => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input className="form-input" value={form.middle_name || ''} onChange={(e) => setForm(f => ({ ...f, middle_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input className="form-input" value={form.last_name} onChange={(e) => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input className="form-input" type="date" value={form.date_of_birth} onChange={(e) => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender *</label>
                  <select className="form-select" value={form.gender} onChange={(e) => setForm(f => ({ ...f, gender: e.target.value as typeof form.gender }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Grade Level *</label>
                  <select className="form-select" value={form.grade_level} onChange={(e) => setForm(f => ({ ...f, grade_level: e.target.value }))}>
                    <option value="">Select Grade</option>
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>Grade {g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Section *</label>
                  <input className="form-input" value={form.section} onChange={(e) => setForm(f => ({ ...f, section: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email || ''} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Blood Type</label>
                  <select className="form-select" value={form.blood_type || ''} onChange={(e) => setForm(f => ({ ...f, blood_type: e.target.value as typeof form.blood_type }))}>
                    <option value="">Select</option>
                    {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                {editStudent && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || 'active'} onChange={(e) => setForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editStudent ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>
      )}
    </div>
  );
}