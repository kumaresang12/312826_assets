export const PATIENT_STATUS_OPTIONS = ['admitted', 'discharged', 'transferred'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const NOTE_TYPE_OPTIONS = ['admission', 'progress', 'discharge', 'consultation'] as const;
export type NoteType = typeof NOTE_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['assigned', 'in_progress', 'completed', 'verified'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const MEDICATION_STATUS_OPTIONS = ['active', 'discontinued', 'completed'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];
export const MEDICATION_ROUTE_OPTIONS = ['oral', 'iv', 'im', 'sc', 'topical', 'inhaled'] as const;
export type MedicationRoute = typeof MEDICATION_ROUTE_OPTIONS[number];
export const ADMINISTRATION_STATUS_OPTIONS = ['administered', 'missed', 'refused', 'held'] as const;
export type AdministrationStatus = typeof ADMINISTRATION_STATUS_OPTIONS[number];
export const STAFF_ROLE_OPTIONS = ['doctor', 'nurse', 'admin', 'support'] as const;
export type StaffRole = typeof STAFF_ROLE_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  department_id: string;
  department_name: string;
  assigned_doctor_id: string | null;
  assigned_doctor_name: string | null;
  room_number: string | null;
  bed_number: string | null;
  status: PatientStatus;
  admission_date: string | null;
  diagnosis: string | null;
  allergies: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  department_id: string;
  assigned_doctor_id?: string | null;
  room_number?: string | null;
  bed_number?: string | null;
  admission_date?: string | null;
  diagnosis?: string | null;
  allergies?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  department_id?: string;
  assigned_doctor_id?: string | null;
  room_number?: string | null;
  bed_number?: string | null;
  status?: PatientStatus;
  diagnosis?: string | null;
  allergies?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  department_id?: string;
  assigned_doctor_id?: string;
  sort_by?: 'name' | 'admission_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DepartmentResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  floor: string | null;
  phone_extension: string | null;
  is_active: boolean;
  patient_count: number;
  staff_count: number;
  created_at: string;
  updated_at: string;
}
export interface DepartmentCreate {
  name: string;
  code: string;
  description?: string | null;
  floor?: string | null;
  phone_extension?: string | null;
  is_active?: boolean;
}
export interface DepartmentUpdate {
  name?: string;
  code?: string;
  description?: string | null;
  floor?: string | null;
  phone_extension?: string | null;
  is_active?: boolean;
}
export interface DepartmentListParams {
  search?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface DepartmentListResponse {
  items: DepartmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClinicalNoteResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  author_id: string;
  author_name: string;
  note_type: NoteType;
  content: string;
  is_signed: boolean;
  signed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClinicalNoteCreate {
  patient_id: string;
  note_type: NoteType;
  content: string;
  is_signed?: boolean;
}
export interface ClinicalNoteUpdate {
  note_type?: NoteType;
  content?: string;
  is_signed?: boolean;
}
export interface ClinicalNoteListParams {
  patient_id?: string;
  author_id?: string;
  note_type?: NoteType;
  search?: string;
  sort_by?: 'created_at' | 'note_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClinicalNoteListResponse {
  items: ClinicalNoteResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  created_by_id: string;
  created_by_name: string;
  assigned_to_id: string;
  assigned_to_name: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  completed_at: string | null;
  completion_notes: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  patient_id: string;
  assigned_to_id: string;
  title: string;
  description?: string | null;
  priority: TaskPriority;
  due_date?: string | null;
}
export interface TaskUpdate {
  assigned_to_id?: string;
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  due_date?: string | null;
  completion_notes?: string | null;
}
export interface TaskListParams {
  patient_id?: string;
  assigned_to_id?: string;
  created_by_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string;
  sort_by?: 'due_date' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MedicationResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  prescribed_by_id: string;
  prescribed_by_name: string;
  medication_name: string;
  dosage: string;
  route: MedicationRoute;
  frequency: string;
  start_date: string;
  end_date: string | null;
  status: MedicationStatus;
  instructions: string | null;
  is_high_risk: boolean;
  created_at: string;
  updated_at: string;
}
export interface MedicationCreate {
  patient_id: string;
  medication_name: string;
  dosage: string;
  route: MedicationRoute;
  frequency: string;
  start_date: string;
  end_date?: string | null;
  instructions?: string | null;
  is_high_risk?: boolean;
}
export interface MedicationUpdate {
  medication_name?: string;
  dosage?: string;
  route?: MedicationRoute;
  frequency?: string;
  start_date?: string;
  end_date?: string | null;
  status?: MedicationStatus;
  instructions?: string | null;
  is_high_risk?: boolean;
}
export interface MedicationListParams {
  patient_id?: string;
  status?: MedicationStatus;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface MedicationListResponse {
  items: MedicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MedicationAdministrationResponse {
  id: string;
  medication_id: string;
  medication_name: string;
  patient_id: string;
  patient_name: string;
  administered_by_id: string | null;
  administered_by_name: string | null;
  scheduled_time: string;
  administered_time: string | null;
  status: AdministrationStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface MedicationAdministrationCreate {
  medication_id: string;
  scheduled_time: string;
  status: AdministrationStatus;
  administered_time?: string | null;
  notes?: string | null;
}
export interface MedicationAdministrationUpdate {
  status?: AdministrationStatus;
  administered_time?: string | null;
  notes?: string | null;
}
export interface MedicationAdministrationListParams {
  medication_id?: string;
  patient_id?: string;
  administered_by_id?: string;
  status?: AdministrationStatus;
  scheduled_from?: string;
  scheduled_to?: string;
  page?: number;
  page_size?: number;
}
export interface MedicationAdministrationListResponse {
  items: MedicationAdministrationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StaffResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  department_id: string;
  department_name: string;
  specialty: string | null;
  license_number: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface StaffCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  role: StaffRole;
  department_id: string;
  specialty?: string | null;
  license_number?: string | null;
}
export interface StaffUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  role?: StaffRole;
  department_id?: string;
  specialty?: string | null;
  license_number?: string | null;
  is_active?: boolean;
}
export interface StaffListParams {
  search?: string;
  role?: StaffRole;
  department_id?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface StaffListResponse {
  items: StaffResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_patients: number;
  admitted_patients: number;
  total_staff: number;
  active_doctors: number;
  active_nurses: number;
  pending_tasks: number;
  overdue_tasks: number;
  medications_due_today: number;
  recent_admissions: number;
  recent_discharges: number;
}