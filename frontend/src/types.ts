export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender?: 'male' | 'female' | 'other';
  chief_complaint: string;
  allergies?: string;
  status: 'waiting' | 'in_treatment' | 'admitted' | 'discharged';
  triage_level: number | null;
  assigned_bed_id: string | null;
  assigned_bed_number: string | null;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  arrival_time: string;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender?: 'male' | 'female' | 'other';
  chief_complaint: string;
  allergies?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface PatientUpdate {
  chief_complaint?: string;
  allergies?: string;
  status?: 'waiting' | 'in_treatment' | 'admitted' | 'discharged';
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface PatientListParams {
  search?: string;
  triage_level?: number;
  status?: 'waiting' | 'in_treatment' | 'admitted' | 'discharged';
  sort_by?: 'arrival_time' | 'triage_level' | 'name';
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
export interface TriageAssessmentCreate {
  esi_level: number;
  blood_pressure_systolic: number;
  blood_pressure_diastolic: number;
  heart_rate: number;
  respiratory_rate: number;
  temperature: number;
  oxygen_saturation: number;
  pain_level?: number;
  notes?: string;
}
export interface TriageAssessmentResponse {
  id: string;
  patient_id: string;
  esi_level: number;
  blood_pressure_systolic: number;
  blood_pressure_diastolic: number;
  heart_rate: number;
  respiratory_rate: number;
  temperature: number;
  oxygen_saturation: number;
  pain_level?: number;
  notes?: string;
  assessed_by?: string;
  created_at: string;
}
export interface BedResponse {
  id: string;
  bed_number: string;
  zone: 'trauma' | 'critical' | 'general' | 'pediatric' | 'isolation';
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance';
  is_isolation: boolean;
  current_patient_id: string | null;
  current_patient_name: string | null;
  occupied_since: string | null;
  created_at: string;
  updated_at: string;
}
export interface BedCreate {
  bed_number: string;
  zone: 'trauma' | 'critical' | 'general' | 'pediatric' | 'isolation';
  is_isolation?: boolean;
}
export interface BedUpdate {
  status?: 'available' | 'occupied' | 'cleaning' | 'maintenance';
  zone?: 'trauma' | 'critical' | 'general' | 'pediatric' | 'isolation';
  is_isolation?: boolean;
}
export interface BedListParams {
  status?: 'available' | 'occupied' | 'cleaning' | 'maintenance';
  zone?: 'trauma' | 'critical' | 'general' | 'pediatric' | 'isolation';
  page?: number;
  page_size?: number;
}
export interface BedListResponse {
  items: BedResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface MedicationOrderResponse {
  id: string;
  patient_id: string;
  patient_name?: string;
  medication_name: string;
  dosage: string;
  route: 'oral' | 'iv' | 'im' | 'subcutaneous' | 'topical' | 'inhalation';
  frequency: string;
  instructions?: string;
  status: 'pending' | 'verified' | 'administered' | 'cancelled';
  ordered_by?: string;
  administered_by: string | null;
  administered_at: string | null;
  barcode_verified: boolean | null;
  created_at: string;
  updated_at: string;
}
export interface MedicationOrderCreate {
  patient_id: string;
  medication_name: string;
  dosage: string;
  route: 'oral' | 'iv' | 'im' | 'subcutaneous' | 'topical' | 'inhalation';
  frequency: string;
  instructions?: string;
  ordered_by?: string;
}
export interface MedicationOrderUpdate {
  dosage?: string;
  frequency?: string;
  instructions?: string;
  status?: 'pending' | 'verified' | 'administered' | 'cancelled';
}
export interface MedicationListParams {
  patient_id?: string;
  status?: 'pending' | 'verified' | 'administered' | 'cancelled';
  page?: number;
  page_size?: number;
}
export interface MedicationListResponse {
  items: MedicationOrderResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AdministerMedicationInput {
  administered_by: string;
  barcode_verified: boolean;
  notes?: string;
}
export interface AssignBedInput {
  patient_id: string;
}
export interface DashboardStats {
  total_patients: number;
  patients_waiting: number;
  patients_in_treatment: number;
  beds_available: number;
  beds_occupied: number;
  beds_cleaning: number;
  critical_patients: number;
  pending_medications: number;
  patients_by_triage: {
    level_1: number;
    level_2: number;
    level_3: number;
    level_4: number;
    level_5: number;
  };
}
export const PATIENT_STATUS_OPTIONS = ['waiting', 'in_treatment', 'admitted', 'discharged'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const BED_STATUS_OPTIONS = ['available', 'occupied', 'cleaning', 'maintenance'] as const;
export type BedStatus = typeof BED_STATUS_OPTIONS[number];
export const ZONE_OPTIONS = ['trauma', 'critical', 'general', 'pediatric', 'isolation'] as const;
export type Zone = typeof ZONE_OPTIONS[number];
export const MEDICATION_STATUS_OPTIONS = ['pending', 'verified', 'administered', 'cancelled'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];
export const ROUTE_OPTIONS = ['oral', 'iv', 'im', 'subcutaneous', 'topical', 'inhalation'] as const;
export type Route = typeof ROUTE_OPTIONS[number];
export const TRIAGE_LEVELS = [1, 2, 3, 4, 5] as const;