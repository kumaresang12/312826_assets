import { useState, useEffect } from 'react';
import { list_student_progress, list_students, list_orientation_modules } from '../api-client';
import type { StudentProgressResponse, StudentProgressListParams, StudentResponse, OrientationModuleResponse, ProgressStatus } from '../types';
import { PROGRESS_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentProgressPage() {
  const [progress, setProgress] = useState<StudentProgressResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [modules, setModules] = useState<OrientationModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentProgressListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const [progressRes, studentsRes, modulesRes] = await Promise.all([
        list_student_progress(filters),
        list_students({ page_size: 100 }),
        list_orientation_modules({ page_size: 100 }),
      ]);
      setProgress(progressRes.items);
      setTotal(progressRes.total);
      setPage(progressRes.page);
      setTotalPages(progressRes.total_pages);
      setStudents(studentsRes.items);
      setModules(modulesRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  const getStudentName = (id: string) => {
    const s = students.find(x => x.id === id);
    return s ? `${s.first_name} ${s.last_name}` : id;
  };
  const getModuleTitle = (id: string) => {
    const m = modules.find(x => x.id === id);
    return m ? m.title : id;
  };
  const getStatusPill = (status: ProgressStatus) => {
    const colors: Record<ProgressStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-yellow', completed: 'pill-green' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<StudentProgressResponse>[] = [
    { key: 'student_id', header: 'Student', render: (v) => getStudentName(v as string) },
    { key: 'module_id', header: 'Module', render: (v) => getModuleTitle(v as string) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ProgressStatus) },
    { key: 'video_watch_percentage', header: 'Video Progress', render: (v) => (
      <div><div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }}></div></div><div className="progress-text">{v}%</div></div>
    )},
    { key: 'quiz_score', header: 'Quiz Score', render: (v) => v !== null ? `${v}%` : '-' },
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Student Progress</h1></div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as ProgressStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {PROGRESS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading progress...</div> : (
          <>
            <DataTable data={progress} columns={columns} />
            <div className="pagination">
              <span className="pagination-info">Showing {progress.length} of {total} records</span>
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}