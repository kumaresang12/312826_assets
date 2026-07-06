import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_courses, get_course } from '../api-client';
import type { CourseResponse, CourseListParams } from '../types';
import { COURSE_CATEGORY_OPTIONS, COURSE_LEVEL_OPTIONS, COURSE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CoursesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<CourseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CourseListParams>({});

  useEffect(() => {
    if (id) {
      loadCourseDetail(id);
    } else {
      loadCourses();
    }
  }, [id, filters]);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const data = await get_courses(filters);
      setCourses(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCourseDetail = async (courseId: string) => {
    setLoading(true);
    try {
      const course = await get_course(courseId);
      setSelectedCourse(course);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToCourses = () => {
    navigate('/courses');
    setSelectedCourse(null);
  };

  const handleViewDetails = (course: CourseResponse) => {
    navigate(`/courses/${course.id}`);
  };

  const handleFilterChange = (field: keyof CourseListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value || undefined
    }));
  };

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'technology': return 'badge-purple';
      case 'business': return 'badge-blue';
      case 'design': return 'badge-pink';
      case 'marketing': return 'badge-green';
      default: return 'badge-gray';
    }
  };

  const getLevelBadgeClass = (level: string) => {
    switch (level) {
      case 'beginner': return 'badge-green';
      case 'intermediate': return 'badge-orange';
      case 'advanced': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'active': return 'badge-green';
      case 'upcoming': return 'badge-blue';
      case 'archived': return 'badge-gray';
      default: return 'badge-gray';
    }
  };

  if (selectedCourse) {
    return (
      <div>
        <div className="page-header">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="page-title">{selectedCourse.title}</h1>
              <p className="page-subtitle">Course Details</p>
            </div>
            <button className="btn btn-outline" onClick={handleBackToCourses}>
              ← Back to Courses
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-content">
            <div className="grid gap-4">
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p>{selectedCourse.description}</p>
              </div>

              <div className="flex gap-2">
                <span className={`badge ${getCategoryBadgeClass(selectedCourse.category)}`}>
                  {selectedCourse.category}
                </span>
                <span className={`badge ${getLevelBadgeClass(selectedCourse.level)}`}>
                  {selectedCourse.level}
                </span>
                <span className={`badge ${getStatusBadgeClass(selectedCourse.status)}`}>
                  {selectedCourse.status}
                </span>
              </div>

              <div className="grid grid-2 gap-4">
                <div>
                  <h4 className="font-medium">Duration</h4>
                  <p>{selectedCourse.duration_weeks} weeks</p>
                </div>
                <div>
                  <h4 className="font-medium">Price</h4>
                  <p>${selectedCourse.price}</p>
                </div>
                <div>
                  <h4 className="font-medium">Start Date</h4>
                  <p>{new Date(selectedCourse.start_date).toLocaleDateString()}</p>
                </div>
                {selectedCourse.end_date && (
                  <div>
                    <h4 className="font-medium">End Date</h4>
                    <p>{new Date(selectedCourse.end_date).toLocaleDateString()}</p>
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-medium mb-2">Enrollment</h4>
                <div className="enrollment-progress">
                  <div className="enrollment-text">
                    {selectedCourse.enrolled_count} of {selectedCourse.max_students} students enrolled
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${(selectedCourse.enrolled_count / selectedCourse.max_students) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-2 gap-4">
                <div>
                  <h4 className="font-medium">Created</h4>
                  <p>{new Date(selectedCourse.created_at).toLocaleDateString()}</p>
                </div>
                <div>
                  <h4 className="font-medium">Last Updated</h4>
                  <p>{new Date(selectedCourse.updated_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const columns: Column<CourseResponse>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (value) => <strong>{String(value)}</strong>
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className={`badge ${getCategoryBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'level',
      header: 'Level',
      render: (value) => (
        <span className={`badge ${getLevelBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'duration_weeks',
      header: 'Duration',
      render: (value) => `${value} weeks`
    },
    {
      key: 'enrolled_count',
      header: 'Enrollment',
      render: (value, row) => (
        <div>
          <div className="text-sm">{value}/{row.max_students}</div>
          <div className="progress-bar mt-1" style={{ height: '4px' }}>
            <div 
              className="progress-fill" 
              style={{ width: `${(Number(value) / row.max_students) * 100}%` }}
            />
          </div>
        </div>
      )
    },
    {
      key: 'price',
      header: 'Price',
      render: (value) => `$${value}`
    },
    {
      key: 'start_date',
      header: 'Start Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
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
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <button 
          className="btn btn-outline btn-sm"
          onClick={() => handleViewDetails(row)}
        >
          View Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <p className="page-subtitle">Browse and explore available courses</p>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Category</label>
            <select 
              className="form-select"
              value={filters.category || ''}
              onChange={(e) => handleFilterChange('category', e.target.value)}
            >
              <option value="">All Categories</option>
              {COURSE_CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Level</label>
            <select 
              className="form-select"
              value={filters.level || ''}
              onChange={(e) => handleFilterChange('level', e.target.value)}
            >
              <option value="">All Levels</option>
              {COURSE_LEVEL_OPTIONS.map(level => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select 
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {COURSE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={courses}
        columns={columns}
        loading={loading}
        emptyMessage="No courses found."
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