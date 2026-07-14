export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Patient {
  id: string;
  mrn: string;
  legal_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  phone: string | null;
  email: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  insurance_provider: string | null;
  insurance_id: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  status: 'active' | 'discharged' | 'pending';
  created_at: string;
  updated_at: string;
}

export interface PatientCreate {
  legal_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  phone?: string | null;
  email?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  insurance_provider?: string | null;
  insurance_id?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}

export interface PatientUpdate {
  phone?: string | null;
  email?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  insurance_provider?: string | null;
  insurance_id?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}

export interface IdentityVerification {
  legal_name: string;
  date_of_birth: string;
  address_line1: string;
}

export interface Admission {
  id: string;
  patient_id: string;
  admission_number: string;
  status: 'pending_assessment' | 'in_progress' | 'ready_for_discharge' | 'discharged';
  triage_level: 'emergency' | 'urgent' | 'semi_urgent' | 'non_urgent' | 'elective';
  chief_complaint: string | null;
  ward: string;
  bed_number: string | null;
  assigned_nurse_id: string | null;
  admission_notes: string | null;
  estimated_los_days: number | null;
  admitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdmissionCreate {
  patient_id: string;
  triage_level: 'emergency' | 'urgent' | 'semi_urgent' | 'non_urgent' | 'elective';
  chief_complaint?: string | null;
  ward: string;
  bed_number?: string | null;
  assigned_nurse_id?: string | null;
  admission_notes?: string | null;
  estimated_los_days?: number | null;
}

export interface AdmissionUpdate {
  status?: 'pending_assessment' | 'in_progress' | 'ready_for_discharge' | 'discharged';
  bed_number?: string | null;
  assigned_nurse_id?: string | null;
  admission_notes?: string | null;
  estimated_los_days?: number | null;
  admitted_at?: string | null;
}

export interface ClinicalAssessment {
  id: string;
  admission_id: string;
  status: 'pending' | 'in_progress' | 'completed';
  assessed_by: string | null;
  chief_complaint: string | null;
  vital_signs: Record<string, unknown> | null;
  allergies: string[] | null;
  current_medications: string[] | null;
  medical_history: string | null;
  physical_exam_findings: string | null;
  assessment_notes: string | null;
  care_plan: string | null;
  assessment_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AssessmentCreate {
  admission_id: string;
  assessed_by?: string | null;
  chief_complaint?: string | null;
  vital_signs?: Record<string, unknown> | null;
  allergies?: string[] | null;
  current_medications?: string[] | null;
  medical_history?: string | null;
  physical_exam_findings?: string | null;
  assessment_notes?: string | null;
  care_plan?: string | null;
}

export interface AssessmentUpdate {
  status?: 'pending' | 'in_progress' | 'completed';
  assessed_by?: string | null;
  chief_complaint?: string | null;
  vital_signs?: Record<string, unknown> | null;
  allergies?: string[] | null;
  current_medications?: string[] | null;
  medical_history?: string | null;
  physical_exam_findings?: string | null;
  assessment_notes?: string | null;
  care_plan?: string | null;
  assessment_completed_at?: string | null;
}

export interface DischargePlan {
  id: string;
  admission_id: string;
  status: 'draft' | 'under_review' | 'approved' | 'executed';
  coordinator_id: string | null;
  discharge_destination: 'home' | 'skilled_nursing' | 'rehabilitation' | 'hospice' | 'other_hospital' | null;
  post_discharge_needs: string[] | null;
  medications_prescribed: string[] | null;
  follow_up_appointments: string | null;
  discharge_instructions: string | null;
  discharge_summary: string | null;
  planned_discharge_date: string | null;
  actual_discharge_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface DischargePlanCreate {
  admission_id: string;
  coordinator_id?: string | null;
  discharge_destination?: 'home' | 'skilled_nursing' | 'rehabilitation' | 'hospice' | 'other_hospital' | null;
  post_discharge_needs?: string[] | null;
  medications_prescribed?: string[] | null;
  follow_up_appointments?: string | null;
  discharge_instructions?: string | null;
  planned_discharge_date?: string | null;
}

export interface DischargePlanUpdate {
  status?: 'draft' | 'under_review' | 'approved' | 'executed';
  coordinator_id?: string | null;
  discharge_destination?: 'home' | 'skilled_nursing' | 'rehabilitation' | 'hospice' | 'other_hospital' | null;
  post_discharge_needs?: string[] | null;
  medications_prescribed?: string[] | null;
  follow_up_appointments?: string | null;
  discharge_instructions?: string | null;
  discharge_summary?: string | null;
  planned_discharge_date?: string | null;
  actual_discharge_date?: string | null;
}

export interface PatientsListResponse {
  patients: Patient[];
  total: number;
  page: number;
  page_size: number;
}

export interface PatientsListParams {
  search?: string;
  status?: 'active' | 'discharged' | 'pending';
  ward?: string;
  page?: number;
  page_size?: number;
}

export interface AdmissionsListResponse {
  admissions: Admission[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdmissionsListParams {
  status?: 'pending_assessment' | 'in_progress' | 'ready_for_discharge' | 'discharged';
  ward?: string;
  assigned_to?: string;
  page?: number;
  page_size?: number;
}

export interface AssessmentsListResponse {
  assessments: ClinicalAssessment[];
  total: number;
  page: number;
  page_size: number;
}

export interface AssessmentsListParams {
  admission_id?: string;
  status?: 'pending' | 'in_progress' | 'completed';
  assessed_by?: string;
  page?: number;
  page_size?: number;
}

export interface DischargePlansListResponse {
  discharge_plans: DischargePlan[];
  total: number;
  page: number;
  page_size: number;
}

export interface DischargePlansListParams {
  admission_id?: string;
  status?: 'draft' | 'under_review' | 'approved' | 'executed';
  coordinator_id?: string;
  page?: number;
  page_size?: number;
}

export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'discharged', 'pending'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const ADMISSION_STATUS_OPTIONS = ['pending_assessment', 'in_progress', 'ready_for_discharge', 'discharged'] as const;
export type AdmissionStatus = typeof ADMISSION_STATUS_OPTIONS[number];

export const TRIAGE_LEVEL_OPTIONS = ['emergency', 'urgent', 'semi_urgent', 'non_urgent', 'elective'] as const;
export type TriageLevel = typeof TRIAGE_LEVEL_OPTIONS[number];

export const ASSESSMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type AssessmentStatus = typeof ASSESSMENT_STATUS_OPTIONS[number];

export const DISCHARGE_PLAN_STATUS_OPTIONS = ['draft', 'under_review', 'approved', 'executed'] as const;
export type DischargePlanStatus = typeof DISCHARGE_PLAN_STATUS_OPTIONS[number];

export const DISCHARGE_DESTINATION_OPTIONS = ['home', 'skilled_nursing', 'rehabilitation', 'hospice', 'other_hospital'] as const;
export type DischargeDestination = typeof DISCHARGE_DESTINATION_OPTIONS[number];