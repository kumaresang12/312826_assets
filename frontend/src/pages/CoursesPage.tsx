import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_courses, create_enrollment } from '../api-client';
import { SEMESTER_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Course, CoursesResponse } from '../types';

interface CourseListParams {
  page?: number;
  page_size?: number;
  search?: string;
  department?: string;
  semester?: string;
}

export default function CoursesPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<CoursesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CourseListParams>({
    page: 1,
    page_size: 20
  });

  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id;

  useEffect(() => {
    loadCourses();
  }, [filters]);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const response = await get_courses(filters);
      setData(response);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (search: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search, page: 1 });
    }, 300));
  };

  const handleFilterChange = (key: keyof CourseListParams, value: string) => {
    setFilters({ ...filters, [key]: value || undefined, page: 1 });
  };

  const handleEnroll = async (courseId: string) => {
    if (!userId) {
      navigate('/login');
      return;
    }
    setEnrolling(courseId);
    try {
      await create_enrollment({ user_id: userId, course_id: courseId });
      setToast('Successfully enrolled in course!');
      loadCourses();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setEnrolling(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    setFilters({ ...filters, page: newPage });
  };

  const columns = [
    { key: 'course_code' as keyof Course, header: 'Course Code' },
    { key: 'title' as keyof Course, header: 'Title' },
    { key: 'department' as keyof Course, header: 'Department' },
    { key: 'credits' as keyof Course, header: 'Credits' },
    { key: 'instructor_name' as keyof Course, header: 'Instructor' },
    { key: 'semester' as keyof Course, header: 'Semester' },
    {
      key: 'current_enrollment' as keyof Course,
      header: 'Enrollment',
      render: (value: Course[keyof Course], row: Course) => 
        `${row.current_enrollment || 0}/${row.max_enrollment || 0}`
    },
    {
      key: 'id' as keyof Course,
      header: 'Actions',
      render: (value: Course[keyof Course], row: Course) => (
        <div className="table-actions">
          <button
            className="btn btn-primary btn-small"
            onClick={() => handleEnroll(String(row.id))}
            disabled={enrolling === String(row.id)}
          >
            {enrolling === String(row.id) ? 'Enrolling...' : 'Enroll'}
          </button>
        </div>
      )
    }
  ];

  const departmentOptions = [
    'Computer Science', 'Mathematics', 'Physics', 'Chemistry', 
    'Biology', 'English', 'History'
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Course Catalog</h2>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search courses..."
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={filters.department || ''}
              onChange={(e) => handleFilterChange('department', e.target.value)}
            >
              <option value="">All Departments</option>
              {departmentOptions.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="form-label">Semester</label>
            <select
              className="form-select"
              value={filters.semester || ''}
              onChange={(e) => handleFilterChange('semester', e.target.value)}
            >
              <option value="">All Semesters</option>
              {SEMESTER_OPTIONS.map(sem => (
                <option key={sem} value={sem}>
                  {sem.charAt(0).toUpperCase() + sem.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          data={data?.courses || []}
          columns={columns}
          loading={loading}
          emptyMessage="No courses found"
        />

        {data && (
          <div className="pagination">
            <button
              className="btn btn-secondary"
              onClick={() => handlePageChange(data.page - 1)}
              disabled={data.page <= 1}
            >
              Previous
            </button>
            <div className="pagination-info">
              Page {data.page} of {Math.ceil(data.total / data.page_size)} 
              ({data.total} total courses)
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => handlePageChange(data.page + 1)}
              disabled={data.page >= Math.ceil(data.total / data.page_size)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Successfully') ? '' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}