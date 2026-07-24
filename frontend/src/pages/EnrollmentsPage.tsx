import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_enrollments, delete_enrollment, get_classes, get_users } from '../api-client';
import type { EnrollmentResponse, EnrollmentListParams, ClassResponse, UserResponse } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';

function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EnrollmentListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadEnrollments = async (params: EnrollmentListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_enrollments(params);
      setEnrollments(response.enrollments);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await get_users({ role: 'student' });
      setStudents(response.users);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadEnrollments(filters);
  }, [filters]);

  useEffect(() => {
    loadClasses();
    loadStudents();
  }, []);

  const handleDelete = async (enrollment: EnrollmentResponse) => {
    if (!window.confirm(`Remove enrollment for ${enrollment.student_name}?`)) return;
    try {
      await delete_enrollment(enrollment.id);
      setEnrollments(prev => prev.filter(e => e.id !== enrollment.id));
      setToast('Enrollment removed successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<EnrollmentResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'enrolled_at',
      header: 'Enrolled At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Remove
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollments</h1>
        <p className="page-subtitle">Manage student enrollments</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="select"
            value={filters.class_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, class_id: e.target.value || undefined }))}
          >
            <option value="">All Classes</option>
            {classes.map(classItem => (
              <option key={classItem.id} value={classItem.id}>
                {classItem.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select
            className="select"
            value={filters.student_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value || undefined }))}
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
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Statuses</option>
            {ENROLLMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading enrollments...</div>
      ) : (
        <DataTable data={enrollments} columns={columns} />
      )}

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default EnrollmentsPage;