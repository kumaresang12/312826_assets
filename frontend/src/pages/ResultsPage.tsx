import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_results, create_result, update_result, delete_result, publish_result, list_students, list_exams } from '../api-client';
import type { ResultResponse, ResultListParams, ResultCreateRequest, ResultUpdateRequest, ResultStatus, StudentResponse, ExamResponse } from '../types';
import { RESULT_STATUS_OPTIONS } from '../types';
export default function ResultsPage() {
  const [searchParams] = useSearchParams();
  const [results, setResults] = useState<ResultResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ResultListParams>({
    student_id: searchParams.get('student_id') || undefined,
    exam_id: searchParams.get('exam_id') || undefined,
    status: searchParams.get('status') as ResultStatus || undefined,
    passed: searchParams.get('passed') ? searchParams.get('passed') === 'true' : undefined
  });
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedResult, setSelectedResult] = useState<ResultResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [exams, setExams] = useState<ExamResponse[]>([]);
  const [createForm, setCreateForm] = useState<ResultCreateRequest>({ student_id: '', exam_id: '', score: 0, remarks: '' });
  const [editForm, setEditForm] = useState<ResultUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [publishing, setPublishing] = useState<string | null>(null);
  const loadResults = async (params: ResultListParams) => {
    setLoading(true);
    try {
      const data = await list_results({ ...params, page, page_size: 20 });
      setResults(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadResults(filters);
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
      await create_result(createForm);
      setShowModal(false);
      setCreateForm({ student_id: '', exam_id: '', score: 0, remarks: '' });
      setToast('Result added');
      loadResults(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResult) return;
    setSubmitting(true);
    try {
      await update_result(selectedResult.id, editForm);
      setShowEditModal(false);
      setSelectedResult(null);
      setToast('Result updated');
      loadResults(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (result: ResultResponse) => {
    if (result.status !== 'pending') {
      setToast('Can only delete pending results');
      return;
    }
    if (!window.confirm('Delete this result?')) return;
    try {
      await delete_result(result.id);
      setToast('Result deleted');
      loadResults(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handlePublish = async (result: ResultResponse) => {
    if (!window.confirm('Publish this result?')) return;
    setPublishing(result.id);
    try {
      await publish_result(result.id);
      setToast('Result published');
      loadResults(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setPublishing(null);
    }
  };
  const openEdit = (result: ResultResponse) => {
    setSelectedResult(result);
    setEditForm({ score: result.score, remarks: result.remarks || '' });
    setShowEditModal(true);
  };
  const columns: Column<ResultResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'exam_code', header: 'Exam Code' },
    { key: 'score', header: 'Score', render: (v, row) => `${v} / ${row.max_score}` },
    { key: 'percentage', header: 'Percentage', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'passed', header: 'Passed', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Passed' : 'Failed'}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${v === 'published' ? 'pill-green' : 'pill-yellow'}`}>{String(v)}</span> },
    { key: 'published_at', header: 'Published', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' }
  ];
  if (toast) setTimeout(() => setToast(null), 3000);
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Results</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Result</button>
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
          <select className="filter-select" value={filters.status || ''} onChange={(e) => { setFilters({ ...filters, status: e.target.value as ResultStatus || undefined }); setPage(1); }}>
            <option value="">All Status</option>
            {RESULT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={(e) => { setFilters({ ...filters, passed: e.target.value === '' ? undefined : e.target.value === 'true' }); setPage(1); }}>
            <option value="">All Results</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
        </div>
        <DataTable<ResultResponse>
          data={results}
          columns={columns}
          loading={loading}
          emptyMessage="No results found."
          actions={(row) => (
            <>
              <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              {row.status === 'pending' && (
                <button className="icon-btn" title="Publish" onClick={() => handlePublish(row)} disabled={publishing === row.id}>
                  {publishing === row.id ? '⏳' : '📢'}
                </button>
              )}
              {row.status === 'pending' && (
                <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
              )}
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {results.length} of {total}</div>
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
            <div className="modal-header"><h2 className="modal-title">Add Result</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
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
                <div className="form-group">
                  <label className="form-label required">Score</label>
                  <input type="number" className="form-input" value={createForm.score} onChange={(e) => setCreateForm({ ...createForm, score: Number(e.target.value) })} required min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Remarks</label>
                  <textarea className="form-textarea" value={createForm.remarks || ''} onChange={(e) => setCreateForm({ ...createForm, remarks: e.target.value })} />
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
            <div className="modal-header"><h2 className="modal-title">Edit Result</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Score</label>
                  <input type="number" className="form-input" value={editForm.score || ''} onChange={(e) => setEditForm({ ...editForm, score: Number(e.target.value) })} required min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Remarks</label>
                  <textarea className="form-textarea" value={editForm.remarks || ''} onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })} />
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