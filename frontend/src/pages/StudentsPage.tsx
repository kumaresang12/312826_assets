import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, list_programs, export_students } from '../api-client';
import type { StudentResponse, StudentListParams, ProgramResponse, RegistrationStatus } from '../types';
import { REGISTRATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getStatusPillClass = (status: RegistrationStatus): string => {
  switch (status) {
    case 'pending_verification': return 'pill-yellow';
    case 'in_progress': return 'pill-blue';
    case 'submitted': return 'pill-purple';
    case 'pushed_to_admissions': return 'pill-green';
    case 'failed': return 'pill-red';
    default: return 'pill-gray';
  }
};
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadPrograms = async () => {
      try {
        const data = await list_programs();
        setPrograms(data);
      } catch (e) {
        console.error(e);
      }
    };
    loadPrograms();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_students(filters);
      setStudents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handleFilterChange = (field: keyof StudentListParams, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value || undefined, page: 1 }));
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_students({
        registration_status: filters.registration_status,
        program_id: filters.program_id,
        date_from: filters.date_from,
        date_to: filters.date_to
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'registration_number', header: 'Reg #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'registration_status', header: 'Status', render: (val) => (
      <span className={`pill ${getStatusPillClass(val as RegistrationStatus)}`}>
        {String(val).replace(/_/g, ' ')}
      </span>
    )},
    { key: 'created_at', header: 'Created', render: (val) => new Date(String(val)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
          {exporting ? 'Exporting...' : '📥 Export CSV'}
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Name or email..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.registration_status || ''} onChange={e => handleFilterChange('registration_status', e.target.value)}>
            <option value="">All</option>
            {REGISTRATION_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Program</label>
          <select value={filters.program_id || ''} onChange={e => handleFilterChange('program_id', e.target.value)}>
            <option value="">All</option>
            {programs.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Country</label>
          <input type="text" placeholder="Country code..." value={filters.country || ''} onChange={e => handleFilterChange('country', e.target.value)} />
        </div>
        <div className="filter-group">
          <label>From</label>
          <input type="date" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label>To</label>
          <input type="date" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>}
      <DataTable<StudentResponse>
        data={students}
        columns={columns}
        loading={loading}
        emptyMessage="No students found"
        onRowClick={row => navigate(`/admin/students/${row.id}`)}
      />
      <div className="pagination">
        <button disabled={filters.page === 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>
          Previous
        </button>
        <span>Page {filters.page} of {totalPages} ({total} total)</span>
        <button disabled={filters.page === totalPages || totalPages === 0} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>
          Next
        </button>
      </div>
    </div>
  );
}