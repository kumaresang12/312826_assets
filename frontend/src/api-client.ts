import type {
  ActivityLog,
  ApiResponse,
  Assignment,
  AssignmentBulkResponse,
  AssignmentCreate,
  AssignmentFilters,
  AuthToken,
  CategoryCreate,
  CategoryUpdate,
  CategoryWithCount,
  Certification,
  CertificationFilters,
  CourseDetail,
  CourseFilters,
  CourseSummary,
  CourseWithCurriculum,
  CourseWithProgress,
  CourseStatusUpdate,
  Department,
  DepartmentCompletion,
  Employee,
  EnrolleeInfo,
  EnrollmentWithCourse,
  InstructorCreate,
  InstructorUpdate,
  InstructorWithCourseCount,
  KPIMetrics,
  LessonCompleteResponse,
  MandatoryCourse,
  MandatoryCourseCreate,
  MandatoryCoursesConfig,
  MyLearningFilters,
  PendingCourse,
  ReminderSettings,
  ReminderSettingsUpdate,
  UpcomingDeadline,
  User,
  UserLogin,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.detail || error.message || 'Request failed');
  }

  return response.json();
}

// Auth
export async function login(data: UserLogin): Promise<AuthToken> {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function logout(): Promise<void> {
  return request('/api/auth/logout', { method: 'POST' });
}

export async function getCurrentUser(): Promise<User> {
  return request('/api/auth/me');
}

// Dashboard
export async function getDashboardKPIs(): Promise<KPIMetrics> {
  return request('/api/dashboard/kpis');
}

export async function getRecentActivity(limit = 10): Promise<ActivityLog[]> {
  return request(`/api/dashboard/activity?limit=${limit}`);
}

export async function getPendingCourses(limit = 5): Promise<PendingCourse[]> {
  return request(`/api/dashboard/pending-courses?limit=${limit}`);
}

export async function getCompletionByDepartment(): Promise<DepartmentCompletion[]> {
  return request('/api/dashboard/completion-by-dept');
}

export async function getUpcomingDeadlines(limit = 10): Promise<UpcomingDeadline[]> {
  return request(`/api/dashboard/upcoming-deadlines?limit=${limit}`);
}

// Courses
export async function getCourses(filters: CourseFilters = {}): Promise<ApiResponse<CourseSummary[]>> {
  const params = new URLSearchParams();
  if (filters.search) params.append('search', filters.search);
  if (filters.category_id) params.append('category_id', filters.category_id);
  if (filters.duration_range) params.append('duration_range', filters.duration_range);
  if (filters.difficulty) params.append('difficulty', filters.difficulty);
  if (filters.status) params.append('status', filters.status);
  if (filters.page) params.append('page', String(filters.page));
  if (filters.per_page) params.append('per_page', String(filters.per_page));

  return request(`/api/courses?${params.toString()}`);
}

export async function getCourseDetail(courseId: string): Promise<CourseDetail> {
  return request(`/api/courses/${courseId}`);
}

export async function getCourseCurriculum(courseId: string): Promise<CourseWithCurriculum> {
  return request(`/api/courses/${courseId}/curriculum`);
}

export async function getCourseProgress(courseId: string): Promise<CourseWithProgress> {
  return request(`/api/courses/${courseId}/progress`);
}

export async function enrollInCourse(courseId: string): Promise<{ success: boolean; enrollment_id: string }> {
  return request(`/api/courses/${courseId}/enroll`, { method: 'POST' });
}

export async function unenrollFromCourse(courseId: string): Promise<{ success: boolean }> {
  return request(`/api/courses/${courseId}/enroll`, { method: 'DELETE' });
}

export async function markLessonComplete(
  courseId: string,
  lessonId: string
): Promise<LessonCompleteResponse> {
  return request(`/api/courses/${courseId}/lessons/${lessonId}/complete`, { method: 'PUT' });
}

export async function getCourseEnrollees(courseId: string): Promise<EnrolleeInfo[]> {
  return request(`/api/courses/${courseId}/enrollees`);
}

export async function updateCourseStatus(
  courseId: string,
  data: CourseStatusUpdate
): Promise<CourseSummary> {
  return request(`/api/courses/${courseId}/status`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// My Learning
export async function getMyLearning(
  filters: MyLearningFilters = {}
): Promise<ApiResponse<EnrollmentWithCourse[]>> {
  const params = new URLSearchParams();
  if (filters.status) params.append('status', filters.status);
  if (filters.page) params.append('page', String(filters.page));
  if (filters.per_page) params.append('per_page', String(filters.per_page));

  return request(`/api/my-learning?${params.toString()}`);
}

// Assignments
export async function getAssignments(
  filters: AssignmentFilters = {}
): Promise<ApiResponse<Assignment[]>> {
  const params = new URLSearchParams();
  if (filters.search) params.append('search', filters.search);
  if (filters.course_id) params.append('course_id', filters.course_id);
  if (filters.status) params.append('status', filters.status);
  if (filters.page) params.append('page', String(filters.page));
  if (filters.per_page) params.append('per_page', String(filters.per_page));

  return request(`/api/assignments?${params.toString()}`);
}

export async function createAssignment(data: AssignmentCreate): Promise<AssignmentBulkResponse> {
  return request('/api/assignments', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function revokeAssignment(assignmentId: string): Promise<{ success: boolean }> {
  return request(`/api/assignments/${assignmentId}`, { method: 'DELETE' });
}

// Employees
export async function getEmployees(search?: string, departmentId?: string): Promise<Employee[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (departmentId) params.append('department_id', departmentId);

  return request(`/api/employees?${params.toString()}`);
}

// Departments
export async function getDepartments(): Promise<Department[]> {
  return request('/api/departments');
}

// Certifications
export async function getCertifications(
  filters: CertificationFilters = {}
): Promise<ApiResponse<Certification[]>> {
  const params = new URLSearchParams();
  if (filters.course_id) params.append('course_id', filters.course_id);
  if (filters.department_id) params.append('department_id', filters.department_id);
  if (filters.status) params.append('status', filters.status);
  if (filters.page) params.append('page', String(filters.page));
  if (filters.per_page) params.append('per_page', String(filters.per_page));

  return request(`/api/certifications?${params.toString()}`);
}

export async function getCertification(certId: string): Promise<Certification> {
  return request(`/api/certifications/${certId}`);
}

export async function downloadCertification(
  certId: string
): Promise<{ download_url: string; certificate_number: string }> {
  return request(`/api/certifications/${certId}/download`);
}

// Settings - Categories
export async function getCategories(): Promise<CategoryWithCount[]> {
  return request('/api/settings/categories');
}

export async function createCategory(data: CategoryCreate): Promise<CategoryWithCount> {
  return request('/api/settings/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCategory(categoryId: string, data: CategoryUpdate): Promise<CategoryWithCount> {
  return request(`/api/settings/categories/${categoryId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(categoryId: string): Promise<{ success: boolean }> {
  return request(`/api/settings/categories/${categoryId}`, { method: 'DELETE' });
}

// Settings - Mandatory Courses
export async function getMandatoryCourses(): Promise<MandatoryCoursesConfig> {
  return request('/api/settings/mandatory-courses');
}

export async function createMandatoryCourse(data: MandatoryCourseCreate): Promise<MandatoryCourse> {
  return request('/api/settings/mandatory-courses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteMandatoryCourse(mcId: string): Promise<{ success: boolean }> {
  return request(`/api/settings/mandatory-courses/${mcId}`, { method: 'DELETE' });
}

// Settings - Reminder Settings
export async function getReminderSettings(): Promise<ReminderSettings> {
  return request('/api/settings/reminders');
}

export async function updateReminderSettings(data: ReminderSettingsUpdate): Promise<ReminderSettings> {
  return request('/api/settings/reminders', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// Settings - Instructors
export async function getInstructors(): Promise<InstructorWithCourseCount[]> {
  return request('/api/settings/instructors');
}

export async function createInstructor(data: InstructorCreate): Promise<InstructorWithCourseCount> {
  return request('/api/settings/instructors', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateInstructor(
  instructorId: string,
  data: InstructorUpdate
): Promise<InstructorWithCourseCount> {
  return request(`/api/settings/instructors/${instructorId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteInstructor(instructorId: string): Promise<{ success: boolean }> {
  return request(`/api/settings/instructors/${instructorId}`, { method: 'DELETE' });
}
