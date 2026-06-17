export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  chief_complaint: string;
  allergies: string;
  triage_level: number;
  triage_notes: string;
  status: PatientStatus;
  vital_heart_rate: number;
  vital_blood_pressure: string;
  vital_temperature: number;
  vital_oxygen_saturation: number;
  bed_id: string | null;
  bed_number: string | null;
  arrival_time: string;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender?: Gender;
  phone?: string;
  chief_complaint: string;
  allergies?: string;
  triage_level?: number;
  vital_heart_rate?: number;
  vital_blood_pressure?: string;
  vital_temperature?: number;
  vital_oxygen_saturation?: number;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  chief_complaint?: string;
  allergies?: string;
  status?: PatientStatus;
  vital_heart_rate?: number;
  vital_blood_pressure?: string;
  vital_temperature?: number;
  vital_oxygen_saturation?: number;
}
export interface TriageUpdate {
  triage_level: number;
  triage_notes?: string;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface PatientListParams {
  search?: string;
  triage_level?: number;
  status?: PatientStatus;
  sort_by?: 'arrival_time' | 'triage_level' | 'name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['waiting', 'in_treatment', 'admitted', 'discharged'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export interface BedResponse {
  id: string;
  bed_number: string;
  zone: BedZone;
  status: BedStatus;
  has_monitoring: boolean;
  has_oxygen: boolean;
  patient_id: string | null;
  patient_name: string | null;
  patient_triage_level: number | null;
  assigned_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface BedCreate {
  bed_number: string;
  zone: BedZone;
  has_monitoring?: boolean;
  has_oxygen?: boolean;
}
export interface BedUpdate {
  zone?: BedZone;
  status?: BedStatus;
  has_monitoring?: boolean;
  has_oxygen?: boolean;
}
export interface BedListResponse {
  items: BedResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface BedListParams {
  status?: BedStatus;
  zone?: BedZone;
  page?: number;
  page_size?: number;
}
export const BED_ZONE_OPTIONS = ['trauma', 'general', 'pediatric', 'isolation'] as const;
export type BedZone = typeof BED_ZONE_OPTIONS[number];
export const BED_STATUS_OPTIONS = ['available', 'occupied', 'cleaning', 'maintenance'] as const;
export type BedStatus = typeof BED_STATUS_OPTIONS[number];
export interface MedicationOrderResponse {
  id: string;
  order_number: string;
  patient_id: string;
  patient_name: string;
  medication_name: string;
  dosage: string;
  route: MedicationRoute;
  frequency: string;
  status: MedicationStatus;
  ordered_by: string;
  administered_by: string | null;
  administered_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface MedicationOrderCreate {
  patient_id: string;
  medication_name: string;
  dosage: string;
  route: MedicationRoute;
  frequency: string;
  ordered_by?: string;
  notes?: string;
}
export interface MedicationOrderUpdate {
  dosage?: string;
  route?: MedicationRoute;
  frequency?: string;
  status?: MedicationStatus;
  notes?: string;
}
export interface MedicationListResponse {
  items: MedicationOrderResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface MedicationListParams {
  patient_id?: string;
  status?: MedicationStatus;
  page?: number;
  page_size?: number;
}
export const MEDICATION_ROUTE_OPTIONS = ['oral', 'iv', 'im', 'subcutaneous', 'topical', 'inhalation'] as const;
export type MedicationRoute = typeof MEDICATION_ROUTE_OPTIONS[number];
export const MEDICATION_STATUS_OPTIONS = ['pending', 'dispensed', 'administered', 'cancelled'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];
export interface DashboardStats {
  total_patients: number;
  patients_waiting: number;
  patients_in_treatment: number;
  beds_available: number;
  beds_total: number;
  beds_occupied: number;
  pending_medications: number;
  critical_patients: number;
  average_wait_time_minutes: number;
}
export interface AdministerMedicationInput {
  administered_by: string;
  notes?: string;
}
export interface AssignBedInput {
  patient_id: string;
}