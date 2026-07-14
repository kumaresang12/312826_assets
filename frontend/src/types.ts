export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PatientRequest {
  first_name: string;
  last_name: string;
  middle_name: string | null;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other' | 'unknown';
  phone: string | null;
  email: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other' | 'unknown';
  phone: string | null;
  email: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  admission_status: 'admitted' | 'discharged' | 'pending_discharge';
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  admission_status?: 'admitted' | 'discharged' | 'pending_discharge';
  ward?: string;
  sort_by?: 'created_at' | 'last_name' | 'mrn' | 'admission_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdmissionRequest {
  patient_id: string;
  admission_source: 'emergency_room' | 'physician_referral' | 'transfer' | 'direct_admit' | 'other';
  chief_complaint: string;
  attending_physician: string | null;
  ward: string | null;
  bed_number: string | null;
  admission_notes: string | null;
}

export interface AdmissionResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  admission_date: string;
  admission_source: 'emergency_room' | 'physician_referral' | 'transfer' | 'direct_admit' | 'other';
  chief_complaint: string;
  attending_physician: string | null;
  ward: string | null;
  bed_number: string | null;
  admission_notes: string | null;
  status: 'active' | 'pending_discharge' | 'discharged';
  discharge_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdmissionListParams {
  status?: 'active' | 'pending_discharge' | 'discharged';
  ward?: string;
  patient_id?: string;
  sort_by?: 'admission_date' | 'patient_name' | 'bed_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AdmissionListResponse {
  admissions: AdmissionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ClinicalAssessmentRequest {
  patient_id: string;
  admission_id: string | null;
  assessment_type: 'initial' | 'ongoing' | 'discharge';
  temperature: number | null;
  heart_rate: number | null;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  respiratory_rate: number | null;
  oxygen_saturation: number | null;
  allergies: string[] | null;
  no_known_allergies: boolean;
  current_medications: string[] | null;
  medical_history: string | null;
  language_needs: string | null;
  mobility_status: 'independent' | 'assistance_needed' | 'immobile' | null;
  fall_risk_score: number | null;
  assessment_notes: string | null;
}

export interface ClinicalAssessmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  admission_id: string | null;
  assessment_type: 'initial' | 'ongoing' | 'discharge';
  assessment_date: string;
  temperature: number | null;
  heart_rate: number | null;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  respiratory_rate: number | null;
  oxygen_saturation: number | null;
  allergies: string[] | null;
  no_known_allergies: boolean;
  current_medications: string[] | null;
  medical_history: string | null;
  language_needs: string | null;
  mobility_status: 'independent' | 'assistance_needed' | 'immobile' | null;
  fall_risk_score: number | null;
  assessment_notes: string | null;
  assessed_by: string;
  created_at: string;
  updated_at: string;
}

export interface ClinicalAssessmentListParams {
  patient_id?: string;
  admission_id?: string;
  assessment_type?: 'initial' | 'ongoing' | 'discharge';
  sort_by?: 'created_at' | 'assessment_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClinicalAssessmentListResponse {
  assessments: ClinicalAssessmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DischargePlanRequest {
  patient_id: string;
  admission_id: string | null;
  discharge_destination: 'home' | 'skilled_nursing' | 'rehab_facility' | 'home_health' | 'hospice' | 'other';
  target_discharge_date: string | null;
  discharge_barriers: string[] | null;
  post_discharge_needs: string[] | null;
  discharge_medications: string[] | null;
  follow_up_appointments: string[] | null;
  discharge_instructions: string | null;
  transportation_arranged: boolean;
  equipment_needed: string[] | null;
  plan_notes: string | null;
}

export interface DischargePlanResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  admission_id: string | null;
  discharge_destination: 'home' | 'skilled_nursing' | 'rehab_facility' | 'home_health' | 'hospice' | 'other';
  target_discharge_date: string | null;
  discharge_barriers: string[] | null;
  post_discharge_needs: string[] | null;
  discharge_medications: string[] | null;
  follow_up_appointments: string[] | null;
  discharge_instructions: string | null;
  transportation_arranged: boolean;
  equipment_needed: string[] | null;
  plan_notes: string | null;
  status: 'draft' | 'in_progress' | 'ready' | 'completed';
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface DischargePlanListParams {
  patient_id?: string;
  status?: 'draft' | 'in_progress' | 'ready' | 'completed';
  sort_by?: 'created_at' | 'target_discharge_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DischargePlanListResponse {
  discharge_plans: DischargePlanResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface VerifyPatientRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  address: string;
}

export interface VerifyPatientResponse {
  matches: PatientResponse[];
  verification_score: number;
}

export interface HealthResponse {
  status: string;
}

export const GENDER_OPTIONS = ['male', 'female', 'other', 'unknown'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const ADMISSION_STATUS_OPTIONS = ['admitted', 'discharged', 'pending_discharge'] as const;
export type AdmissionStatus = typeof ADMISSION_STATUS_OPTIONS[number];

export const ADMISSION_SOURCE_OPTIONS = ['emergency_room', 'physician_referral', 'transfer', 'direct_admit', 'other'] as const;
export type AdmissionSource = typeof ADMISSION_SOURCE_OPTIONS[number];

export const STATUS_OPTIONS = ['active', 'pending_discharge', 'discharged'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const ASSESSMENT_TYPE_OPTIONS = ['initial', 'ongoing', 'discharge'] as const;
export type AssessmentType = typeof ASSESSMENT_TYPE_OPTIONS[number];

export const MOBILITY_STATUS_OPTIONS = ['independent', 'assistance_needed', 'immobile'] as const;
export type MobilityStatus = typeof MOBILITY_STATUS_OPTIONS[number];

export const DISCHARGE_DESTINATION_OPTIONS = ['home', 'skilled_nursing', 'rehab_facility', 'home_health', 'hospice', 'other'] as const;
export type DischargeDestination = typeof DISCHARGE_DESTINATION_OPTIONS[number];

export const DISCHARGE_STATUS_OPTIONS = ['draft', 'in_progress', 'ready', 'completed'] as const;
export type DischargeStatus = typeof DISCHARGE_STATUS_OPTIONS[number];