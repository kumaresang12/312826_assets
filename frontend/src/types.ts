// User & Auth Types
export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  phone: string | null;
  profile_photo_url: string | null;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone?: string;
}

export interface RegisterResponse {
  id: string;
  email: string;
  message: string;
}

export interface ProfileUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  profile_photo_url?: string;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

// Student Types
export type Gender = 'male' | 'female' | 'other';

export interface Student {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  roll_number: string;
  class_id: string;
  class_name: string;
  section_id: string;
  section_name: string;
  admission_date: string;
  date_of_birth: string | null;
  gender: Gender | null;
  phone: string | null;
  address: string | null;
  is_active: boolean;
  created_at: string;
}

export interface StudentCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  roll_number: string;
  class_id: string;
  section_id: string;
  admission_date: string;
  date_of_birth?: string;
  gender?: Gender;
  phone?: string;
  address?: string;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  roll_number?: string;
  class_id?: string;
  section_id?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone?: string;
  address?: string;
}

export interface StudentListResponse {
  items: Student[];
  total: number;
  page: number;
  page_size: number;
}

// Teacher Types
export interface TeacherAssignment {
  class_id: string;
  section_id: string;
  subject_id: string;
}

export interface Teacher {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  employee_id: string;
  joining_date: string;
  phone: string | null;
  qualification: string | null;
  specialization: string | null;
  assignments: TeacherAssignment[];
  is_active: boolean;
  created_at: string;
}

export interface TeacherCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  employee_id: string;
  joining_date: string;
  phone?: string;
  qualification?: string;
  specialization?: string;
}

export interface TeacherUpdate {
  first_name?: string;
  last_name?: string;
  employee_id?: string;
  phone?: string;
  qualification?: string;
  specialization?: string;
}

export interface TeacherListResponse {
  items: Teacher[];
  total: number;
}

// Parent Types
export type Relationship = 'father' | 'mother' | 'guardian';

export interface LinkedStudent {
  student_id: string;
  student_name: string;
  is_primary: boolean;
}

export interface Parent {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  phone: string | null;
  occupation: string | null;
  linked_students: LinkedStudent[];
  is_active: boolean;
  created_at: string;
}

export interface ParentCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  phone?: string;
  occupation?: string;
}

export interface ParentUpdate {
  first_name?: string;
  last_name?: string;
  relationship?: Relationship;
  phone?: string;
  occupation?: string;
}

export interface ParentListResponse {
  items: Parent[];
  total: number;
}

// Class & Section Types
export interface Section {
  id: string;
  name: string;
  class_teacher_id: string | null;
  class_teacher_name: string | null;
  capacity: number | null;
  student_count: number;
}

export interface Class {
  id: string;
  name: string;
  grade_level: number;
  academic_year_id: string;
  sections: Section[];
  is_active: boolean;
  created_at: string;
}

export interface ClassCreate {
  name: string;
  grade_level: number;
  sections?: { name: string; class_teacher_id?: string; capacity?: number }[];
}

export interface ClassUpdate {
  name?: string;
  grade_level?: number;
}

export interface SectionCreate {
  name: string;
  class_teacher_id?: string;
  capacity?: number;
}

export interface ClassListResponse {
  items: Class[];
  total: number;
}

// Subject Types
export type SubjectType = 'core' | 'elective' | 'extra_curricular';

export interface Subject {
  id: string;
  name: string;
  code: string;
  type: SubjectType;
  is_active: boolean;
  created_at: string;
}

export interface SubjectCreate {
  name: string;
  code: string;
  type: SubjectType;
}

export interface SubjectUpdate {
  name?: string;
  code?: string;
  type?: SubjectType;
}

export interface SubjectListResponse {
  items: Subject[];
  total: number;
}

// Timetable Types
export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface TimetableEntry {
  id: string;
  class_id: string;
  section_id: string;
  day_of_week: DayOfWeek;
  period_number: number;
  start_time: string;
  end_time: string;
  subject_id: string | null;
  subject_name: string | null;
  teacher_id: string | null;
  teacher_name: string | null;
  room: string | null;
  is_break: boolean;
}

export interface TimetableEntryCreate {
  class_id: string;
  section_id: string;
  day_of_week: DayOfWeek;
  period_number: number;
  start_time: string;
  end_time: string;
  subject_id?: string;
  teacher_id?: string;
  room?: string;
  is_break?: boolean;
}

export interface TimetableResponse {
  class_id: string;
  section_id: string;
  entries: TimetableEntry[];
}

// Calendar Types
export type HolidayType = 'public' | 'school' | 'exam';

export interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

export interface Holiday {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  type: HolidayType;
}

export interface CalendarEvent {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  event_type: string;
}

export interface CalendarResponse {
  academic_year: AcademicYear;
  holidays: Holiday[];
  events: CalendarEvent[];
  working_days: string[];
}

// Alias for CalendarEvent
export type Event = CalendarEvent;

// Attendance Types
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave' | 'holiday';

export interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  roll_number: string;
  date: string;
  status: AttendanceStatus;
  subject_id: string | null;
  subject_name: string | null;
  arrival_time: string | null;
  remarks: string | null;
  is_draft: boolean;
  is_locked: boolean;
  marked_by: string;
  marked_by_name: string;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClassAttendanceResponse {
  class_id: string;
  section_id: string;
  date: string;
  subject_id: string | null;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
  is_draft: boolean;
  is_locked: boolean;
  records: AttendanceRecord[];
}

