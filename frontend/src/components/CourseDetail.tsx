import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Clock,
  Users,
  BarChart2,
  Calendar,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  FileText,
  HelpCircle,
  Check,
  BookOpen,
  Share2,
} from 'lucide-react';
import {
  getCourseDetail,
  getCourseProgress,
  enrollInCourse,
  unenrollFromCourse,
  markLessonComplete,
  getCourseEnrollees,
} from '../api-client';
import type { 
  CourseDetail, 
  CourseWithProgress, 
  EnrolleeInfo,
  UserRole,
  LessonType,
} from '../types';

interface CourseDetailPageProps {
  userRole: UserRole;
}

export default function CourseDetailPage({ userRole }: CourseDetailPageProps) {
  const { courseId } = useParams<{ courseId: string }>();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [courseProgress, setCourseProgress] = useState<CourseWithProgress | null>(null);
  const [enrollees, setEnrollees] = useState<EnrolleeInfo[]>([]);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [activeTab, setActiveTab] = useState<'curriculum' | 'enrollees'>('curriculum');

  useEffect(() => {
    const fetchData = async () => {
      if (!courseId) return;
      setLoading(true);
      try {
        const courseData = await getCourseDetail(courseId);
        setCourse(courseData);

        if (courseData.is_enrolled) {
          const progressData = await getCourseProgress(courseId);
          setCourseProgress(progressData);
          // Expand all modules by default when enrolled
          setExpandedModules(new Set(progressData.modules.map(m => m.id)));
        }

        if (userRole === 'manager' || userRole === 'hr_admin') {
          const enrolleesData = await getCourseEnrollees(courseId);
          setEnrollees(enrolleesData);
        }
      } catch (error) {
        console.error('Failed to fetch course:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [courseId, userRole]);

  const handleEnroll = async () => {
    if (!courseId) return;
    setEnrolling(true);
    try {
      await enrollInCourse(courseId);
      const progressData = await getCourseProgress(courseId);
      setCourseProgress(progressData);
      setCourse(prev => prev ? { ...prev, is_enrolled: true, enrolled_count: prev.enrolled_count + 1 } : null);
      setExpandedModules(new Set(progressData.modules.map(m => m.id)));
    } catch (error) {
      console.error('Failed to enroll:', error);
    } finally {
      setEnrolling(false);
    }
  };

  const handleUnenroll = async () => {
    if (!courseId || !window.confirm('Are you sure you want to unenroll from this course?')) return;
    setEnrolling(true);
    try {
      await unenrollFromCourse(courseId);
      setCourse(prev => prev ? { ...prev, is_enrolled: false, enrolled_count: prev.enrolled_count - 1 } : null);
      setCourseProgress(null);
    } catch (error) {
      console.error('Failed to unenroll:', error);
    } finally {
      setEnrolling(false);
    }
  };

  const handleMarkComplete = async (lessonId: string) => {
    if (!courseId || !courseProgress) return;
    try {
      const result = await markLessonComplete(courseId, lessonId);
      // Update local state
      setCourseProgress(prev => {
        if (!prev) return null;
        return {
          ...prev,
          progress_percent: result.course_progress_percent,
          modules: prev.modules.map(m => ({
            ...m,
            lessons: m.lessons.map(l => 
              l.id === lessonId ? { ...l, is_completed: true, completed_at: result.completed_at } : l
            ),
            completed_count: m.lessons.filter(l => l.id === lessonId || l.is_completed).length,
          })),
          completed_lessons: prev.completed_lessons + 1,
        };
      });
    } catch (error) {
      console.error('Failed to mark lesson complete:', error);
    }
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins} minutes`;
    if (mins === 0) return `${hours} hours`;
    return `${hours}h ${mins}m`;
  };

  const getLessonIcon = (type: LessonType) => {
    switch (type) {
      case 'video': return <PlayCircle size={16} />;
      case 'document': return <FileText size={16} />;
      case 'quiz': return <HelpCircle size={16} />;
      default: return <FileText size={16} />;
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <span className="loading-text">Loading course...</span>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <BookOpen size={48} className="empty-state-icon" />
          <h3 className="empty-state-title">Course not found</h3>
          <p className="empty-state-description">The course you're looking for doesn't exist.</p>
          <Link to="/courses" className="btn btn-primary">Browse Courses</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Banner */}
      <div className="course-banner" style={{ 
        background: `linear-gradient(135deg, ${course.category_color}cc, ${course.category_color})` 
      }}>
        <div className="course-banner-content">
          <span className="course-banner-category">{course.category_name}</span>
          <h1 className="course-banner-title">{course.title}</h1>
          <p className="course-banner-instructor">Instructor: {course.instructor_name}</p>
        </div>
      </div>

      <div className="course-detail-grid">
        {/* Main Content */}
        <div className="course-detail-main">
          {/* Description */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">About This Course</h2>
            </div>
            <div className="card-body">
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7' }}>{course.description}</p>
              
              {course.learning_objectives.length > 0 && (
                <div style={{ marginTop: '24px' }}>
                  <h4 style={{ marginBottom: '12px' }}>What You'll Learn</h4>
                  <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)' }}>
                    {course.learning_objectives.map((obj, i) => (
                      <li key={i} style={{ marginBottom: '8px' }}>{obj}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Tabs for Curriculum / Enrollees */}
          {(userRole === 'manager' || userRole === 'hr_admin') && (
            <div className="tabs">
              <button
                className={`tab ${activeTab === 'curriculum' ? 'active' : ''}`}
                onClick={() => setActiveTab('curriculum')}
              >
                Curriculum
              </button>
              <button
                className={`tab ${activeTab === 'enrollees' ? 'active' : ''}`}
                onClick={() => setActiveTab('enrollees')}
              >
                Enrolled Employees ({enrollees.length})
              </button>
            </div>
          )}

          {/* Curriculum */}
          {activeTab === 'curriculum' && courseProgress && (
            <div>
              {courseProgress.modules.map((module) => (
                <div key={module.id} className="curriculum-module">
                  <div 
                    className="curriculum-module-header"
                    onClick={() => toggleModule(module.id)}
                  >
                    <div className="curriculum-module-title">
                      {expandedModules.has(module.id) ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      {module.title}
                    </div>
                    <span className="curriculum-module-progress">
                      {module.completed_count} / {module.total_count} completed
                    </span>
                  </div>
                  {expandedModules.has(module.id) && (
                    <div className="curriculum-lessons">
                      {module.lessons.map((lesson) => (
                        <div key={lesson.id} className="curriculum-lesson">
                          <div 
                            className={`lesson-checkbox ${lesson.is_completed ? 'completed' : ''}`}
                            onClick={() => !lesson.is_completed && handleMarkComplete(lesson.id)}
                          >
                            {lesson.is_completed && <Check size={14} />}
                          </div>
                          <div className="lesson-icon">
                            {getLessonIcon(lesson.type)}
                          </div>
                          <div className="lesson-info">
                            <div className="lesson-title">{lesson.title}</div>
                            <div className="lesson-duration">{lesson.duration_minutes} min</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Not enrolled - show basic curriculum structure */}
          {activeTab === 'curriculum' && !courseProgress && (
            <div className="card">
              <div className="card-body text-center" style={{ padding: '48px' }}>
                <BookOpen size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
                <h3 style={{ marginBottom: '8px' }}>Enroll to view curriculum</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                  Enroll in this course to access the full curriculum and track your progress.
                </p>
                <button className="btn btn-primary" onClick={handleEnroll} disabled={enrolling}>
                  {enrolling ? 'Enrolling...' : 'Enroll Now'}
                </button>
              </div>
            </div>
          )}

          {/* Enrollees Table */}
          {activeTab === 'enrollees' && (
            <div className="card">
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Enrolled</th>
                      <th>Progress</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrollees.map((enrollee) => (
                      <tr key={enrollee.id}>
                        <td>
                          <div>
                            <div style={{ fontWeight: 500 }}>{enrollee.user_name}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{enrollee.user_email}</div>
                          </div>
                        </td>
                        <td>{enrollee.department_name}</td>
                        <td>{new Date(enrollee.enrolled_at).toLocaleDateString()}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div className="progress-bar" style={{ width: '100px' }}>
                              <div 
                                className={`progress-bar-fill ${enrollee.progress_percent === 100 ? 'success' : ''}`}
                                style={{ width: `${enrollee.progress_percent}%` }}
                              />
                            </div>
                            <span style={{ fontSize: '12px' }}>{enrollee.progress_percent}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${
                            enrollee.status === 'completed' ? 'badge-success' :
                            enrollee.status === 'overdue' ? 'badge-error' :
                            enrollee.status === 'in_progress' ? 'badge-primary' :
                            'badge-gray'
                          }`}>
                            {enrollee.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {enrollees.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                          No one has enrolled in this course yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="course-detail-sidebar">
          <div className="course-info-card">
            {/* Progress (if enrolled) */}
            {courseProgress && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Your Progress</span>
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>{courseProgress.progress_percent}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className={`progress-bar-fill ${courseProgress.progress_percent === 100 ? 'success' : ''}`}
                    style={{ width: `${courseProgress.progress_percent}%` }}
                  />
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
                  {courseProgress.completed_lessons} of {courseProgress.total_lessons} lessons completed
                </p>
              </div>
            )}

            <div className="course-info-item">
              <Clock size={18} className="course-info-icon" />
              <span className="course-info-label">Duration</span>
              <span className="course-info-value">{formatDuration(course.duration_minutes)}</span>
            </div>
            <div className="course-info-item">
              <BarChart2 size={18} className="course-info-icon" />
              <span className="course-info-label">Level</span>
              <span className={`difficulty-badge ${course.difficulty}`}>
                {course.difficulty.charAt(0).toUpperCase() + course.difficulty.slice(1)}
              </span>
            </div>
            <div className="course-info-item">
              <Users size={18} className="course-info-icon" />
              <span className="course-info-label">Enrolled</span>
              <span className="course-info-value">{course.enrolled_count} students</span>
            </div>
            <div className="course-info-item">
              <Calendar size={18} className="course-info-icon" />
              <span className="course-info-label">Updated</span>
              <span className="course-info-value">
                {new Date(course.updated_at).toLocaleDateString()}
              </span>
            </div>

            <div className="course-actions">
              {course.is_enrolled ? (
                <>
                  {courseProgress && courseProgress.progress_percent < 100 && (
                    <button className="btn btn-primary btn-lg">Continue Learning</button>
                  )}
                  {courseProgress && courseProgress.progress_percent === 100 && (
                    <button className="btn btn-success btn-lg" disabled>
                      <Check size={18} /> Completed
                    </button>
                  )}
                  <button 
                    className="btn btn-outline"
                    onClick={handleUnenroll}
                    disabled={enrolling}
                  >
                    Unenroll
                  </button>
                </>
              ) : (
                <button 
                  className="btn btn-primary btn-lg"
                  onClick={handleEnroll}
                  disabled={enrolling}
                >
                  {enrolling ? 'Enrolling...' : 'Enroll Now'}
                </button>
              )}
              <button className="btn btn-outline">
                <Share2 size={16} /> Share
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
