// ==================== ENUMS ====================

export type Gender = 'M' | 'F' | 'O';

export type EHRSyncStatus = 'SYNCED' | 'PENDING' | 'FAILED';

export type VisitType = 'NEW' | 'FOLLOW_UP' | 'EMERGENCY' | 'PROCEDURE';

export type AppointmentStatus = 
  | 'SCHEDULED' 
  | 'CONFIRMED' 
  | 'CHECKED_IN' 
  | 'IN_PROGRESS' 
  | 'COMPLETED' 
  | 'CANCELLED' 
  | 'NO_SHOW';

export type AppointmentSource = 'STAFF' | 'ONLINE' | 'PHONE' | 'KIOSK';

export type QueuePriority = 'EMERGENCY' | 'SCHEDULED' | 'WALK_IN';

export type QueueEntryStatus = 
  | 'WAITING' 
  | 'CALLED' 
  | 'IN_VITALS' 
  | 'WITH_DOCTOR' 
  | 'ON_HOLD' 
  | 'COMPLETED' 
  | 'SKIPPED' 
  | 'NO_SHOW';

export type QueueType = 'DOCTOR' | 'DEPARTMENT' | 'SERVICE';

export type UserRole = 'FRONT_DESK' | 'NURSE' | 'ADMIN' | 'SUPER_ADMIN';


// ==================== PATIENT ====================

export interface Patient {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone_primary: string;
  phone_secondary: string | null;
  email: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  preferred_language: string;
  created_at: string;
  updated_at: string | null;
  ehr_sync_status: EHRSyncStatus;
}

export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone_primary: string;
  phone_secondary?: string | null;
  email?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  preferred_language?: string;
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  phone_primary?: string;
  phone_secondary?: string | null;
  email?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}


// ==================== DOCTOR ====================

export interface Doctor {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  specialization: string | null;
  department_id: string;
  email: string | null;
  phone: string | null;
  consultation_duration_minutes: number;
  max_daily_appointments: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface DoctorCreate {
  first_name: string;
  last_name: string;
  specialization?: string | null;
  department_id: string;
  email?: string | null;
  phone?: string | null;
  consultation_duration_minutes?: number;
  max_daily_appointments?: number | null;
  is_active?: boolean;
}


// ==================== DEPARTMENT ====================

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string | null;
  floor: string | null;
  building: string | null;
  phone: string | null;
  is_active: boolean;
  operating_hours_start: string | null;
  operating_hours_end: string | null;
  created_at: string;
}

export interface DepartmentCreate {
  code: string;
  name: string;
  description?: string | null;
  floor?: string | null;
  building?: string | null;
  phone?: string | null;
  is_active?: boolean;
  operating_hours_start?: string | null;
  operating_hours_end?: string | null;
}


// ==================== APPOINTMENT ====================

export interface Appointment {
  id: string;
  reference_number: string;
  patient_id: string;
  doctor_id: string;
  department_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  visit_type: VisitType;
  status: AppointmentStatus;
  reason_for_visit: string | null;
  special_requirements: string | null;
  is_walk_in: boolean;
  source: AppointmentSource;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  confirmed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface AppointmentWithDetails extends Appointment {
  patient_name: string | null;
  doctor_name: string | null;
  department_name: string | null;
}

export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  department_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  visit_type: VisitType;
  reason_for_visit?: string | null;
  special_requirements?: string | null;
  is_walk_in?: boolean;
  source?: AppointmentSource;
}

export interface AppointmentUpdate {
  appointment_date?: string;
  start_time?: string;
  end_time?: string;
  visit_type?: VisitType;
  reason_for_visit?: string | null;
  special_requirements?: string | null;
  status?: AppointmentStatus;
  cancellation_reason?: string | null;
}


// ==================== QUEUE ====================

export interface Queue {
  id: string;
  name: string;
  department_id: string;
  doctor_id: string | null;
  queue_type: QueueType;
  is_active: boolean;
  current_token_prefix: string;
  current_token_number: number;
  max_capacity: number | null;
  avg_service_time_minutes: number;
  created_at: string;
}

export interface QueueCreate {
  name: string;
  department_id: string;
  doctor_id?: string | null;
  queue_type?: QueueType;
  is_active?: boolean;
  current_token_prefix?: string;
  max_capacity?: number | null;
  avg_service_time_minutes?: number;
}


// ==================== QUEUE ENTRY ====================

export interface QueueEntry {
  id: string;
  appointment_id: string;
  patient_id: string;
  queue_id: string;
  token_number: string;
  position: number;
  priority: QueuePriority;
  status: QueueEntryStatus;
  check_in_time: string;
  called_time: string | null;
  vitals_start_time: string | null;
  consultation_start_time: string | null;
  completed_time: string | null;
  estimated_wait_minutes: number | null;
  actual_wait_minutes: number | null;
  called_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface QueueEntryWithDetails extends QueueEntry {
  patient_name: string | null;
  doctor_name: string | null;
  appointment_time: string | null;
}

export interface QueueEntryUpdate {
  status?: QueueEntryStatus;
  priority?: QueuePriority;
  notes?: string | null;
}


// ==================== USER ====================

export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
  last_login: string | null;
}


// ==================== DOCTOR SCHEDULE ====================

export interface DoctorSchedule {
  id: string;
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  is_available: boolean;
  effective_from: string;
  effective_until: string | null;
  break_start: string | null;
  break_end: string | null;
  location: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface DoctorScheduleCreate {
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_duration_minutes?: number;
  is_available?: boolean;
  effective_from: string;
  effective_until?: string | null;
  break_start?: string | null;
  break_end?: string | null;
  location?: string | null;
}


// ==================== AVAILABILITY ====================

export interface AvailabilitySlot {
  date: string;
  start_time: string;
  end_time: string;
  doctor_id: string;
  doctor_name: string;
  department_id: string;
  department_name: string;
  is_available: boolean;
}


// ==================== DASHBOARD STATS ====================

export interface DashboardStats {
  total_appointments_today: number;
  checked_in_count: number;
  waiting_count: number;
  in_progress_count: number;
  completed_count: number;
  no_show_count: number;
  average_wait_time_minutes: number | null;
  total_patients: number;
  total_doctors: number;
  active_queues: number;
}

export interface QueueStats {
  queue_id: string;
  queue_name: string;
  total_waiting: number;
  total_in_progress: number;
  total_completed: number;
  average_wait_time_minutes: number | null;
}


// ==================== CHECK-IN ====================

export interface CheckInRequest {
  appointment_id: string;
  priority?: QueuePriority;
  notes?: string | null;
}

export interface CheckInResponse {
  queue_entry: QueueEntry;
  token_number: string;
  position: number;
  estimated_wait_minutes: number | null;
}