export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string;
  remarks?: string;
}

export interface BulkAttendanceRequest {
  class_id: string;
  section_id: string;
  date: string;
  subject_id?: string;
  records: AttendanceRecordInput[];
}

export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string;
  remarks?: string;
}

export interface StudentAttendanceSummary {
  student_id: string;
  student_name: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  leave_days: number;
  attendance_percentage: number;
  is_below_threshold: boolean;
}

export interface SubjectAttendanceSummary {
  subject_id: string;
  subject_name: string;
  total_periods: number;
  present_count: number;
  absent_count: number;
  attendance_percentage: number;
}

// Leave Types
export type LeaveType = 'sick' | 'casual' | 'emergency' | 'other';
export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface LeaveApplication {
  id: string;
  applicant_id: string;
  applicant_name: string;
  applicant_role: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  days_count: number;
  reason: string;
  status: LeaveStatus;
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  review_remarks: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface LeaveApplicationCreate {
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface LeaveApplicationListResponse {
  items: LeaveApplication[];
  total: number;
  pending_count: number;
}

export interface LeaveBalanceItem {
  leave_type: LeaveType;
  total_days: number;
  used_days: number;
  remaining_days: number;
}

export interface LeaveBalanceResponse {
  user_id: string;
  balances: LeaveBalanceItem[];
  academic_year: string;
}

// Notification Types
export type NotificationType = 'alert' | 'info' | 'warning' | 'success';
export type NotificationCategory = 'attendance' | 'leave' | 'system' | 'announcement';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  category: NotificationCategory;
  reference_type: string | null;
  reference_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: Notification[];
  total: number;
  unread_count: number;
}

// Announcement Types
export interface Announcement {
  id: string;
  title: string;
  content: string;
  target_roles: string[];
  target_class_ids: string[] | null;
  published_by: string;
  published_by_name: string;
  scheduled_at: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementCreate {
  title: string;
  content: string;
  target_roles: string[];
  target_class_ids?: string[];
  scheduled_at?: string;
}

export interface AnnouncementListResponse {
  items: Announcement[];
  total: number;
}

// Settings Types
export interface SchoolSettings {
  school_name: string;
  logo_url: string | null;
  address: string | null;
  timezone: string;
}

export interface AttendanceRules {
  late_threshold_minutes: number;
  half_day_threshold_time: string;
  attendance_lock_time: string;
  attendance_threshold_percentage: number;
  working_days: string[];
}

// Dashboard Types
export interface AttendanceHeatmapItem {
  class_id: string;
  class_name: string;
  section_id: string;
  section_name: string;
  attendance_percentage: number;
  color: string;
}

export interface AdminDashboard {
  overall_attendance_percentage: number;
  total_students: number;
  total_teachers: number;
  total_parents: number;
  pending_leave_requests: number;
  unsubmitted_attendance_count: number;
  attendance_heatmap: AttendanceHeatmapItem[];
  recent_registrations: { id: string; name: string; role: string; email: string; created_at: string }[];
  low_attendance_alerts: { student_id: string; student_name: string; class_name: string; section_name: string; attendance_percentage: number }[];
}

export interface TeacherScheduleItem {
  period_number: number;
  start_time: string;
  end_time: string;
  subject_name: string;
  class_name: string;
  section_name: string;
  room: string | null;
  attendance_status: string;
}

export interface TeacherDashboard {
  assigned_classes_count: number;
  today_schedule: TeacherScheduleItem[];
  pending_attendance: { class_id: string; class_name: string; section_id: string; section_name: string; date: string }[];
  pending_leave_requests: number;
  attendance_completion_today: number;
}

export interface StudentDashboard {
  overall_attendance_percentage: number;
  is_below_threshold: boolean;
  attendance_deficit: number;
  today_status: string | null;
  subject_wise_attendance: { subject_id: string; subject_name: string; attendance_percentage: number }[];
  leave_balance: Record<string, { total: number; used: number; remaining: number }>;
  upcoming_holidays: { id: string; name: string; date: string }[];
  recent_attendance: { date: string; status: string }[];
}

export interface ChildSummary {
  student_id: string;
  student_name: string;
  class_name: string;
  section_name: string;
  attendance_percentage: number;
  is_below_threshold: boolean;
}

export interface ParentDashboard {
  children: ChildSummary[];
  selected_child: ChildSummary | null;
  monthly_trend: { month: string; attendance_percentage: number }[];
  recent_attendance: { date: string; status: string }[];
  unread_notifications: number;
  alerts: { type: string; message: string; student_id?: string }[];
}

// Search Types
export interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  total: number;
}

// Report Types
export interface DailyClassBreakdown {
  class_id: string;
  class_name: string;
  section_id: string;
  section_name: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  attendance_percentage: number;
}

export interface DailyReport {
  date: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  attendance_percentage: number;
  class_breakdown: DailyClassBreakdown[];
}

export interface MonthlyReport {
  month: string;
  year: number;
  total_working_days: number;
  daily_breakdown: DailyReport[];
  monthly_average: number;
  student_wise: {
    student_id: string;
    student_name: string;
    roll_number: string;
    present_days: number;
    absent_days: number;
    late_days: number;
    leave_days: number;
    attendance_percentage: number;
  }[];
}

// API Error Type
export interface ApiError {
  detail: string;
}
