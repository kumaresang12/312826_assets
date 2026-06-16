export const GENDER_OPTIONS = ['male', 'female', 'non_binary', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const ETHNICITY_OPTIONS = ['hispanic_latino', 'american_indian', 'asian', 'black', 'pacific_islander', 'white', 'two_or_more', 'other'] as const;
export type Ethnicity = typeof ETHNICITY_OPTIONS[number];
export const GRADE_LEVEL_OPTIONS = ['pre_k', 'k', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];
export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'transferred', 'graduated', 'withdrawn'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const RELATIONSHIP_OPTIONS = ['parent', 'guardian', 'grandparent', 'sibling', 'aunt_uncle', 'other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];
export const ADDRESS_TYPE_OPTIONS = ['home', 'mailing', 'temporary'] as const;
export type AddressType = typeof ADDRESS_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['student', 'emergency_contact', 'address', 'import_job'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'import', 'export'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const IMPORT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type ImportStatus = typeof IMPORT_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  suffix?: string;
  preferred_name?: string;
  date_of_birth: string;
  gender: Gender;
  ethnicity?: Ethnicity;
  primary_language?: string;
  secondary_language?: string;
  grade_level: GradeLevel;
  enrollment_date?: string;
  status: StudentStatus;
  photo_url?: string;
  special_accommodations?: string;
  created_at: string;
  updated_at: string;
}
export interface StudentDetailResponse extends StudentResponse {
  ssn_masked?: string;
  emergency_contacts: EmergencyContactResponse[];
  addresses: AddressResponse[];
}
export interface StudentCreate {
  first_name: string;
  middle_name?: string;
  last_name: string;
  suffix?: string;
  preferred_name?: string;
  date_of_birth: string;
  ssn_encrypted?: string;
  gender: Gender;
  ethnicity?: Ethnicity;
  primary_language?: string;
  secondary_language?: string;
  grade_level: GradeLevel;
  enrollment_date?: string;
  status?: StudentStatus;
  photo_url?: string;
  medical_notes_encrypted?: string;
  special_accommodations?: string;
}
export interface StudentUpdate {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  suffix?: string;
  preferred_name?: string;
  date_of_birth?: string;
  ssn_encrypted?: string;
  gender?: Gender;
  ethnicity?: Ethnicity;
  primary_language?: string;
  secondary_language?: string;
  grade_level?: GradeLevel;
  enrollment_date?: string;
  status?: StudentStatus;
  photo_url?: string;
  medical_notes_encrypted?: string;
  special_accommodations?: string;
}
export interface StudentListParams {
  search?: string;
  gender?: Gender;
  ethnicity?: Ethnicity;
  grade_level?: GradeLevel;
  status?: StudentStatus;
  primary_language?: string;
  sort_by?: 'last_name' | 'first_name' | 'student_id' | 'date_of_birth' | 'created_at';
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
export interface EmergencyContactResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  phone_primary: string;
  phone_secondary?: string;
  email?: string;
  priority: number;
  is_authorized_pickup: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface EmergencyContactCreate {
  first_name: string;
  last_name: string;
  relationship: Relationship;
  phone_primary: string;
  phone_secondary?: string;
  email?: string;
  priority: number;
  is_authorized_pickup?: boolean;
  notes?: string;
}
export interface EmergencyContactUpdate {
  first_name?: string;
  last_name?: string;
  relationship?: Relationship;
  phone_primary?: string;
  phone_secondary?: string;
  email?: string;
  priority?: number;
  is_authorized_pickup?: boolean;
  notes?: string;
}
export interface AddressResponse {
  id: string;
  student_id: string;
  address_type: AddressType;
  street_line1: string;
  street_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_current: boolean;
  effective_date?: string;
  end_date?: string;
  created_at: string;
  updated_at: string;
}
export interface AddressCreate {
  address_type: AddressType;
  street_line1: string;
  street_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country?: string;
  is_current?: boolean;
  effective_date?: string;
  end_date?: string;
}
export interface AddressUpdate {
  address_type?: AddressType;
  street_line1?: string;
  street_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  is_current?: boolean;
  effective_date?: string;
  end_date?: string;
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: Action;
  performed_by: string;
  ip_address?: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  created_at: string;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: Action;
  performed_by?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ImportJobResponse {
  id: string;
  file_name: string;
  status: ImportStatus;
  total_records: number;
  processed_records: number;
  successful_records: number;
  failed_records: number;
  error_details?: { row: number; error: string }[];
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}
export interface ImportJobCreate {
  file_name: string;
  file_content_base64: string;
  skip_duplicates?: boolean;
  update_existing?: boolean;
}
export interface ImportJobListParams {
  status?: ImportStatus;
  page?: number;
  page_size?: number;
}
export interface ImportJobListResponse {
  items: ImportJobResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_students: number;
  active_students: number;
  students_by_grade: Record<string, number>;
  students_by_status: Record<string, number>;
  students_by_ethnicity: Record<string, number>;
  recent_enrollments: number;
  pending_imports: number;
  recent_updates: number;
}
export interface DuplicateCheckRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  ssn_last_four?: string;
}
export interface DuplicateCheckResponse {
  has_potential_duplicates: boolean;
  potential_duplicates: StudentResponse[];
}