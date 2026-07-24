export type Role = "ADMIN" | "TEACHER" | "STUDENT" | "PARENT";
export type UserStatus = "PENDING_VERIFICATION" | "ACTIVE" | "ARCHIVED" | "DISABLED";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "HALF_DAY" | "LEAVE" | "HOLIDAY";
export type AttendanceSessionStatus = "DRAFT" | "SUBMITTED" | "LOCKED" | "UNLOCKED";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface UserRead {
  id: string;
  role: Role;
  status: UserStatus;
  fullName: string;
  email: string;
  phone: string;
  profileImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserRead;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: Role;
  rollNumber?: string | null;
  classId?: string | null;
  sectionId?: string | null;
  admissionNumber?: string | null;
  employeeId?: string | null;
  subjectIds?: string[];
  linkedStudentIds?: string[];
}

export interface StudentRead {
  id: string;
  userId: string;
  admissionNumber: string;
  rollNumber: string;
  classId: string;
  sectionId: string;
  academicYearId: string;
  parentIds: string[];
  attendanceThreshold: number;
  leaveBalance: number;
  archived: boolean;
  user: UserRead;
}

export interface StudentCreate {
  fullName: string;
  email: string;
  phone: string;
  admissionNumber: string;
  rollNumber: string;
  classId: string;
  sectionId: string;
  parentIds: string[];
}

export interface TeacherRead {
  id: string;
  userId: string;
  employeeId: string;
  assignedClassIds: string[];
  assignedSectionIds: string[];
  assignedSubjectIds: string[];
  leaveBalance: number;
  archived: boolean;
  user: UserRead;
}

export interface ParentRead {
  id: string;
  userId: string;
  linkedStudentIds: string[];
  alternatePhone: string | null;
  relationship: string | null;
  user: UserRead;
}

export interface ClassRead {
  id: string;
  name: string;
  academicYearId: string;
  sectionIds: string[];
  createdAt: string;
}

export interface SectionRead {
  id: string;
  classId: string;
  name: string;
  capacity: number;
  classTeacherId: string | null;
  studentIds: string[];
}

export interface SubjectRead {
  id: string;
  name: string;
  code: string;
  classIds: string[];
  teacherIds: string[];
  active: boolean;
}

export interface TimetableEntryRead {
  id: string;
  academicYearId: string;
  classId: string;
  sectionId: string;
  subjectId: string | null;
  teacherId: string | null;
  room: string | null;
  dayOfWeek: string;
  dateOverride: string | null;
  startTime: string;
  endTime: string;
  type: "PERIOD" | "BREAK";
}

export interface AttendanceRecordInput {
  studentId: string;
  status: AttendanceStatus;
  remarks: string;
}

export interface AttendanceRecordRead extends AttendanceRecordInput {
  id: string;
  sessionId: string;
  markedBy: string;
  markedAt: string;
  updatedAt: string;
}

export interface AttendanceSessionRead {
  id: string;
  academicYearId: string;
  date: string;
  classId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string;
  status: AttendanceSessionStatus;
  submittedAt: string | null;
  submittedBy: string | null;
  lockedAt: string | null;
  unlockExpiresAt: string | null;
  records: AttendanceRecordRead[];
}

export interface LeaveRead {
  id: string;
  type: "STUDENT" | "TEACHER";
  studentId: string | null;
  teacherId: string | null;
  startDate: string;
  endDate: string;
  reason: string;
  requesterUserId: string;
  status: LeaveStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewComment: string | null;
  createdAt: string;
}

export interface HolidayRead {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  description: string | null;
}

export interface NotificationRead {
  id: string;
  recipientUserId: string;
  title: string;
  message: string;
  type: string;
  status: "READ" | "UNREAD";
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  createdAt: string;
}

export interface AnnouncementRead {
  id: string;
  title: string;
  message: string;
  audience: "ALL" | Role;
  createdBy: string;
  createdAt: string;
}

export interface ReportRequest {
  reportType: string;
  startDate?: string | null;
  endDate?: string | null;
  classId?: string | null;
  sectionId?: string | null;
  subjectId?: string | null;
  teacherId?: string | null;
  studentId?: string | null;
}

export interface ReportRead {
  reportType: string;
  generatedAt: string;
  summary: Record<string, number | string>;
  rows: Array<Record<string, unknown>>;
}

export interface SchoolSettingsRead {
  schoolName: string;
  logoUrl: string | null;
  address: string;
  timezone: string;
  activeAcademicYearId: string;
}

export interface AttendanceRulesRead {
  lateThresholdMinutes: number;
  halfDayThresholdPeriods: number;
  attendanceLockTime: string;
  lowAttendanceThreshold: number;
  consecutiveAbsenceThreshold: number;
  otpExpiryMinutes: number;
}

export interface DashboardRead {
  role: Role;
  metrics: Record<string, number>;
  recentActivity: Array<Record<string, unknown>>;
  alerts: string[];
}
