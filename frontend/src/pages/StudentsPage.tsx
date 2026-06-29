import React, { useState, useEffect } from 'react';
import { get_classes } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, ClassListParams } from '../types';

export default function StudentsPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClassListParams>({});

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
    { key: 'student_count', header: 'Total Students' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">All Students</h1>
        <p className="page-subtitle">Overview of students across all classes</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Search Classes</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by class name..."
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