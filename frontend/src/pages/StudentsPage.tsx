import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_students, update_student_status } from '../api-client'
import type { StudentListItem, StudentListParams } from '../types'
import { STATUS_OPTIONS, EDUCATION_LEVEL_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentListItem[]>([]);
  const [filters, setFilters] = useState<StudentListParams>({
    page: 1,
    page_size: 20
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    page_size: 20,
    pages: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  useEffect(() => {
    loadStudents();
  }, [filters]);

  const loadStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await get_students(filters);
      setStudents(data.students);
      setPagination(data.pagination);
      
      const uniqueCountries = [...new Set(data.students.map(s => s.country).filter(Boolean))];
      setCountries(uniqueCountries);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (studentId: string, newStatus: string) => {
    setUpdatingStatus(studentId);
    try {
      await update_student_status(studentId, { status: newStatus });
      setToast('Student status updated successfully');
      await loadStudents();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleFilterChange = (field: keyof StudentListParams, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value,
      page: field === 'page' ? Number(value) : 1
    }));
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const formatEducationLevel = (level: string) => {
    return level.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const columns: Column<StudentListItem>[] = [
    {
      key: 'full_name',
      header: 'Student',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="avatar">
            {getInitials(row.full_name)}
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>{row.full_name}</div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              {row.email}
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'country',
      header: 'Country'
    },
    {
      key: 'education_level',
      header: 'Education',
      render: (value) => formatEducationLevel(String(value))
    },
    {
      key: 'completion_percentage',
      header: 'Progress',
      render: (value) => (
        <div>
          <div style={{ marginBottom: '0.25rem', fontSize: '0.875rem' }}>
            {value}%
          </div>
          <div className="progress-bar" style={{ height: '4px' }}>
            <div
              className="progress-fill"
              style={{ width: `${value}%` }}
            />
          </div>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value)}
          disabled={updatingStatus === row.id}
          style={{ border: 'none', background: 'transparent' }}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      )
    },
    {
      key: 'last_login',
      header: 'Last Login',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'created_at',
      header: 'Registered',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student registrations and profiles</p>
      </div>

      {error && (
        <div className="toast toast-error mb-4">
          {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success mb-4">
          {toast}
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or email..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Country</label>
          <select
            className="form-select"
            value={filters.country || ''}
            onChange={(e) => handleFilterChange('country', e.target.value)}
          >
            <option value="">All Countries</option>
            {countries.map(country => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Education Level</label>
          <select
            className="form-select"
            value={filters.education_level || ''}
            onChange={(e) => handleFilterChange('education_level', e.target.value)}
          >
            <option value="">All Levels</option>
            {EDUCATION_LEVEL_OPTIONS.map(level => (
              <option key={level} value={level}>
                {formatEducationLevel(level)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center' }}>
              <div className="spinner" style={{ margin: '0 auto' }} />
            </div>
          ) : (
            <DataTable data={students} columns={columns} />
          )}
        </div>
      </div>

      {pagination.pages > 1 && (
        <div className="pagination">
          <button
            onClick={() => handleFilterChange('page', Math.max(1, pagination.page - 1))}
            disabled={pagination.page === 1}
          >
            Previous
          </button>
          
          {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
            const page = Math.max(1, Math.min(pagination.pages - 4, pagination.page - 2)) + i;
            return (
              <button
                key={page}
                onClick={() => handleFilterChange('page', page)}
                className={page === pagination.page ? 'active' : ''}
              >
                {page}
              </button>
            );
          })}
          
          <button
            onClick={() => handleFilterChange('page', Math.min(pagination.pages, pagination.page + 1))}
            disabled={pagination.page === pagination.pages}
          >
            Next
          </button>
        </div>
      )}

      <div style={{ marginTop: '1rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
        Showing {students.length} of {pagination.total} students
      </div>
    </div>
  )
}