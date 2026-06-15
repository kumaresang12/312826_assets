import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student, list_grades, list_sections } from '../api-client';
import type { StudentResponse, StudentCreate, StudentListParams, GradeResponse, SectionResponse } from '../types';
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [grades, setGrades] = useState<GradeResponse[]>([]);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ student_id_number: '', first_name: '', last_name: '', date_of_birth: '', gender: 'male', grade_id: '', section_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students({ ...params, page });
      setStudents(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadGrades = async () => {
      const g = await list_grades();
      setGrades(g);
      const s = await list_sections();
      setSections(s);
    };
    loadGrades();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters({ ...filters, search: val }); setPage(1); }, 300));
  };

  const handleCreate = async () => {
    try {
      await create_student(form);
      setModalOpen(false);
      setForm({ student_id_number: '', first_name: '', last_name: '', date_of_birth: '', gender: 'male', grade_id: '', section_id: '' });
      loadData(filters);
      setToast('Student created successfully');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editStudent) return;
    try {
      await update_student(editStudent.id, form);
      setEditStudent(null);
      setModalOpen(false);
      loadData(filters);
      setToast('Student updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      loadData(filters);
      setToast('Student deleted successfully');
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (s: StudentResponse) => {
    setEditStudent(s);
    setForm({ student_id_number: s.student_id_number, first_name: s.first_name, last_name: s.last_name, date_of_birth: s.date_of_birth, gender: s.gender, grade_id: s.grade_id, section_id: s.section_id, middle_name: s.middle_name || '', email: s.email || '', phone: s.phone || '', status: s.status });
    setModalOpen(true);
  };

  const filteredSections = filters.grade_level ? sections.filter(s => grades.find(g => g.name === filters.grade_level)?.id === s.grade_id) : sections;
  const formSections = form.grade_id ? sections.filter(s => s.grade_id === form.grade_id) : sections;

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id_number', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'grade_name', header: 'Grade' },
    { key: 'section_name', header: 'Section' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'attendance_percentage', header: 'Attendance', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={16} height={16}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={16} height={16}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Manage student records and information</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students/bulk-import')}>Import</button>
          <button className="btn btn-secondary" onClick={() => navigate('/students/export')}>Export</button>
          <button className="btn btn-secondary" onClick={() => navigate('/students/duplicates')}>Find Duplicates</button>
          <button className="btn btn-primary" onClick={() => { setEditStudent(null); setForm({ student_id_number: '', first_name: '', last_name: '', date_of_birth: '', gender: 'male', grade_id: grades[0]?.id || '', section_id: '' }); setModalOpen(true); }}>+ Add Student</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name, ID, or email..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade</label>
          <select className="filter-input" value={filters.grade_level || ''} onChange={(e) => { setFilters({ ...filters, grade_level: e.target.value || undefined, section: undefined }); setPage(1); }}>
            <option value="">All Grades</option>
            {grades.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Section</label>
          <select className="filter-input" value={filters.section || ''} onChange={(e) => { setFilters({ ...filters, section: e.target.value || undefined }); setPage(1); }}>
            <option value="">All Sections</option>
            {filteredSections.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-input" value={filters.status || ''} onChange={(e) => { setFilters({ ...filters, status: e.target.value as StudentListParams['status'] || undefined }); setPage(1); }}>
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Chronic Absentee</label>
          <div className="checkbox-group" style={{ height: 36, display: 'flex', alignItems: 'center' }}>
            <input type="checkbox" className="checkbox" checked={filters.chronic_absentee || false} onChange={(e) => { setFilters({ ...filters, chronic_absentee: e.target.checked || undefined }); setPage(1); }} />
            <span>Only chronic</span>
          </div>
        </div>
      </div>
      {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : (
        <>
          <DataTable data={students} columns={columns} onRowClick={(s) => navigate(`/students/${s.id}/attendance`)} rowClassName={(s) => s.is_chronic_absentee ? 'chronic-row' : ''} />
          <div className="pagination">
            <div className="pagination-info">Showing {students.length} of {total} students</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>←</button>
              <span style={{ padding: '0 12px' }}>Page {page}</span>
              <button className="page-btn" disabled={students.length < 20} onClick={() => setPage(page + 1)}>→</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Student ID</label>
                  <input className="input" value={form.student_id_number} onChange={(e) => setForm({ ...form, student_id_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input className="input" type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input className="input" value={form.middle_name || ''} onChange={(e) => setForm({ ...form, middle_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Gender</label>
                  <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as StudentCreate['gender'] })}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Grade</label>
                  <select className="select" value={form.grade_id} onChange={(e) => setForm({ ...form, grade_id: e.target.value, section_id: '' })}>
                    <option value="">Select Grade</option>
                    {grades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Section</label>
                  <select className="select" value={form.section_id} onChange={(e) => setForm({ ...form, section_id: e.target.value })}>
                    <option value="">Select Section</option>
                    {formSections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="input" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              {editStudent && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status || 'active'} onChange={(e) => setForm({ ...form, status: e.target.value as StudentCreate['status'] })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editStudent ? handleUpdate : handleCreate}>{editStudent ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}