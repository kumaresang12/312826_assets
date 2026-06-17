import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_registrations, create_registration, update_registration, delete_registration, list_students, list_exams } from '../api-client';
import type { RegistrationResponse, RegistrationListParams, RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationStatus, StudentResponse, ExamResponse } from '../types';
import { REGISTRATION_STATUS_OPTIONS } from '../types';
export default function RegistrationsPage() {
  const [searchParams] = useSearchParams();
  const [registrations, setRegistrations] = useState<RegistrationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RegistrationListParams>({
    student_id: searchParams.get('student_id') || undefined,
    exam_id: searchParams.get('exam_id') || undefined,
    status: searchParams.get('status') as RegistrationStatus || undefined
  });
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedReg, setSelectedReg] = useState<RegistrationResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [exams, setExams] = useState<ExamResponse[]>([]);
  const [createForm, setCreateForm] = useState<RegistrationCreateRequest>({ student_id: '', exam_id: '' });
  const [editForm, setEditForm] = useState<RegistrationUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const loadRegistrations = async (params: RegistrationListParams) => {
    setLoading(true);
    try {
      const data = await list_registrations({ ...params, page, page_size: 20 });
      setRegistrations(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadRegistrations(filters);
  }, [filters, page]);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [studentsRes, examsRes] = await Promise.all([
          list_students({ page_size: 100 }),
          list_exams({ page_size: 100 })
        ]);
        setStudents(studentsRes.items);
        setExams(examsRes.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadOptions();
  }, []);
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_registration(createForm);
      setShowModal(false);
      setCreateForm({ student_id: '', exam_id: '' });
      setToast('Registration created');
      loadRegistrations(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReg) return;
    setSubmitting(true);
    try {
      await update_registration(selectedReg.id, editForm);
      setShowEditModal(false);
      setSelectedReg(null);
      setToast('Registration updated');
      loadRegistrations(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (reg: RegistrationResponse) => {
    if (!window.confirm('Cancel this registration?')) return;
    try {
      await delete_registration(reg.id);
      setToast('Registration cancelled');
      loadRegistrations(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const openEdit = (reg: RegistrationResponse) => {
    setSelectedReg(reg);
    setEditForm({ status: reg.status });
    setShowEditModal(true);
  };
  const columns: Column<RegistrationResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'exam_code', header: 'Exam Code' },
    { key: 'exam_date', header: 'Exam Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${v === 'confirmed' ? 'pill-green' : v === 'pending' ? 'pill-yellow' : 'pill-red'}`}>{String(v)}</span> },
    { key: 'registered_at', header: 'Registered At', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  if (toast) setTimeout(() => setToast(null), 3000);
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Registrations</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Registration</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.student_id || ''} onChange={(e) => { setFilters({ ...filters, student_id: e.target.value || undefined }); setPage(1); }}>
            <option value="">All Students</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
          <select className="filter-select" value={filters.exam_id || ''} onChange={(e) => { setFilters({ ...filters, exam_id: e.target.value || undefined }); setPage(1); }}>
            <option value="">All Exams</option>
            {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.code} - {ex.name}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => { setFilters({ ...filters, status: e.target.value as RegistrationStatus || undefined }); setPage(1); }}>
            <option value="">All Status</option>
            {REGISTRATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable<RegistrationResponse>
          data={registrations}
          columns={columns}
          loading={loading}
          emptyMessage="No registrations found."
          actions={(row) => (
            <>
              <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="icon-btn danger" title="Cancel" onClick={() => handleDelete(row)}>🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {registrations.length} of {total}</div>
            <div className="pagination-btns">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Registration</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Student</label>
                  <select className="form-select" value={createForm.student_id} onChange={(e) => setCreateForm({ ...createForm, student_id: e.target.value })} required>
                    <option value="">Select student...</option>
                    {students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.email})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Exam</label>
                  <select className="form-select" value={createForm.exam_id} onChange={(e) => setCreateForm({ ...createForm, exam_id: e.target.value })} required>
                    <option value="">Select exam...</option>
                    {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.code} - {ex.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Adding...' : 'Add'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Update Registration</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as RegistrationStatus })}>
                    {REGISTRATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}