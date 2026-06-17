import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_exams, get_exam, create_exam, update_exam, delete_exam, list_registrations, create_registration, list_students } from '../api-client';
import type { ExamResponse, ExamListParams, ExamCreateRequest, ExamUpdateRequest, ExamStatus, RegistrationResponse, StudentResponse } from '../types';
import { EXAM_STATUS_OPTIONS } from '../types';
export default function ExamsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [exams, setExams] = useState<ExamResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ExamListParams>({ status: searchParams.get('status') as ExamStatus || undefined });
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRegModal, setShowRegModal] = useState(false);
  const [selectedExam, setSelectedExam] = useState<ExamResponse | null>(null);
  const [detailExam, setDetailExam] = useState<ExamResponse | null>(null);
  const [examRegistrations, setExamRegistrations] = useState<RegistrationResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<ExamCreateRequest>({ name: '', code: '', exam_date: '', duration_minutes: 60, max_score: 100, passing_score: 50, status: 'draft' });
  const [editForm, setEditForm] = useState<ExamUpdateRequest>({});
  const [regStudentId, setRegStudentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loadExams = async (params: ExamListParams) => {
    setLoading(true);
    try {
      const data = await list_exams({ ...params, page, page_size: 20 });
      setExams(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id) {
      const loadDetail = async () => {
        try {
          const data = await get_exam(id);
          setDetailExam(data);
          const regs = await list_registrations({ exam_id: id });
          setExamRegistrations(regs.items);
        } catch (e) {
          setToast((e as Error).message);
        }
      };
      loadDetail();
    } else {
      setDetailExam(null);
      loadExams(filters);
    }
  }, [id, filters, page]);
  useEffect(() => {
    const loadStudents = async () => {
      try {
        const data = await list_students({ page_size: 100 });
        setStudents(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadStudents();
  }, []);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters({ ...filters, search: value || undefined }); setPage(1); }, 300));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_exam(createForm);
      setShowModal(false);
      setCreateForm({ name: '', code: '', exam_date: '', duration_minutes: 60, max_score: 100, passing_score: 50, status: 'draft' });
      setToast('Exam created successfully');
      loadExams(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;
    setSubmitting(true);
    try {
      await update_exam(selectedExam.id, editForm);
      setShowEditModal(false);
      setSelectedExam(null);
      setToast('Exam updated successfully');
      if (id) {
        const data = await get_exam(id);
        setDetailExam(data);
      } else {
        loadExams(filters);
      }
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (exam: ExamResponse) => {
    if (!window.confirm(`Delete exam ${exam.name}?`)) return;
    try {
      await delete_exam(exam.id);
      setToast('Exam deleted');
      loadExams(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleAddRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailExam || !regStudentId) return;
    setSubmitting(true);
    try {
      await create_registration({ student_id: regStudentId, exam_id: detailExam.id });
      setShowRegModal(false);
      setRegStudentId('');
      setToast('Registration added');
      const regs = await list_registrations({ exam_id: detailExam.id });
      setExamRegistrations(regs.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openEdit = (exam: ExamResponse) => {
    setSelectedExam(exam);
    setEditForm({ name: exam.name, description: exam.description || '', exam_date: exam.exam_date, duration_minutes: exam.duration_minutes, location: exam.location || '', max_score: exam.max_score, passing_score: exam.passing_score, registration_deadline: exam.registration_deadline || '', status: exam.status });
    setShowEditModal(true);
  };
  const getStatusPill = (status: ExamStatus) => {
    const cls = status === 'draft' ? 'pill-gray' : status === 'published' ? 'pill-blue' : status === 'completed' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<ExamResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'exam_date', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'duration_minutes', header: 'Duration', render: (v) => `${v} min` },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ExamStatus) },
    { key: 'registered_count', header: 'Registered' }
  ];
  if (toast) setTimeout(() => setToast(null), 3000);
  if (detailExam) {
    return (
      <div>
        {toast && <div className="toast">{toast}</div>}
        <div className="detail-header">
          <div>
            <button className="btn btn-secondary" onClick={() => navigate('/exams')}>← Back</button>
            <h1 className="detail-title" style={{ marginTop: '0.5rem' }}>{detailExam.name}</h1>
          </div>
          <button className="btn btn-primary" onClick={() => openEdit(detailExam)}>Edit</button>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Code</div><div className="detail-value">{detailExam.code}</div></div>
            <div className="detail-item"><div className="detail-label">Date</div><div className="detail-value">{new Date(detailExam.exam_date).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{detailExam.duration_minutes} minutes</div></div>
            <div className="detail-item"><div className="detail-label">Location</div><div className="detail-value">{detailExam.location || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Max Score</div><div className="detail-value">{detailExam.max_score}</div></div>
            <div className="detail-item"><div className="detail-label">Passing Score</div><div className="detail-value">{detailExam.passing_score}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(detailExam.status)}</div></div>
            <div className="detail-item"><div className="detail-label">Registered</div><div className="detail-value">{detailExam.registered_count}</div></div>
          </div>
          {detailExam.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{detailExam.description}</div></div>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '1.5rem 0 1rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>Registrations</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowRegModal(true)}>+ Add Registration</button>
        </div>
        <div className="card">
          {examRegistrations.length === 0 ? (
            <div className="empty-state">No registrations yet.</div>
          ) : (
            <table>
              <thead><tr><th>Student</th><th>Email</th><th>Status</th><th>Registered At</th></tr></thead>
              <tbody>
                {examRegistrations.map((r) => (
                  <tr key={r.id}>
                    <td>{r.student_name}</td>
                    <td>{r.student_email}</td>
                    <td><span className={`pill ${r.status === 'confirmed' ? 'pill-green' : r.status === 'pending' ? 'pill-yellow' : 'pill-red'}`}>{r.status}</span></td>
                    <td>{new Date(r.registered_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {showEditModal && (
          <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">Edit Exam</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
              <form onSubmit={handleEdit}>
                <div className="modal-body">
                  <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required /></div>
                  <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label required">Exam Date</label><input type="datetime-local" className="form-input" value={editForm.exam_date?.slice(0, 16) || ''} onChange={(e) => setEditForm({ ...editForm, exam_date: e.target.value })} required /></div>
                  <div className="form-group"><label className="form-label required">Duration (minutes)</label><input type="number" className="form-input" value={editForm.duration_minutes || ''} onChange={(e) => setEditForm({ ...editForm, duration_minutes: Number(e.target.value) })} required /></div>
                  <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={editForm.location || ''} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label required">Max Score</label><input type="number" className="form-input" value={editForm.max_score || ''} onChange={(e) => setEditForm({ ...editForm, max_score: Number(e.target.value) })} required /></div>
                  <div className="form-group"><label className="form-label required">Passing Score</label><input type="number" className="form-input" value={editForm.passing_score || ''} onChange={(e) => setEditForm({ ...editForm, passing_score: Number(e.target.value) })} required /></div>
                  <div className="form-group"><label className="form-label">Registration Deadline</label><input type="datetime-local" className="form-input" value={editForm.registration_deadline?.slice(0, 16) || ''} onChange={(e) => setEditForm({ ...editForm, registration_deadline: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ExamStatus })}>{EXAM_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
              </form>
            </div>
          </div>
        )}
        {showRegModal && (
          <div className="modal-overlay" onClick={() => setShowRegModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">Add Registration</h2><button className="modal-close" onClick={() => setShowRegModal(false)}>×</button></div>
              <form onSubmit={handleAddRegistration}>
                <div className="modal-body">
                  <div className="form-group"><label className="form-label required">Student</label>
                    <select className="form-select" value={regStudentId} onChange={(e) => setRegStudentId(e.target.value)} required>
                      <option value="">Select student...</option>
                      {students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.email})</option>)}
                    </select>
                  </div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowRegModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Adding...' : 'Add'}</button></div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Exams</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Exam</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by name or code..." onChange={(e) => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={(e) => { setFilters({ ...filters, status: e.target.value as ExamStatus || undefined }); setPage(1); }}>
            <option value="">All Status</option>
            {EXAM_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable<ExamResponse>
          data={exams}
          columns={columns}
          loading={loading}
          emptyMessage="No exams found."
          actions={(row) => (
            <>
              <button className="icon-btn" title="View" onClick={() => navigate(`/exams/${row.id}`)}>👁️</button>
              <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {exams.length} of {total}</div>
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
            <div className="modal-header"><h2 className="modal-title">Create Exam</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Code</label><input className="form-input" value={createForm.code} onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Exam Date</label><input type="datetime-local" className="form-input" value={createForm.exam_date.slice(0, 16)} onChange={(e) => setCreateForm({ ...createForm, exam_date: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Duration (minutes)</label><input type="number" className="form-input" value={createForm.duration_minutes} onChange={(e) => setCreateForm({ ...createForm, duration_minutes: Number(e.target.value) })} required /></div>
                <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={createForm.location || ''} onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Max Score</label><input type="number" className="form-input" value={createForm.max_score} onChange={(e) => setCreateForm({ ...createForm, max_score: Number(e.target.value) })} required /></div>
                <div className="form-group"><label className="form-label required">Passing Score</label><input type="number" className="form-input" value={createForm.passing_score} onChange={(e) => setCreateForm({ ...createForm, passing_score: Number(e.target.value) })} required /></div>
                <div className="form-group"><label className="form-label">Registration Deadline</label><input type="datetime-local" className="form-input" value={createForm.registration_deadline?.slice(0, 16) || ''} onChange={(e) => setCreateForm({ ...createForm, registration_deadline: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={createForm.status || 'draft'} onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as ExamStatus })}><option value="draft">draft</option><option value="published">published</option></select></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Exam</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Exam Date</label><input type="datetime-local" className="form-input" value={editForm.exam_date?.slice(0, 16) || ''} onChange={(e) => setEditForm({ ...editForm, exam_date: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Duration (minutes)</label><input type="number" className="form-input" value={editForm.duration_minutes || ''} onChange={(e) => setEditForm({ ...editForm, duration_minutes: Number(e.target.value) })} required /></div>
                <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={editForm.location || ''} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Max Score</label><input type="number" className="form-input" value={editForm.max_score || ''} onChange={(e) => setEditForm({ ...editForm, max_score: Number(e.target.value) })} required /></div>
                <div className="form-group"><label className="form-label required">Passing Score</label><input type="number" className="form-input" value={editForm.passing_score || ''} onChange={(e) => setEditForm({ ...editForm, passing_score: Number(e.target.value) })} required /></div>
                <div className="form-group"><label className="form-label">Registration Deadline</label><input type="datetime-local" className="form-input" value={editForm.registration_deadline?.slice(0, 16) || ''} onChange={(e) => setEditForm({ ...editForm, registration_deadline: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ExamStatus })}>{EXAM_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}