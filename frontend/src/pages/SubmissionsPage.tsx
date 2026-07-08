import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_submissions } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { SubmissionListItem, SubmissionsListParams, Status } from '../types';
import { STATUS_OPTIONS } from '../types';

export default function SubmissionsPage() {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState<SubmissionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<SubmissionsListParams>({
    page: 1,
    page_size: 25,
    sort_by: 'submission_date',
    order: 'desc'
  });

  useEffect(() => {
    loadSubmissions();
  }, [filters]);

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      const response = await get_submissions(filters);
      setSubmissions(response.submissions);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = (key: keyof SubmissionsListParams, value: string | number | undefined) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? Number(value) : 1
    }));
  };

  const getStatusClassName = (status: Status) => {
    return `status-pill status-${status}`;
  };

  const columns: Column<SubmissionListItem>[] = [
    { key: 'student_name', header: 'Student Name' },
    { key: 'student_email', header: 'Email' },
    { 
      key: 'submission_date', 
      header: 'Submission Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={getStatusClassName(value as Status)}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'documents_count', header: 'Documents' },
    { key: 'reviewed_by', header: 'Reviewed By' },
    { 
      key: 'reviewed_at', 
      header: 'Reviewed At',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <button
          className="btn btn-secondary"
          onClick={() => navigate(`/admin/submissions/${value}`)}
          style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
        >
          View Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Submissions</h1>
        <p className="page-subtitle">Review and manage student applications</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => updateFilter('status', e.target.value as Status || undefined)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ').toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="form-label">From Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => updateFilter('date_from', e.target.value || undefined)}
          />
        </div>

        <div className="filter-group">
          <label className="form-label">To Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => updateFilter('date_to', e.target.value || undefined)}
          />
        </div>

        <div className="filter-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Name or email..."
            value={filters.search || ''}
            onChange={(e) => updateFilter('search', e.target.value || undefined)}
          />
        </div>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Loading submissions...</p>
        </div>
      )}

      {error && (
        <div style={{ color: 'var(--error)', padding: '1rem', textAlign: 'center' }}>
          Error loading submissions: {error}
        </div>
      )}

      {!loading && !error && (
        <DataTable data={submissions} columns={columns} />
      )}
    </div>
  );
}