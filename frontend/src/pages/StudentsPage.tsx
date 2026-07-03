import { useState, useEffect } from 'react';
import { get_students } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { StudentResponse, StudentListParams } from '../types';
import { EXPERIENCE_LEVEL_OPTIONS } from '../types';

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 25, total_pages: 0 });

  const loadData = async (params: StudentListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_students(params);
      setStudents(response.students);
      setPagination({
        total: response.total,
        page: response.page,
        page_size: response.page_size,
        total_pages: response.total_pages
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof StudentListParams, value: string | number | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
  };

  const getBadgeColor = (level: string) => {
    switch (level) {
      case 'entry': return 'badge-blue';
      case 'mid': return 'badge-yellow';
      case 'senior': return 'badge-green';
      default: return 'badge-gray';
    }
  };

  const columns: Column<StudentResponse>[] = [
    {
      key: 'first_name',
      header: 'First Name'
    },
    {
      key: 'last_name',
      header: 'Last Name'
    },
    {
      key: 'university',
      header: 'University'
    },
    {
      key: 'graduation_year',
      header: 'Graduation Year'
    },
    {
      key: 'experience_level',
      header: 'Experience Level',
      render: (value: StudentResponse[keyof StudentResponse]) => value ? (
        <span className={`badge ${getBadgeColor(String(value))}`}>
          {String(value)}
        </span>
      ) : null
    },
    {
      key: 'location',
      header: 'Location'
    },
    {
      key: 'profile_completion',
      header: 'Profile Completion',
      render: (value: StudentResponse[keyof StudentResponse]) => (
        <div className="profile-completion">
          <div 
            className="profile-completion-bar" 
            style={{ width: `${Number(value)}%` }}
          />
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading students...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Browse and search student profiles</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search students..."
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Experience Level</label>
              <select
                className="select"
                value={filters.experience_level || ''}
                onChange={(e) => handleFilterChange('experience_level', e.target.value as any)}
              >
                <option value="">All Levels</option>
                {EXPERIENCE_LEVEL_OPTIONS.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Graduation Year</label>
              <input
                type="number"
                className="input"
                placeholder="2024"
                min="2020"
                value={filters.graduation_year || ''}
                onChange={(e) => handleFilterChange('graduation_year', Number(e.target.value) || undefined)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Skills</label>
              <input
                type="text"
                className="input"
                placeholder="JavaScript, React..."
                value={filters.skills || ''}
                onChange={(e) => handleFilterChange('skills', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="toast toast-error" style={{ position: 'static', margin: '0 0 1rem 0' }}>
          {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            Students ({pagination.total})
          </h2>
        </div>
        <div className="card-content">
          {students.length === 0 ? (
            <div className="empty-state">
              <p>No students found</p>
            </div>
          ) : (
            <DataTable data={students} columns={columns} />
          )}
        </div>
      </div>
    </div>
  );
}