import { useState, useEffect } from 'react';
import { get_enrollments } from '../api-client';
import type { EnrollmentResponse, EnrollmentListParams } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EnrollmentListParams>({});

  useEffect(() => {
    loadEnrollments();
  }, [filters]);

  const loadEnrollments = async () => {
    setLoading(true);
    try {
      const data = await get_enrollments(filters);
      setEnrollments(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field: keyof EnrollmentListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value || undefined
    }));
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'enrolled': return 'badge-blue';
      case 'completed': return 'badge-green';
      case 'dropped': return 'badge-gray';
      default: return 'badge-gray';
    }
  };

  const columns: Column<EnrollmentResponse>[] = [
    {
      key: 'student',
      header: 'Student',
      render: (value) => {
        const student = value as EnrollmentResponse['student'];
        return `${student.first_name} ${student.last_name}`;
      }
    },
    {
      key: 'course',
      header: 'Course',
      render: (value) => {
        const course = value as EnrollmentResponse['course'];
        return course.title;
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${getStatusBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'enrolled_at',
      header: 'Enrolled At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'completed_at',
      header: 'Completed At',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollments</h1>
        <p className="page-subtitle">View student course enrollments</p>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Student ID</label>
            <input 
              type="text"
              className="form-input"
              placeholder="Enter student ID..."
              value={filters.student_id || ''}
              onChange={(e) => handleFilterChange('student_id', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Course ID</label>
            <input 
              type="text"
              className="form-input"
              placeholder="Enter course ID..."
              value={filters.course_id || ''}
              onChange={(e) => handleFilterChange('course_id', e.target.value)}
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
              {ENROLLMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={enrollments}
        columns={columns}
        loading={loading}
        emptyMessage="No enrollments found."
      />

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}