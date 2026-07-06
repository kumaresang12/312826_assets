import React, { useState, useEffect } from 'react';
import { get_checkins, get_students } from '../api-client';
import { CHECKIN_STATUS_OPTIONS } from '../types';
import type { CheckinResponse, CheckinListParams, StudentResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CheckinsPage() {
  const [checkins, setCheckins] = useState<CheckinResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [filters, setFilters] = useState<CheckinListParams>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [checkinsData, studentsData] = await Promise.all([
        get_checkins(filters),
        get_students({ page_size: 1000 })
      ]);
      setCheckins(checkinsData.data);
      setStudents(studentsData.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const exportToCSV = () => {
    const headers = ['Student Name', 'Check-in Time', 'Check-out Time', 'Duration (minutes)', 'Location', 'Status'];
    const csvData = checkins.map(checkin => [
      checkin.student_name,
      checkin.checkin_time,
      checkin.checkout_time || '',
      checkin.duration_minutes || '',
      checkin.location || '',
      checkin.status
    ]);
    
    const csvContent = [headers, ...csvData]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'checkins.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: Column<CheckinResponse>[] = [
    { key: 'student_name', header: 'Student Name' },
    {
      key: 'checkin_time',
      header: 'Check-in Time',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'checkout_time',
      header: 'Check-out Time',
      render: (value) => value ? new Date(String(value)).toLocaleString() : '-'
    },
    {
      key: 'duration_minutes',
      header: 'Duration (minutes)',
      render: (value) => value ? String(value) : '-'
    },
    {
      key: 'location',
      header: 'Location',
      render: (value) => value || '-'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${String(value).replace('_', '-')}`}>
          {String(value)}
        </span>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Records</h1>
        <p className="page-subtitle">View and filter check-in history</p>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <label className="form-label">Student</label>
          <select
            className="form-select"
            value={filters.student_id || ''}
            onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined })}
          >
            <option value="">All Students</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All</option>
            {CHECKIN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div></div>
        <button className="btn btn-secondary" onClick={exportToCSV}>
          Export CSV
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading check-ins...</div>
      ) : error ? (
        <div className="card"><p>Error: {error}</p></div>
      ) : (
        <DataTable data={checkins} columns={columns} />
      )}
    </div>
  );
}