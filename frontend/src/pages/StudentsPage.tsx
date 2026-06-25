import { useState, useEffect } from 'react';
import { list_students, list_classes, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, ClassResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ name: '', roll_number: '', class_id: '', email: null });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadClasses();
  }, []);
  useEffect(() => {
    loadStudents();
  }, [filters]);
  const loadClasses = async () => {
    try {
      const data = await list_classes();
      setClasses(data);
    } catch (e) {
      console.error(e);
    }
  };
  const loadStudents = async () => {
    setLoading(true);
    try {
      const data = await list_students(filters);
      setStudents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_student(form);
      setShowModal(false);
      setForm({ name: '', roll_number: '', class_id: '', email: null });
      loadStudents();
      showToast('Student created successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingStudent) return;
    setSaving(true);
    try {
      await update_student(editingStudent.id, form as StudentUpdate);
      setShowModal(false);
      setEditingStudent(null);
      loadStudents();
      showToast('Student updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student "${student.name}"?`)) return;
    try {
      await delete_student(student.id);
      loadStudents();
      showToast('Student deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openEdit = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({ name: student.name, roll_number: student.roll_number, class_id: student.class_id, email: student.email });
    setShowModal(true);
  };
  const toggleActive = async (student: StudentResponse) => {
    try {
      await update_student(student.id, { is_active: !student.is_active });
      loadStudents();
      showToast(`Student ${!student.is_active ? 'activated' : 'deactivated'}`);
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'roll_number', header: 'Roll No' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email', render: (v) => String(v || '-') },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <span className={`badge badge-clickable ${v ? 'badge-success' : 'badge-gray'}`} onClick={() => toggleActive(row)}>
        {v ? 'Active' : 'Inactive'}
      </span>
    )},
    { key: 'class_name', header: 'Class' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={() => { setEditingStudent(null); setForm({ name: '', roll_number: '', class_id: classes[0]?.id || '', email: null }); setShowModal(true); }}>+ Add Student</button>
      </div>
      <div className="filters">
        <input className="form-input" placeholder="Search students..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="form-select" value={filters.class_id || ''} onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Classes</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name} - {c.section}</option>)}
        </select>
        <select className="form-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : students.length === 0 ? (
          <div className="empty-state">No students found.</div>
        ) : (
          <>
            <DataTable<StudentResponse>
              data={students}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                  <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row)}>🗑️</button>
                </div>
              )}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', fontSize: '0.875rem' }}>
              <span>Showing {students.length} of {total} students</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <span style={{ padding: '0.375rem 0.75rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Roll Number *</label>
              <input className="form-input-full" value={form.roll_number} onChange={(e) => setForm({ ...form, roll_number: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select className="form-select-full" value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })}>
                <option value="">Select Class</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name} - {c.section}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input-full" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value || null })} />
            </div>
            {editingStudent && (
              <div className="form-group">
                <label className="form-label">
                  <input type="checkbox" checked={(form as StudentUpdate).is_active ?? true} onChange={(e) => setForm({ ...form, is_active: e.target.checked } as StudentUpdate & StudentCreate)} /> Active
                </label>
              </div>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingStudent ? handleUpdate : handleCreate} disabled={saving || !form.name || !form.roll_number || !form.class_id}>
                {saving ? 'Saving...' : editingStudent ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}