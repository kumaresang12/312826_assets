import { useState, useEffect } from 'react';
import { list_results, create_result, update_result, delete_result, list_students, list_exams } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { RESULT_STATUS_OPTIONS, GRADE_OPTIONS } from '../types';
import type { ResultResponse, ResultCreateRequest, ResultUpdateRequest, ResultListParams, StudentResponse, ExamResponse } from '../types';
export default function ResultsPage() {
  const [results, setResults] = useState<ResultResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [exams, setExams] = useState<ExamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ResultListParams>({ status: '', grade: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ResultResponse | null>(null);
  const [form, setForm] = useState<ResultCreateRequest>({ student_id: '', exam_id: '', score: 0 });
  const [editForm, setEditForm] = useState<ResultUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: ResultListParams) => {
    setLoading(true);
    try {
      const res = await list_results(params);
      setResults(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDropdowns = async () => {
    try {
      const [studentsRes, examsRes] = await Promise.all([
        list_students({ page_size: 100 }),
        list_exams({ status: 'completed', page_size: 100 }),
      ]);
      setStudents(studentsRes.items);
      setExams(examsRes.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); loadDropdowns(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof ResultListParams, val: string) => {
    setFilters(f => ({ ...f, [key]: val, page: 1 }));
  };
  const handlePageChange = (p: number) => setFilters(f => ({ ...f, page: p }));
  const handleCreate = async () => {
    try {
      await create_result(form);
      setToast('Result created successfully');
      setShowModal(false);
      setForm({ student_id: '', exam_id: '', score: 0 });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleEdit = (item: ResultResponse) => {
    setEditItem(item);
    setEditForm({ score: item.score, grade: item.grade, remarks: item.remarks || '', status: item.status });
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_result(editItem.id, editForm);
      setToast('Result updated successfully');
      setEditItem(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this result?')) return;
    try {
      await delete_result(id);
      setToast('Result deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const getGradeClass = (g: string) => {
    const map: Record<string, string> = { A: 'pill-grade-a', B: 'pill-grade-b', C: 'pill-grade-c', D: 'pill-grade-d', F: 'pill-grade-f' };
    return map[g] || '';
  };
  const columns: Column<ResultResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'student_name', header: 'Student' },
    { key: 'exam_code', header: 'Exam Code' },
    { key: 'score', header: 'Score', render: (v, row) => `${v}/${row.max_score}` },
    { key: 'percentage', header: '%', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'grade', header: 'Grade', render: (v) => <span className={`pill ${getGradeClass(String(v))}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Results</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Result</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {RESULT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.grade || ''} onChange={e => handleFilterChange('grade', e.target.value)}>
          <option value="">All Grades</option>
          {GRADE_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<ResultResponse> data={results} columns={columns} keyField="id" loading={loading} emptyMessage="No results found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              if (p > totalPages) return null;
              return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
            })}
            <button className="page-btn" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Result</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student <span className="required">*</span></label>
                <select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.student_number} - {s.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Exam <span className="required">*</span></label>
                <select className="form-select" value={form.exam_id} onChange={e => setForm({ ...form, exam_id: e.target.value })}>
                  <option value="">Select exam...</option>
                  {exams.map(ex => <option key={ex.id} value={ex.id}>{ex.exam_code} - {ex.title}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Score <span className="required">*</span></label>
                <input type="number" className="form-input" value={form.score} onChange={e => setForm({ ...form, score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <textarea className="form-textarea" value={form.remarks || ''} onChange={e => setForm({ ...form, remarks: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Result</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Score <span className="required">*</span></label>
                <input type="number" className="form-input" value={editForm.score || 0} onChange={e => setEditForm({ ...editForm, score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade</label>
                <select className="form-select" value={editForm.grade || ''} onChange={e => setEditForm({ ...editForm, grade: e.target.value as any })}>
                  {GRADE_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <textarea className="form-textarea" value={editForm.remarks || ''} onChange={e => setEditForm({ ...editForm, remarks: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}>
                  {RESULT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}