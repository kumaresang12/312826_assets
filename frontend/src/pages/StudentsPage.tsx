import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, list_programs, list_enrollment_terms } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { StudentResponse, StudentListParams, ProgramResponse, EnrollmentTermResponse } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [terms, setTerms] = useState<EnrollmentTermResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialFilters: StudentListParams = {
    status: (searchParams.get('status') as StudentListParams['status']) || undefined,
    has_validation_errors: searchParams.get('has_validation_errors') === 'true' ? true : undefined
  };
  const [filters, setFilters] = useState<StudentListParams>(initialFilters);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [p, t] = await Promise.all([
          list_programs({ page_size: 100 }),
          list_enrollment_terms({ page_size: 100 })
        ]);
        setPrograms(p.items);
        setTerms(t.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadMeta();
  }, []);
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students({ ...params, page });
      setStudents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStudents(filters);
  }, [filters, page]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
    }, 300);
    setDebounce(t);
  };
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'pill pill-pending';
      case 'APPROVED': return 'pill pill-approved';
      case 'REJECTED': return 'pill pill-rejected';
      case 'EXPORTED': return 'pill pill-exported';
      default: return 'pill';
    }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'program_name', header: 'Program' },
    { key: 'enrollment_term_name', header: 'Term' },
    { key: 'status', header: 'Status', render: v => <span className={statusPillClass(String(v))}>{String(v)}</span> },
    { key: 'validation_error_count', header: 'Errors' },
    { key: 'created_at', header: 'Created At', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status ?? ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as StudentListParams['status'] || undefined })}
          >
            <option value="">All</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Program</label>
          <select
            className="filter-select"
            value={filters.program_id ?? ''}
            onChange={e => setFilters({ ...filters, program_id: e.target.value || undefined })}
          >
            <option value="">All Programs</option>
            {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Term</label>
          <select
            className="filter-select"
            value={filters.enrollment_term_id ?? ''}
            onChange={e => setFilters({ ...filters, enrollment_term_id: e.target.value || undefined })}
          >
            <option value="">All Terms</option>
            {terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
            placeholder="Name, email, ID..."
          />
        </div>
        <div className="filter-checkbox">
          <input
            type="checkbox"
            id="has-errors"
            checked={filters.has_validation_errors === true}
            onChange={e => setFilters({ ...filters, has_validation_errors: e.target.checked ? true : undefined })}
          />
          <label htmlFor="has-errors">Has validation errors</label>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            <>
              <DataTable
                data={students}
                columns={columns}
                onRowClick={row => navigate(`/students/${row.id}`)}
              />
              <div className="pagination">
                <div className="pagination-info">Showing {students.length} of {total}</div>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}