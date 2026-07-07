import React, { useState, useEffect } from 'react';
import { get_enrollments, delete_enrollment, get_courses } from '../api-client';
import DataTable from '../components/DataTable';
import type { EnrollmentResponse, EnrollmentListParams, CourseResponse } from '../types';

export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EnrollmentListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_enrollments(filters);
      setEnrollments(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    try {
      const response = await get_courses();
      setCourses(response.items);
    } catch (err) {
      console.error('Failed to load courses:', err);
    }
  };

  const handleWithdraw = async (enrollment: EnrollmentResponse) => {
    if (!window.confirm(`Withdraw from ${enrollment.course_code}?`)) return;
    
    try {
      await delete_enrollment(enrollment.id);
      setEnrollments(enrollments.filter(e => e.id !== enrollment.id));
      setToast('Withdrawn from course successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const columns = [
    { key: 'student_name' as keyof EnrollmentResponse, header: 'Student' },
    { key: 'course_code' as keyof EnrollmentResponse, header: 'Course Code' },
    { key: 'course_title' as keyof EnrollmentResponse, header: 'Course Title' },
    { key: 'enrollment_date' as keyof EnrollmentResponse, header: 'Enrollment Date' },
    { key: 'semester' as keyof EnrollmentResponse, header: 'Semester' },
    { key: 'grade' as keyof EnrollmentResponse, header: 'Grade' },
    {
      key: 'id' as keyof EnrollmentResponse,
      header: 'Actions',
      render: (_: string, row: EnrollmentResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-danger" onClick={() => handleWithdraw(row)}>
            Withdraw
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollments</h1>
      </div>

      {error && <div className="error">{error}</div>}
      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Semester</label>
              <input
                type="text"
                className="form-input"
                value={filters.semester || ''}
                onChange={(e) => setFilters({ ...filters, semester: e.target.value })}
                placeholder="Filter by semester..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Course</label>
              <select
                className="form-select"
                value={filters.course_id || ''}
                onChange={(e) => setFilters({ ...filters, course_id: e.target.value || undefined })}
              >
                <option value="">All Courses</option>
                {courses.map(course => (
                  <option key={course.id} value={course.id}>
                    {course.code} - {course.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={enrollments}
            columns={columns}
            loading={loading}
            emptyMessage="No enrollments found"
          />
        </div>
      </div>
    </div>
  );
}