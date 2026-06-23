export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const CONSULTATION_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type ConsultationStatus = typeof CONSULTATION_STATUS_OPTIONS[number];
export const VISIT_TYPE_OPTIONS = ['new_patient', 'follow_up', 'urgent', 'routine'] as const;
export type VisitType = typeof VISIT_TYPE_OPTIONS[number];
export const PRESCRIPTION_STATUS_OPTIONS = ['active', 'completed', 'cancelled', 'expired'] as const;
export type PrescriptionStatus = typeof PRESCRIPTION_STATUS_OPTIONS[number];
export const MEDICATION_FORM_OPTIONS = ['tablet', 'capsule', 'liquid', 'injection', 'topical', 'inhaler', 'patch', 'other'] as const;
export type MedicationForm = typeof MEDICATION_FORM_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string;
  address: string;
  allergies: string;
  medical_conditions: string;
  status: PatientStatus;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email?: string;
  address?: string;
  allergies?: string;
  medical_conditions?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  allergies?: string;
  medical_conditions?: string;
  status?: PatientStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  sort_by?: 'last_name' | 'created_at' | 'date_of_birth';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface VitalsResponse {
  id: string;
  consultation_id: string;
  blood_pressure_systolic: number;
  blood_pressure_diastolic: number;
  heart_rate: number;
  temperature: number;
  oxygen_saturation: number;
  weight: number;
  height: number;
  respiratory_rate: number;
  recorded_at: string;
}
export interface VitalsCreate {
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  heart_rate?: number;
  temperature?: number;
  oxygen_saturation?: number;
  weight?: number;
  height?: number;
  respiratory_rate?: number;
}
export interface ConsultationResponse {
  id: string;
  consultation_number: string;
  patient_id: string;
  patient_name: string;
  visit_type: VisitType;
  status: ConsultationStatus;
  chief_complaint: string;
  scheduled_at: string;
  subjective_notes: string;
  objective_notes: string;
  assessment: string;
  plan: string;
  diagnosis_codes: string;
  vitals: VitalsResponse | null;
  created_at: string;
  updated_at: string;
}
export interface ConsultationCreate {
  patient_id: string;
  visit_type: VisitType;
  chief_complaint: string;
  scheduled_at?: string;
  subjective_notes?: string;
  objective_notes?: string;
  assessment?: string;
  plan?: string;
  diagnosis_codes?: string;
}
export interface ConsultationUpdate {
  status?: ConsultationStatus;
  chief_complaint?: string;
  subjective_notes?: string;
  objective_notes?: string;
  assessment?: string;
  plan?: string;
  diagnosis_codes?: string;
}
export interface ConsultationListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: ConsultationStatus;
  visit_type?: VisitType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'scheduled_at' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ConsultationListResponse {
  items: ConsultationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface PrescriptionResponse {
  id: string;
  prescription_number: string;
  patient_id: string;
  patient_name: string;
  consultation_id: string;
  medication_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  quantity: number;
  refills: number;
  refills_remaining: number;
  instructions: string;
  status: PrescriptionStatus;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}
export interface PrescriptionCreate {
  patient_id: string;
  consultation_id?: string;
  medication_id: string;
  dosage: string;
  frequency: string;
  quantity: number;
  refills?: number;
  instructions?: string;
  start_date?: string;
  end_date?: string;
}
export interface PrescriptionUpdate {
  status?: PrescriptionStatus;
  dosage?: string;
  frequency?: string;
  quantity?: number;
  refills?: number;
  instructions?: string;
  end_date?: string;
}
export interface PrescriptionListParams {
  patient_id?: string;
  consultation_id?: string;
  status?: PrescriptionStatus;
  search?: string;
  sort_by?: 'created_at' | 'medication_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PrescriptionListResponse {
  items: PrescriptionResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface MedicationResponse {
  id: string;
  name: string;
  generic_name: string;
  category: string;
  form: MedicationForm;
  strength: string;
  manufacturer: string;
  contraindications: string;
  side_effects: string;
  interactions: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface MedicationCreate {
  name: string;
  generic_name: string;
  category: string;
  form?: MedicationForm;
  strength?: string;
  manufacturer?: string;
  contraindications?: string;
  side_effects?: string;
  interactions?: string;
}
export interface MedicationUpdate {
  name?: string;
  generic_name?: string;
  category?: string;
  form?: MedicationForm;
  strength?: string;
  manufacturer?: string;
  contraindications?: string;
  side_effects?: string;
  interactions?: string;
  is_active?: boolean;
}
export interface MedicationListParams {
  search?: string;
  category?: string;
  page?: number;
  page_size?: number;
}
export interface MedicationListResponse {
  items: MedicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface PatientSummary {
  patient: PatientResponse;
  active_medications_count: number;
  recent_consultations: ConsultationResponse[];
  active_prescriptions: PrescriptionResponse[];
}
export interface DashboardStats {
  total_patients: number;
  active_patients: number;
  consultations_today: number;
  consultations_this_week: number;
  pending_consultations: number;
  active_prescriptions: number;
  recent_consultations: ConsultationResponse[];
}