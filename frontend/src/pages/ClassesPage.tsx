import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_classes, create_class, update_class, delete_class, get_class, list_class_students, list_users, list_academic_years } from '../api-client';
import type { ClassResponse, ClassCreate, ClassUpdate, ClassListParams, StudentResponse, UserResponse, AcademicYearResponse } from '../types';

export default function ClassesPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editClass, setEditClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassCreate>({ name: '', grade_level: '', academic_year: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [detailView, setDetailView] = useState<ClassResponse | null>(null);
  const [classStudents, setClassStudents] = useState<StudentResponse[]>([]);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadClasses = async () => {
    setLoading(true);
    try {
      const [classesData, usersData, yearsData] = await Promise.all([
        list_classes({ ...filters, page, page_size: 20 }),
        list_users({ role: 'teacher', page_size: 100 }),
        list_academic_years()
      ]);
      setClasses(classesData.items);
      setTotal(classesData.total);
      setTeachers(usersData.items);
      setAcademicYears(yearsData.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadClassDetail = async (classId: string) => {
    try {
      const [classData, studentsData] = await Promise.all([
        get_class(classId),
        list_class_students(classId)
      ]);
      setDetailView(classData);
      setClassStudents(studentsData.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  useEffect(() => {
    if (id) {
      loadClassDetail(id);
    } else {
      loadClasses();
      setDetailView(null);
    }
  }, [filters, page, id]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSubmit = async () => {
    try {
      if (editClass) {
        await update_class(editClass.id, form as ClassUpdate);
        setToast({ message: 'Class updated', type: 'success' });
      } else {
        await create_class(form);
        setToast({ message: 'Class created', type: 'success' });
      }
      setShowModal(false);
      setEditClass(null);
      setForm({ name: '', grade_level: '', academic_year: '' });
      loadClasses();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleEdit = (cls: ClassResponse) => {
    setEditClass(cls);
    setForm({
      name: cls.name,
      grade_level: cls.grade_level,
      section: cls.section || undefined,
      academic_year: cls.academic_year,
      teacher_id: cls.teacher_id || undefined,
      room_number: cls.room_number || undefined,
      capacity: cls.capacity || undefined,
      description: cls.description || undefined
    });
    setShowModal(true);
  };

  const handleDelete = async (classId: string) => {
    if (!window.confirm('Delete this class?')) return;
    try {
      await delete_class(classId);
      setToast({ message: 'Class deleted', type: 'success' });
      if (id) navigate('/classes');
      else loadClasses();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  if (detailView) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button className="btn btn-ghost" onClick={() => navigate('/classes')}>←</button>
            <div>
              <h1 className="page-title">{detailView.name}</h1>
              <div style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                {detailView.grade_level} • {detailView.academic_year}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/attendance/bulk?class_id=${detailView.id}`)}>📋 Mark Attendance</button>
            <button className="btn btn-secondary" onClick={() => handleEdit(detailView)}>✏️ Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(detailView.id)}>🗑️ Delete</button>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{detailView.student_count}</div>
            <div className="stat-label">Students</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{detailView.attendance_rate_today?.toFixed(1) || 0}%</div>
            <div className="stat-label">Today's Attendance</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{detailView.teacher_name || '-'}</div>
            <div className="stat-label">Teacher</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{detailView.room_number || '-'}</div>
            <div className="stat-label">Room</div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Students ({classStudents.length})</h3>
          </div>
          {classStudents.length > 0 ? (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Status</th>
                    <th>Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {classStudents.map(s => (
                    <tr key={s.id} onClick={() => navigate(`/students/${s.id}`)} style={{ cursor: 'pointer' }}>
                      <td>{s.student_id_number}</td>
                      <td>{s.full_name}</td>
                      <td><span className={`pill ${s.status === 'active' ? 'green' : 'gray'}`}>{s.status}</span></td>
                      <td>{s.attendance_percentage.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 20 }}>No students in this class</div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Class</h2>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Grade Level *</label>
                    <select className="form-select" value={form.grade_level} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value }))}>
                      <option value="">Select</option>
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>Grade {g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Section</label>
                    <input className="form-input" value={form.section || ''} onChange={e => setForm(f => ({ ...f, section: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Academic Year *</label>
                    <select className="form-select" value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))}>
                      <option value="">Select</option>
                      {academicYears.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Teacher</label>
                    <select className="form-select" value={form.teacher_id || ''} onChange={e => setForm(f => ({ ...f, teacher_id: e.target.value || undefined }))}>
                      <option value="">None</option>
                      {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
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

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'section', header: 'Section', render: (v) => String(v || '-') },
    { key: 'academic_year', header: 'Year' },
    { key: 'teacher_name', header: 'Teacher', render: (v) => String(v || '-') },
    { key: 'student_count', header: 'Students' },
    { key: 'room_number', header: 'Room', render: (v) => String(v || '-') },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); navigate(`/classes/${row.id}`); }}>👁️</button>
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={() => { setEditClass(null); setForm({ name: '', grade_level: '', academic_year: '' }); setShowModal(true); }}>+ Add Class</button>
      </div>

      <div className="filters-bar">
        <div className="search-input">
          <input type="text" placeholder="Search classes..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <select className="form-select" style={{ width: 150 }} onChange={(e) => setFilters(f => ({ ...f, grade_level: e.target.value || undefined }))}>
          <option value="">All Grades</option>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>Grade {g}</option>)}
        </select>
        <select className="form-select" style={{ width: 150 }} onChange={(e) => setFilters(f => ({ ...f, academic_year: e.target.value || undefined }))}>
          <option value="">All Years</option>
          {academicYears.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
        </select>
      </div>

      <DataTable<ClassResponse>
        data={classes}
        columns={columns}
        keyField="id"
        loading={loading}
        emptyMessage="No classes found."
        onRowClick={(row) => navigate(`/classes/${row.id}`)}
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editClass ? 'Edit Class' : 'Add Class'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Grade Level *</label>
                  <select className="form-select" value={form.grade_level} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value }))}>
                    <option value="">Select</option>
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>Grade {g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Section</label>
                  <input className="form-input" value={form.section || ''} onChange={e => setForm(f => ({ ...f, section: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Academic Year *</label>
                  <select className="form-select" value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))}>
                    <option value="">Select</option>
                    {academicYears.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher</label>
                  <select className="form-select" value={form.teacher_id || ''} onChange={e => setForm(f => ({ ...f, teacher_id: e.target.value || undefined }))}>
                    <option value="">None</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Room Number</label>
                  <input className="form-input" value={form.room_number || ''} onChange={e => setForm(f => ({ ...f, room_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input className="form-input" type="number" value={form.capacity || ''} onChange={e => setForm(f => ({ ...f, capacity: Number(e.target.value) || undefined }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editClass ? 'Update' : 'Create'}</button>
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