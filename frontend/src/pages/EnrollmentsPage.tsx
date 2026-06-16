import { useState, useEffect } from 'react';
import { list_enrollments, list_students, list_classes, create_enrollment, update_enrollment, delete_enrollment } from '../api-client';
import type { Enrollment, EnrollmentCreate, EnrollmentUpdate, EnrollmentListParams, Student, Class, EnrollmentStatus } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<EnrollmentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<Enrollment | null>(null);
  const [form, setForm] = useState<EnrollmentCreate>({
    student_id: '', class_id: '', academic_year: '', status: 'Enrolled', enrollment_date: '', notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const fetchData = async () => {
    setLoading(true);
    try {
      const [enrRes, stuRes, clsRes] = await Promise.all([
        list_enrollments(filters),
        list_students({ page_size: 100 }),
        list_classes({ page_size: 100 })
      ]);
      setEnrollments(enrRes.items);
      setTotal(enrRes.total);
      setPage(enrRes.page);
      setTotalPages(enrRes.total_pages);
      setStudents(stuRes.items);
      setClasses(clsRes.items);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditingEnrollment(null);
    setForm({ student_id: '', class_id: '', academic_year: '', status: 'Enrolled', enrollment_date: new Date().toISOString().split('T')[0], notes: '' });
    setShowModal(true);
  };
  const openEdit = (e: Enrollment) => {
    setEditingEnrollment(e);
    setForm({
      student_id: e.student_id, class_id: e.class_id, academic_year: e.academic_year,
      status: e.status, enrollment_date: e.enrollment_date, notes: e.notes || ''
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingEnrollment) {
        const updateData: EnrollmentUpdate = { class_id: form.class_id, status: form.status, notes: form.notes };
        await update_enrollment(editingEnrollment.id, updateData);
        setToast({ message: 'Enrollment updated', type: 'success' });
      } else {
        await create_enrollment(form);
        setToast({ message: 'Enrollment created', type: 'success' });
      }
      setShowModal(false);
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this enrollment?')) return;
    try {
      await delete_enrollment(id);
      setToast({ message: 'Enrollment deleted', type: 'success' });
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const columns: Column<Enrollment>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    { key: 'academic_year', header: 'Year' },
    {
      key: 'status', header: 'Status',
      render: v => {
        const badgeClass = v === 'Active' ? 'badge-green' : v === 'Enrolled' ? 'badge-blue' : v === 'Graduated' ? 'badge-purple' : 'badge-gray';
        return <span className={`badge ${badgeClass}`}>{v as string}</span>;
      }
    },
    { key: 'enrollment_date', header: 'Enrolled' },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => openEdit(row)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(row.id)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      )
    }
  ];
  if (loading && enrollments.length === 0) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Enrollments</h1>
          <p className="page-subtitle">{total} enrollments total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Enrollment
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as EnrollmentStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {ENROLLMENT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Academic Year</label>
          <input type="text" className="input" placeholder="e.g. 2024-2025" value={filters.academic_year || ''} onChange={e => setFilters(f => ({ ...f, academic_year: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {enrollments.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">No enrollments found</div>
            <p className="empty-state-text">Create an enrollment to get started</p>
            <button className="btn btn-primary" onClick={openCreate}>Add Enrollment</button>
          </div>
        </div>
      ) : (
        <>
          <DataTable data={enrollments} columns={columns} keyExtractor={e => e.id} />
          <div className="pagination">
            <div className="pagination-info">Showing {enrollments.length} of {total}</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="page-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingEnrollment ? 'Edit Enrollment' : 'Add Enrollment'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Student</label>
                <select className="form-input" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))} disabled={!!editingEnrollment}>
                  <option value="">Select a student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Class</label>
                <select className="form-input" value={form.class_id} onChange={e => setForm(f => ({ ...f, class_id: e.target.value }))}>
                  <option value="">Select a class...</option>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.academic_year})</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Academic Year</label>
                  <input type="text" className="form-input" value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))} disabled={!!editingEnrollment} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof f.status }))}>
                    {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Enrollment Date</label>
                <input type="date" className="form-input" value={form.enrollment_date} onChange={e => setForm(f => ({ ...f, enrollment_date: e.target.value }))} disabled={!!editingEnrollment} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}