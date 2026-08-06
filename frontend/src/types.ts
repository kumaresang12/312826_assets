export const STUDENT_STATUS_OPTIONS = ['pending_validation', 'validated', 'pending_export', 'exported', 'confirmed', 'failed'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const INTAKE_CHANNEL_OPTIONS = ['web', 'admin', 'bulk', 'api'] as const;
export type IntakeChannel = typeof INTAKE_CHANNEL_OPTIONS[number];
export const EDUCATION_LEVEL_OPTIONS = ['high_school', 'associate', 'bachelor', 'master', 'doctorate'] as const;
export type EducationLevel = typeof EDUCATION_LEVEL_OPTIONS[number];
export const SEVERITY_OPTIONS = ['error', 'warning', 'info'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const BATCH_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type BatchStatus = typeof BATCH_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  ssn_masked: string;
  date_of_birth: string;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string;
  prior_education_level: EducationLevel | null;
  gpa: number | null;
  intended_program: string | null;
  status: StudentStatus;
  intake_channel: IntakeChannel;
  validation_passed: boolean;
  error_count: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  ssn?: string | null;
  date_of_birth: string;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string;
  prior_education_level?: EducationLevel | null;
  gpa?: number | null;
  intended_program?: string | null;
  intake_channel: IntakeChannel;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string;
  prior_education_level?: EducationLevel | null;
  gpa?: number | null;
  intended_program?: string | null;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  intake_channel?: IntakeChannel;
  sort_by?: 'created_at' | 'last_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationErrorResponse {
  id: string;
  student_id: string;
  student_name: string;
  field_name: string;
  error_code: string;
  error_message: string;
  severity: Severity;
  resolved: boolean;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
}
export interface ValidationErrorUpdate {
  resolved?: boolean;
  resolved_by?: string | null;
}
export interface ValidationErrorListParams {
  student_id?: string;
  severity?: Severity;
  resolved?: boolean;
  page?: number;
  page_size?: number;
}
export interface ValidationErrorListResponse {
  items: ValidationErrorResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationResultResponse {
  student_id: string;
  passed: boolean;
  errors: ValidationErrorResponse[];
  validated_at: string;
}
export interface ExportBatchResponse {
  id: string;
  batch_number: string;
  status: BatchStatus;
  filename: string | null;
  record_count: number;
  success_count: number;
  failed_count: number;
  md5_checksum: string | null;
  retry_count: number;
  notes: string | null;
  error_message: string | null;
  exported_at: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExportBatchCreate {
  notes?: string | null;
}
export interface ExportBatchListParams {
  status?: BatchStatus;
  sort_by?: 'created_at' | 'exported_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExportBatchListResponse {
  items: ExportBatchResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IntakeByChannel {
  web: number;
  admin: number;
  bulk: number;
  api: number;
}
export interface DashboardStatsResponse {
  total_students: number;
  pending_validation: number;
  validated: number;
  pending_export: number;
  exported: number;
  confirmed: number;
  failed: number;
  unresolved_errors: number;
  recent_batches: ExportBatchResponse[];
  intake_by_channel: IntakeByChannel;
}