export const PATIENT_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'DECEASED'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER', 'UNKNOWN'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const ENCOUNTER_STATUS_OPTIONS = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
export type EncounterStatus = typeof ENCOUNTER_STATUS_OPTIONS[number];
export const ENCOUNTER_TYPE_OPTIONS = ['INPATIENT', 'OUTPATIENT', 'EMERGENCY', 'TELEHEALTH'] as const;
export type EncounterType = typeof ENCOUNTER_TYPE_OPTIONS[number];
export const MEDICATION_STATUS_OPTIONS = ['PENDING', 'VERIFIED', 'ACTIVE', 'COMPLETED', 'DISCONTINUED', 'CANCELLED'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];
export const ROUTE_OPTIONS = ['ORAL', 'IV', 'IM', 'SUBCUTANEOUS', 'TOPICAL', 'INHALATION', 'RECTAL', 'OTHER'] as const;
export type Route = typeof ROUTE_OPTIONS[number];
export const REACTION_TYPE_OPTIONS = ['ALLERGY', 'INTOLERANCE', 'ADVERSE_REACTION'] as const;
export type ReactionType = typeof REACTION_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['MILD', 'MODERATE', 'SEVERE', 'LIFE_THREATENING'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const VERIFICATION_ACTION_OPTIONS = ['APPROVE', 'REJECT'] as const;
export type VerificationAction = typeof VERIFICATION_ACTION_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  ssn: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  ssn?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  ssn?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  status?: PatientStatus;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  sort_by?: 'last_name' | 'created_at' | 'mrn';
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
export interface AllergyResponse {
  id: string;
  patient_id: string;
  allergen: string;
  reaction_type: ReactionType;
  severity: Severity;
  reaction_description: string | null;
  onset_date: string | null;
  created_at: string;
}
export interface AllergyCreate {
  allergen: string;
  reaction_type: ReactionType;
  severity: Severity;
  reaction_description?: string | null;
  onset_date?: string | null;
}
export interface AllergyListResponse {
  items: AllergyResponse[];
}
export interface EncounterResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  encounter_type: EncounterType;
  encounter_date: string;
  chief_complaint: string;
  attending_physician: string | null;
  department: string | null;
  status: EncounterStatus;
  discharge_date: string | null;
  discharge_disposition: string | null;
  clinical_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface EncounterCreate {
  patient_id: string;
  encounter_type: EncounterType;
  encounter_date: string;
  chief_complaint: string;
  attending_physician?: string | null;
  department?: string | null;
}
export interface EncounterUpdate {
  encounter_type?: EncounterType;
  chief_complaint?: string;
  attending_physician?: string | null;
  department?: string | null;
  status?: EncounterStatus;
  discharge_date?: string | null;
  discharge_disposition?: string | null;
  clinical_notes?: string | null;
}
export interface EncounterListParams {
  patient_id?: string;
  status?: EncounterStatus;
  encounter_type?: EncounterType;
  sort_by?: 'encounter_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EncounterListResponse {
  items: EncounterResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface VitalSignsResponse {
  id: string;
  encounter_id: string;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  heart_rate: number | null;
  respiratory_rate: number | null;
  temperature: number | null;
  oxygen_saturation: number | null;
  weight_kg: number | null;
  height_cm: number | null;
  bmi: number | null;
  pain_score: number | null;
  notes: string | null;
  recorded_at: string;
}
export interface VitalSignsCreate {
  blood_pressure_systolic?: number | null;
  blood_pressure_diastolic?: number | null;
  heart_rate?: number | null;
  respiratory_rate?: number | null;
  temperature?: number | null;
  oxygen_saturation?: number | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  pain_score?: number | null;
  notes?: string | null;
}
export interface VitalSignsListResponse {
  items: VitalSignsResponse[];
}
export interface MedicationOrderResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  encounter_id: string;
  medication_name: string;
  rxnorm_code: string | null;
  dosage: string;
  dosage_unit: string | null;
  route: Route;
  frequency: string;
  start_date: string | null;
  end_date: string | null;
  instructions: string | null;
  ordering_physician: string | null;
  status: MedicationStatus;
  verified_by: string | null;
  verified_at: string | null;
  has_allergy_alert: boolean;
  allergy_alert_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface MedicationOrderCreate {
  patient_id: string;
  encounter_id: string;
  medication_name: string;
  rxnorm_code?: string | null;
  dosage: string;
  dosage_unit?: string | null;
  route: Route;
  frequency: string;
  start_date?: string | null;
  end_date?: string | null;
  instructions?: string | null;
  ordering_physician?: string | null;
}
export interface MedicationOrderUpdate {
  dosage?: string;
  dosage_unit?: string | null;
  route?: Route;
  frequency?: string;
  end_date?: string | null;
  instructions?: string | null;
  status?: MedicationStatus;
}
export interface MedicationOrderListParams {
  patient_id?: string;
  encounter_id?: string;
  status?: MedicationStatus;
  sort_by?: 'order_date' | 'medication_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MedicationOrderListResponse {
  items: MedicationOrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MedicationVerification {
  verified_by: string;
  verification_action: VerificationAction;
  verification_notes?: string | null;
}
export interface DashboardStats {
  total_patients: number;
  active_encounters: number;
  pending_medication_orders: number;
  completed_encounters_today: number;
  recent_encounters: EncounterResponse[];
}