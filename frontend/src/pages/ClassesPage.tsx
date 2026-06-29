import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_classes } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, ClassListParams } from '../types';

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClassListParams>({});
  const navigate = useNavigate();

  const loadClasses = async (params: ClassListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_classes(params);
      setClasses(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses(filters);
  }, [filters]);

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Class Name' },
    { key: 'grade', header: 'Grade' },
    { key: 'section', header: 'Section' },
    { key: 'subject', header: 'Subject' },
    { key: 'student_count', header: 'Students' },
    {
      key: 'attendance_marked_today',
      header: 'Today\'s Attendance',
      render: (value) => (
        <span className={`pill ${value ? 'pill-present' : 'pill-not-marked'}`}>
          {value ? 'Marked' : 'Pending'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/classes/${row.id}/roster`)}
          >
            View Roster
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => navigate(`/attendance/records?class_id=${row.id}`)}
          >
            Mark Attendance
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Classes</h1>
        <p className="page-subtitle">Manage your assigned classes and attendance</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search classes..."
            onChange={(e) => {
              const search = e.target.value;
              setFilters(prev => ({ ...prev, search }));
            }}
          />
        </div>
      </div>

      {error && (
        <div className="toast toast-error">
          Error: {error}
        </div>
      )}

      <DataTable
        data={classes}
        columns={columns}
        loading={loading}
        emptyMessage="No classes found"
      />
    </div>
  );
}