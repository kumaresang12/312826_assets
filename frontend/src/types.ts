export const BED_STATUS_OPTIONS = ['occupied', 'vacant', 'maintenance', 'reserved'] as const;
export type BedStatus = typeof BED_STATUS_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['admitted', 'discharged', 'pending_discharge'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const MEDICATION_STATUS_OPTIONS = ['scheduled', 'administered', 'missed', 'refused', 'held'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];
export const MEDICATION_ROUTE_OPTIONS = ['oral', 'iv', 'im', 'subcutaneous', 'topical', 'inhalation'] as const;
export type MedicationRoute = typeof MEDICATION_ROUTE_OPTIONS[number];
export const DISCHARGE_STATUS_OPTIONS = ['initiated', 'in_progress', 'pending_approval', 'approved', 'completed'] as const;
export type DischargeStatus = typeof DISCHARGE_STATUS_OPTIONS[number];
export interface BedResponse {
  id: string;
  bed_number: string;
  ward: string;
  room_number: string;
  status: BedStatus;
  patient_id: string | null;
  patient_name: string | null;
  is_isolation: boolean;
  notes: string | null;
  last_cleaned_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface BedCreate {
  bed_number: string;
  ward: string;
  room_number: string;
  is_isolation?: boolean;
  notes?: string;
}
export interface BedUpdate {
  status?: BedStatus;
  patient_id?: string | null;
  is_isolation?: boolean;
  notes?: string;
}
export interface BedListResponse {
  items: BedResponse[];
  total: number;
  page: number;
  page_size: number;
  occupancy_rate: number;
}
export interface BedListParams {
  status?: string;
  ward?: string;
  is_isolation?: boolean;
  page?: number;
  page_size?: number;
}
export interface PatientResponse {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  medical_record_number: string;
  allergies: string | null;
  diagnosis: string;
  acuity_level: number;
  bed_id: string | null;
  bed_number: string | null;
  ward: string | null;
  status: PatientStatus;
  attending_physician: string;
  admission_date: string;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  medical_record_number: string;
  allergies?: string | null;
  diagnosis?: string;
  acuity_level?: number;
  bed_id?: string | null;
  attending_physician?: string;
}
export interface PatientUpdate {
  allergies?: string | null;
  diagnosis?: string;
  acuity_level?: number;
  bed_id?: string | null;
  status?: PatientStatus;
  attending_physician?: string;
}
export interface PatientListResponse {
  items: PatientResponse[];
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
export interface MedicationAdministrationResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  medication_name: string;
  dosage: string;
  route: MedicationRoute;
  scheduled_time: string;
  administered_time: string | null;
  administered_by: string | null;
  status: MedicationStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface MedicationAdministrationCreate {
  patient_id: string;
  medication_name: string;
  dosage: string;
  route: MedicationRoute;
  scheduled_time: string;
  administered_time?: string | null;
  administered_by?: string | null;
  status?: MedicationStatus;
  notes?: string | null;
}
export interface MedicationAdministrationUpdate {
  administered_time?: string | null;
  administered_by?: string | null;
  status?: MedicationStatus;
  notes?: string | null;
}
export interface MedicationListResponse {
  items: MedicationAdministrationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface MedicationListParams {
  patient_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface NurseRoundResponse {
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
  has_abnormal_findings: boolean;
  created_at: string;
  updated_at: string;
}
export interface NurseRoundCreate {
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
  has_abnormal_findings?: boolean;
}
export interface NurseRoundUpdate {
  temperature?: number | null;
  blood_pressure_systolic?: number | null;
  blood_pressure_diastolic?: number | null;
  heart_rate?: number | null;
  respiratory_rate?: number | null;
  oxygen_saturation?: number | null;
  pain_level?: number | null;
  assessment_notes?: string | null;
  has_abnormal_findings?: boolean;
}
export interface NurseRoundListResponse {
  items: NurseRoundResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface NurseRoundListParams {
  patient_id?: string;
  nurse_id?: string;
  date_from?: string;
  date_to?: string;
  has_abnormal_findings?: boolean;
  page?: number;
  page_size?: number;
}
export interface DischargePlanResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  estimated_discharge_date: string;
  actual_discharge_date: string | null;
  discharge_instructions: string | null;
  follow_up_appointments: string | null;
  medication_reconciliation: string | null;
  insurance_cleared: boolean;
  status: DischargeStatus;
  created_at: string;
  updated_at: string;
}
export interface DischargePlanCreate {
  patient_id: string;
  estimated_discharge_date: string;
  discharge_instructions?: string | null;
  follow_up_appointments?: string | null;
  medication_reconciliation?: string | null;
  insurance_cleared?: boolean;
  status?: DischargeStatus;
}
export interface DischargePlanUpdate {
  estimated_discharge_date?: string;
  actual_discharge_date?: string | null;
  discharge_instructions?: string | null;
  follow_up_appointments?: string | null;
  medication_reconciliation?: string | null;
  insurance_cleared?: boolean;
  status?: DischargeStatus;
}
export interface DischargePlanListResponse {
  items: DischargePlanResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DischargePlanListParams {
  patient_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_beds: number;
  occupied_beds: number;
  vacant_beds: number;
  maintenance_beds: number;
  occupancy_rate: number;
  total_patients: number;
  pending_discharges: number;
  scheduled_medications: number;
  overdue_medications: number;
  rounds_today: number;
  abnormal_findings_today: number;
}