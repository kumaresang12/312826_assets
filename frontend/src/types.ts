export interface Bed {
  id: string;
  bed_number: string;
  ward: string;
  room_number: string;
  status: BedStatus;
  is_isolation: boolean;
  patient_id: string | null;
  patient_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export const BED_STATUS_OPTIONS = ['occupied', 'vacant', 'maintenance', 'reserved'] as const;
export type BedStatus = typeof BED_STATUS_OPTIONS[number];
export interface BedCreate {
  bed_number: string;
  ward: string;
  room_number: string;
  status?: BedStatus;
  is_isolation?: boolean;
  patient_id?: string | null;
  notes?: string | null;
}
export interface BedUpdate {
  status?: BedStatus;
  is_isolation?: boolean;
  patient_id?: string | null;
  notes?: string | null;
}
export interface BedListResponse {
  items: Bed[];
  total: number;
  page: number;
  page_size: number;
}
export interface BedListParams {
  status?: string;
  ward?: string;
  is_isolation?: boolean;
  page?: number;
  page_size?: number;
}
export interface BedStats {
  total_beds: number;
  occupied: number;
  vacant: number;
  maintenance: number;
  reserved: number;
  occupancy_rate: number;
  isolation_beds_total: number;
  isolation_beds_occupied: number;
}
export interface Patient {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  status: PatientStatus;
  admission_date: string;
  diagnosis: string;
  allergies: string | null;
  acuity_level: number;
  attending_physician: string;
  bed_id: string | null;
  bed_number: string | null;
  created_at: string;
  updated_at: string;
}
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['admitted', 'discharged', 'pending_discharge'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  diagnosis: string;
  allergies?: string | null;
  acuity_level: number;
  attending_physician: string;
  bed_id?: string | null;
}
export interface PatientUpdate {
  diagnosis?: string;
  allergies?: string | null;
  acuity_level?: number;
  attending_physician?: string;
  status?: PatientStatus;
  bed_id?: string | null;
}
export interface PatientListResponse {
  items: Patient[];
  total: number;
  page: number;
  page_size: number;
}
export interface PatientListParams {
  status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface Medication {
  id: string;
  patient_id: string;
  patient_name: string;
  drug_name: string;
  dosage: string;
  route: MedicationRoute;
  scheduled_time: string;
  administered_time: string | null;
  status: MedicationStatus;
  administered_by: string | null;
  notes: string | null;
  is_controlled: boolean;
  created_at: string;
  updated_at: string;
}
export const MEDICATION_ROUTE_OPTIONS = ['oral', 'iv', 'im', 'subcutaneous', 'topical', 'inhaled'] as const;
export type MedicationRoute = typeof MEDICATION_ROUTE_OPTIONS[number];
export const MEDICATION_STATUS_OPTIONS = ['scheduled', 'administered', 'missed', 'held'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];
export interface MedicationCreate {
  patient_id: string;
  drug_name: string;
  dosage: string;
  route: MedicationRoute;
  scheduled_time: string;
  is_controlled?: boolean;
  notes?: string | null;
}
export interface MedicationUpdate {
  status?: MedicationStatus;
  administered_time?: string | null;
  administered_by?: string | null;
  notes?: string | null;
}
export interface MedicationListResponse {
  items: Medication[];
  total: number;
  page: number;
  page_size: number;
}
export interface MedicationListParams {
  patient_id?: string;
  status?: string;
  date?: string;
  page?: number;
  page_size?: number;
}
export interface Round {
  id: string;
  patient_id: string;
  patient_name: string;
  nurse_name: string;
  round_time: string;
  temperature: number | null;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  heart_rate: number | null;
  respiratory_rate: number | null;
  oxygen_saturation: number | null;
  pain_level: number | null;
  assessment_notes: string | null;
  has_alerts: boolean;
  alert_details: string | null;
  created_at: string;
  updated_at: string;
}
export interface RoundCreate {
  patient_id: string;
  nurse_name: string;
  round_time: string;
  temperature?: number | null;
  blood_pressure_systolic?: number | null;
  blood_pressure_diastolic?: number | null;
  heart_rate?: number | null;
  respiratory_rate?: number | null;
  oxygen_saturation?: number | null;
  pain_level?: number | null;
  assessment_notes?: string | null;
}
export interface RoundUpdate {
  temperature?: number | null;
  blood_pressure_systolic?: number | null;
  blood_pressure_diastolic?: number | null;
  heart_rate?: number | null;
  respiratory_rate?: number | null;
  oxygen_saturation?: number | null;
  pain_level?: number | null;
  assessment_notes?: string | null;
}
export interface RoundListResponse {
  items: Round[];
  total: number;
  page: number;
  page_size: number;
}
export interface RoundListParams {
  patient_id?: string;
  nurse_id?: string;
  date?: string;
  has_alerts?: boolean;
  page?: number;
  page_size?: number;
}
export interface Discharge {
  id: string;
  patient_id: string;
  patient_name: string;
  status: DischargeStatus;
  planned_date: string;
  actual_date: string | null;
  discharge_diagnosis: string;
  discharge_instructions: string | null;
  follow_up_appointment: string | null;
  medication_reconciled: boolean;
  insurance_cleared: boolean;
  transport_arranged: boolean;
  discharge_summary: string | null;
  created_at: string;
  updated_at: string;
}
export const DISCHARGE_STATUS_OPTIONS = ['pending', 'ready', 'completed', 'cancelled'] as const;
export type DischargeStatus = typeof DISCHARGE_STATUS_OPTIONS[number];
export interface DischargeCreate {
  patient_id: string;
  planned_date: string;
  discharge_diagnosis: string;
  discharge_instructions?: string | null;
  follow_up_appointment?: string | null;
}
export interface DischargeUpdate {
  status?: DischargeStatus;
  planned_date?: string;
  actual_date?: string | null;
  discharge_diagnosis?: string;
  discharge_instructions?: string | null;
  follow_up_appointment?: string | null;
  medication_reconciled?: boolean;
  insurance_cleared?: boolean;
  transport_arranged?: boolean;
  discharge_summary?: string | null;
}
export interface DischargeListResponse {
  items: Discharge[];
  total: number;
  page: number;
  page_size: number;
}
export interface DischargeListParams {
  patient_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}