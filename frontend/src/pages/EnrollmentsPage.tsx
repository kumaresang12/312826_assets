import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_user_enrollments, delete_enrollment } from '../api-client';
import { STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { EnrollmentsResponse } from '../types';
import type { Enrollment, Course } from '../types';

interface EnrollmentListParams {
  user_id: string;
  status?: string[];
}

type EnrollmentWithCourse = Enrollment & { course?: Course };

export default function EnrollmentsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<EnrollmentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [dropping, setDropping] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EnrollmentListParams>({
    user_id: '',
    status: []
  });

  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id;

  useEffect(() => {
    if (!userId) {
      navigate('/login');
      return;
    }
    setFilters((prev: EnrollmentListParams) => ({ ...prev, user_id: userId }));
  }, [userId, navigate]);

  useEffect(() => {
    if (filters.user_id) {
      loadEnrollments();
    }
  }, [filters]);

  const loadEnrollments = async () => {
    setLoading(true);
    try {
      const response = await get_user_enrollments(filters);
      setData(response);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusFilter = (status: string, checked: boolean) => {
    const newStatuses = checked
      ? [...(filters.status || []), status]
      : (filters.status || []).filter((s: string) => s !== status);
    setFilters({ ...filters, status: newStatuses });
  };

  const handleDrop = async (enrollmentId: string) => {
    if (!window.confirm('Are you sure you want to drop this course?')) return;
    
    setDropping(enrollmentId);
    try {
      await delete_enrollment(enrollmentId);
      setToast('Course dropped successfully');
      loadEnrollments();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDropping(null);
    }
  };

  const columns = [
    {
      key: 'course' as keyof EnrollmentWithCourse,
      header: 'Course Code',
      render: (value: EnrollmentWithCourse[keyof EnrollmentWithCourse], row: EnrollmentWithCourse) =>
        row.course?.course_code || 'N/A'
    },
    {
      key: 'course' as keyof EnrollmentWithCourse,
      header: 'Course Title',
      render: (value: EnrollmentWithCourse[keyof EnrollmentWithCourse], row: EnrollmentWithCourse) =>
        row.course?.title || 'N/A'
    },
    {
      key: 'status' as keyof EnrollmentWithCourse,
      header: 'Status',
      render: (value: EnrollmentWithCourse[keyof EnrollmentWithCourse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      )
    },
    {
      key: 'enrolled_at' as keyof EnrollmentWithCourse,
      header: 'Enrolled At',
      render: (value: EnrollmentWithCourse[keyof EnrollmentWithCourse]) =>
        new Date(String(value)).toLocaleDateString()
    },
    { key: 'grade' as keyof EnrollmentWithCourse, header: 'Grade' },
    {
      key: 'id' as keyof EnrollmentWithCourse,
      header: 'Actions',
      render: (value: EnrollmentWithCourse[keyof EnrollmentWithCourse], row: EnrollmentWithCourse) => (
        <div className="table-actions">
          {row.status === 'enrolled' && (
            <button
              className="btn btn-error btn-small"
              onClick={() => handleDrop(String(row.id))}
              disabled={dropping === String(row.id)}
            >
              {dropping === String(row.id) ? 'Dropping...' : 'Drop Course'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Courses</h2>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="form-label">Status Filter</label>
            <div className="checkbox-list">
              {STATUS_OPTIONS.map(status => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={(filters.status || []).includes(status)}
                    onChange={(e) => handleStatusFilter(status, e.target.checked)}
                  />
                  <label>{status.charAt(0).toUpperCase() + status.slice(1)}</label>
                </div>
              ))}
            </div>
          </div>

          <button className="btn btn-secondary" onClick={loadEnrollments}>
            Refresh
          </button>
        </div>

        <DataTable
          data={data?.enrollments || []}
          columns={columns}
          loading={loading}
          emptyMessage="No enrollments yet. Browse the course catalog to enroll in courses."
        />
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}