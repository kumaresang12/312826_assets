export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface AuthResponse {
  token: string;
  user_type: 'student' | 'admin';
  expires_in: number;
  user_id?: string;
}

export interface StudentInfo {
  student_id: string;
  name: string;
  email: string;
  department: string;
  program: string;
}

export interface Grade {
  id: string;
  course_code: string;
  course_title: string;
  semester: string;
  academic_year?: string;
  grade: 'A' | 'B' | 'C' | 'D' | 'F' | 'I' | 'W';
  gpa_points: number;
  credits: number;
  midterm_score: number | null;
  final_score: number | null;
  project_score: number | null;
  participation_score: number | null;
  instructor_feedback: string | null;
  comments: string | null;
  created_at: string;
}

export interface StudentDashboard {
  student_info: StudentInfo;
  current_semester: {
    semester?: string;
    gpa?: number;
    credits_completed?: number;
    credits_in_progress?: number;
  };
  cumulative_stats: {
    cumulative_gpa?: number;
    total_credits?: number;
    semesters_completed?: number;
  };
  grade_distribution: {
    A?: number;
    B?: number;
    C?: number;
    D?: number;
    F?: number;
  };
  recent_results: Grade[];
}

export interface GradesList {
  items: Grade[];
  total: number;
  page: number;
  page_size: number;
  total_pages?: number;
}

export interface Transcript {
  student_info: StudentInfo;
  academic_record: {
    semester?: string;
    academic_year?: string;
    courses?: Grade[];
    semester_gpa?: number;
    semester_credits?: number;
  }[];
  summary: {
    cumulative_gpa?: number;
    total_credits?: number;
    graduation_status?: 'in_progress' | 'graduated' | 'on_probation';
    degree_awarded?: string | null;
    graduation_date?: string | null;
  };
}

export interface Student {
  id: string;
  student_id: string;
  name: string;
  email: string;
  department: string;
  program: string;
  enrollment_status: 'active' | 'inactive' | 'graduated' | 'suspended';
  enrollment_date?: string;
  phone: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateStudentRequest {
  name?: string;
  email?: string;
  department?: string;
  program?: string;
  enrollment_status?: 'active' | 'inactive' | 'graduated' | 'suspended';
  phone?: string | null;
  address?: string | null;
}

export interface StudentsList {
  items: Student[];
  total: number;
  page: number;
  page_size: number;
  total_pages?: number;
}

export interface Upload {
  id: string;
  filename: string;
  status: 'validating' | 'valid' | 'invalid' | 'published' | 'scheduled' | 'failed';
  semester: string;
  academic_year: string;
  uploaded_by: string;
  file_size: number;
  total_records: number | null;
  valid_records: number | null;
  error_count: number | null;
  validation_errors: {
    row?: number;
    field?: string;
    error?: string;
  }[];
  published_at: string | null;
  scheduled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UploadResult {
  upload_id: string;
  status: 'valid' | 'invalid';
  message: string;
  total_records?: number;
  valid_records?: number;
  error_count?: number;
  preview_url?: string | null;
}

export interface UploadsList {
  items: Upload[];
  total: number;
  page: number;
  page_size: number;
  total_pages?: number;
}

export interface AdminDashboard {
  stats: {
    total_students?: number;
    active_students?: number;
    total_uploads?: number;
    pending_uploads?: number;
    results_published_today?: number;
    student_logins_today?: number;
  };
  recent_uploads: Upload[];
  system_health: {
    database_status?: 'healthy' | 'degraded' | 'down';
    storage_usage?: number;
    active_sessions?: number;
  };
}

export interface PublicationReport {
  period: {
    start_date?: string;
    end_date?: string;
  };
  summary: {
    total_publications?: number;
    total_students_affected?: number;
    total_results_published?: number;
    avg_validation_time?: number;
  };
  details: {
    date?: string;
    uploads?: number;
    students_notified?: number;
    validation_errors?: number;
  }[];
}

export interface StudentGradesParams {
  semester?: string;
  course_code?: string;
  page?: number;
  page_size?: number;
}

export interface AdminStudentsParams {
  search?: string;
  department?: string;
  status?: 'active' | 'inactive';
  page?: number;
  page_size?: number;
}

export interface UploadHistoryParams {
  status?: 'draft' | 'published' | 'scheduled' | 'failed';
  page?: number;
  page_size?: number;
}

export interface PublicationHistoryParams {
  start_date?: string;
  end_date?: string;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface ResetPasswordRequest {
  email: string;
}

export interface PublishRequest {
  publish_type: 'immediate' | 'scheduled';
  scheduled_at?: string;
  notify_students?: boolean;
}

export const GRADE_OPTIONS = ['A', 'B', 'C', 'D', 'F', 'I', 'W'] as const;
export type GradeType = typeof GRADE_OPTIONS[number];

export const USER_TYPE_OPTIONS = ['student', 'admin'] as const;
export type UserType = typeof USER_TYPE_OPTIONS[number];

export const ENROLLMENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'suspended'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const UPLOAD_STATUS_OPTIONS = ['validating', 'valid', 'invalid', 'published', 'scheduled', 'failed'] as const;
export type UploadStatus = typeof UPLOAD_STATUS_OPTIONS[number];

export const GRADUATION_STATUS_OPTIONS = ['in_progress', 'graduated', 'on_probation'] as const;
export type GraduationStatus = typeof GRADUATION_STATUS_OPTIONS[number];

export const DATABASE_STATUS_OPTIONS = ['healthy', 'degraded', 'down'] as const;
export type DatabaseStatus = typeof DATABASE_STATUS_OPTIONS[number];

export const PUBLISH_TYPE_OPTIONS = ['immediate', 'scheduled'] as const;
export type PublishType = typeof PUBLISH_TYPE_OPTIONS[number];