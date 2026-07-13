import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_students_for_review, get_institutions } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { StudentsListParams, StudentResponse, Institution } from '../types';

export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentsListParams>({
    status: searchParams.get('status') as any || undefined,
    institution: searchParams.get('institution') || undefined,
    search: searchParams.get('search') || undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });

  useEffect(() => {
    const loadInstitutions = async () => {
      try {
        const data = await get_institutions();
        setInstitutions(data);
      } catch (err) {
        console.error('Failed to load institutions:', err);
      }
    };

    loadInstitutions();
  }, []);

  useEffect(() => {
    const loadStudents = async () => {
      try {
        setLoading(true);
        const response = await get_students_for_review(filters);
        setStudents(response.data);
        setError(null);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadStudents();
  }, [filters]);

  const handleFilterChange = (key: keyof StudentsListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '') {
        params.set(k, String(v));
      }
    });
    setSearchParams(params);
  };

  const handleRowClick = (student: StudentResponse) => {
    navigate(`/admin/students/${student.id}`);
  };

  const renderStatus = (status: string) => {
    return (
      <span className={`status-badge status-${status}`}>
        {status}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'full_name', header: 'Full Name' },
    { key: 'email', header: 'Email' },
    { key: 'institution', header: 'Institution' },
    { key: 'student_id', header: 'Student ID' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value: StudentResponse[keyof StudentResponse]) => renderStatus(String(value))
    },
    { 
      key: 'created_at', 
      header: 'Created At',
      render: (value: StudentResponse[keyof StudentResponse]) => formatDate(String(value))
    }
  ];

  if (error) {
    return (
      <div className="card">
        <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Review Queue</h1>
        <p className="page-description">Review and manage student applications</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="form-select"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Institution</label>
          <select
            value={filters.institution || ''}
            onChange={(e) => handleFilterChange('institution', e.target.value)}
            className="form-select"
          >
            <option value="">All Institutions</option>
            {institutions.map(inst => (
              <option key={inst.code} value={inst.name}>
                {inst.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="form-input"
            placeholder="Search by name or email..."
          />
        </div>

        <div className="form-group">
          <label className="form-label">&nbsp;</label>
          <button
            onClick={() => window.location.reload()}
            className="btn btn-secondary"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        ) : (
          <DataTable
            data={students}
            columns={columns}
            onRowClick={handleRowClick}
          />
        )}
      </div>
    </div>
  );
}