import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
const CLASS_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ name: '', roll_number: '', class_name: '1', section: 'A', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', roll_number: '', class_name: '1', section: 'A', status: 'active' });
    setModalOpen(true);
  };
  const openEdit = (student: StudentResponse) => {
    setEditItem(student);
    setForm({ name: student.name, roll_number: student.roll_number, class_name: student.class_name, section: student.section, date_of_birth: student.date_of_birth, parent_contact: student.parent_contact, status: student.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!form.name || !form.roll_number) { showToast('error', 'Name and Roll Number are required'); return; }
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_student(editItem.id, form as StudentUpdate);
        setStudents(s => s.map(st => st.id === updated.id ? updated : st));
        showToast('success', 'Student updated');
      } else {
        const created = await create_student(form);
        setStudents(s => [created, ...s]);
        showToast('success', 'Student created');
      }
      setModalOpen(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setStudents(s => s.filter(st => st.id !== id));
      showToast('success', 'Student deleted');
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'roll_number', header: 'Roll Number' },
    { key: 'name', header: 'Name' },
    { key: 'class_name', header: 'Class' },
    { key: 'section', header: 'Section' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${v === 'active' ? 'pill-success' : 'pill-gray'}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn view" onClick={() => navigate(`/students/${row.id}`)} title="View">👁️</button>
        <button className="icon-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input className="form-input" placeholder="Search by name or roll" onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Class</label>
          <select className="form-select" value={filters.class_name || ''} onChange={e => setFilters(f => ({ ...f, class_name: e.target.value, page: 1 }))}>
            <option value="">All Classes</option>
            {CLASS_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Section</label>
          <select className="form-select" value={filters.section || ''} onChange={e => setFilters(f => ({ ...f, section: e.target.value, page: 1 }))}>
            <option value="">All Sections</option>
            {SECTION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as StudentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <DataTable data={students} columns={columns} keyField="id" loading={loading} emptyMessage="No students found." />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          )}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Roll Number *</label>
                <input className="form-input" value={form.roll_number} onChange={e => setForm(f => ({ ...f, roll_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select className="form-select" value={form.class_name} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))}>
                  {CLASS_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <select className="form-select" value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value }))}>
                  {SECTION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input className="form-input" type="date" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Contact</label>
                <input className="form-input" value={form.parent_contact || ''} onChange={e => setForm(f => ({ ...f, parent_contact: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}