export const GENDER_OPTIONS = ['male', 'female', 'other', 'unknown'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['waiting', 'in_treatment', 'admitted', 'discharged'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const BED_STATUS_OPTIONS = ['available', 'occupied', 'cleaning', 'maintenance'] as const;
export type BedStatus = typeof BED_STATUS_OPTIONS[number];
export const BED_TYPE_OPTIONS = ['standard', 'isolation', 'trauma', 'pediatric'] as const;
export type BedType = typeof BED_TYPE_OPTIONS[number];
export const MEDICATION_ROUTE_OPTIONS = ['oral', 'iv', 'im', 'subcutaneous', 'topical', 'inhalation'] as const;
export type MedicationRoute = typeof MEDICATION_ROUTE_OPTIONS[number];
export const MEDICATION_STATUS_OPTIONS = ['pending', 'verified', 'administered', 'cancelled'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];
export const HANDOFF_STATUS_OPTIONS = ['pending', 'acknowledged', 'completed'] as const;
export type HandoffStatus = typeof HANDOFF_STATUS_OPTIONS[number];
export const SORT_BY_OPTIONS = ['arrival_time', 'triage_level', 'last_name'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender?: Gender;
  chief_complaint: string;
  allergies?: string;
  triage_level?: number;
  heart_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  temperature?: number;
  respiratory_rate?: number;
  oxygen_saturation?: number;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  chief_complaint?: string;
  allergies?: string;
  status?: PatientStatus;
  heart_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  temperature?: number;
  respiratory_rate?: number;
  oxygen_saturation?: number;
}
export interface TriageUpdate {
  triage_level: number;
  triage_notes?: string;
  heart_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  temperature?: number;
  respiratory_rate?: number;
  oxygen_saturation?: number;
}
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  chief_complaint: string;
  allergies: string | null;
  triage_level: number;
  triage_notes: string | null;
  status: PatientStatus;
  heart_rate: number | null;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  temperature: number | null;
  respiratory_rate: number | null;
  oxygen_saturation: number | null;
  bed_id: string | null;
  bed_number: string | null;
  arrival_time: string;
  created_at: string;
  updated_at: string;
}
export interface PatientListParams {
  search?: string;
  triage_level?: number;
  status?: PatientStatus;
  sort_by?: SortBy;
  order?: Order;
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
export interface BedCreate {
  bed_number: string;
  zone: string;
  bed_type: BedType;
}
export interface BedUpdate {
  zone?: string;
  bed_type?: BedType;
  status?: BedStatus;
}
export interface BedResponse {
  id: string;
  bed_number: string;
  zone: string;
  bed_type: BedType;
  status: BedStatus;
  patient_id: string | null;
  patient_name: string | null;
  patient_triage_level: number | null;
  occupied_since: string | null;
  created_at: string;
  updated_at: string;
}
export interface BedListParams {
  status?: BedStatus;
  bed_type?: BedType;
  zone?: string;
  page?: number;
  page_size?: number;
}
export interface BedListResponse {
  items: BedResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MedicationOrderCreate {
  patient_id: string;
  medication_name: string;
  dosage: string;
  route: MedicationRoute;
  frequency: string;
  ordered_by: string;
  instructions?: string;
}
export interface MedicationOrderUpdate {
  dosage?: string;
  route?: MedicationRoute;
  frequency?: string;
  instructions?: string;
  status?: MedicationStatus;
}
export interface MedicationOrderResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  medication_name: string;
  dosage: string;
  route: MedicationRoute;
  frequency: string;
  ordered_by: string;
  instructions: string | null;
  status: MedicationStatus;
  administered_by: string | null;
  administered_at: string | null;
  barcode_verified: boolean | null;
  created_at: string;
  updated_at: string;
}
export interface MedicationListParams {
  patient_id?: string;
  status?: MedicationStatus;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface MedicationListResponse {
  items: MedicationOrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AdministerMedicationRequest {
  administered_by: string;
  barcode_verified: boolean;
  notes?: string;
}
export interface HandoffCreate {
  patient_id: string;
  from_provider: string;
  to_provider: string;
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
}
export interface HandoffUpdate {
  situation?: string;
  background?: string;
  assessment?: string;
  recommendation?: string;
}
export interface HandoffResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  from_provider: string;
  to_provider: string;
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
  status: HandoffStatus;
  acknowledged_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface HandoffListParams {
  patient_id?: string;
  status?: HandoffStatus;
  page?: number;
  page_size?: number;
}
export interface HandoffListResponse {
  items: HandoffResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PatientsByTriageLevel {
  level_1: number;
  level_2: number;
  level_3: number;
  level_4: number;
  level_5: number;
}
export interface DashboardStats {
  total_patients: number;
  waiting_patients: number;
  in_treatment_patients: number;
  total_beds: number;
  available_beds: number;
  occupied_beds: number;
  pending_medications: number;
  pending_handoffs: number;
  patients_by_triage_level: PatientsByTriageLevel;
  average_wait_time_minutes: number;
}