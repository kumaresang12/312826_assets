export const BED_STATUS_OPTIONS = ['occupied', 'vacant', 'maintenance', 'reserved'] as const;
export type BedStatus = typeof BED_STATUS_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['admitted', 'discharged', 'pending_discharge'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const MEDICATION_STATUS_OPTIONS = ['scheduled', 'administered', 'missed', 'held'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];
export const MEDICATION_ROUTE_OPTIONS = ['oral', 'iv', 'im', 'sc', 'topical', 'inhalation'] as const;
export type MedicationRoute = typeof MEDICATION_ROUTE_OPTIONS[number];
export const DISCHARGE_STATUS_OPTIONS = ['pending', 'in_progress', 'ready', 'completed'] as const;
export type DischargeStatus = typeof DISCHARGE_STATUS_OPTIONS[number];
export const DISCHARGE_DESTINATION_OPTIONS = ['home', 'skilled_nursing', 'rehab', 'hospice', 'other'] as const;
export type DischargeDestination = typeof DISCHARGE_DESTINATION_OPTIONS[number];
export interface BedResponse {
  id: string;
  bed_number: string;
  ward: string;
  room_number: string;
  status: BedStatus;
  is_isolation: boolean;
  notes: string | null;
  patient_id: string | null;
  patient_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface BedCreate {
  bed_number: string;
  ward: string;
  room_number: string;
  status?: BedStatus;
  is_isolation?: boolean;
  notes?: string;
}
export interface BedUpdate {
  status?: BedStatus;
  is_isolation?: boolean;
  notes?: string;
  patient_id?: string | null;
}
export interface BedListParams {
  status?: BedStatus;
  ward?: string;
  is_isolation?: boolean;
  page?: number;
  page_size?: number;
}
export interface BedListResponse {
  items: BedResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface BedStatsResponse {
  total_beds: number;
  occupied: number;
  vacant: number;
  maintenance: number;
  reserved: number;
  occupancy_rate: number;
  isolation_beds_total: number;
  isolation_beds_occupied: number;
}
export interface PatientResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  medical_record_number: string;
  admission_diagnosis: string;
  allergies: string | null;
  bed_id: string | null;
  bed_number: string | null;
  ward: string | null;
  acuity_level: number;
  status: PatientStatus;
  admission_date: string;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  medical_record_number: string;
  admission_diagnosis?: string;
  allergies?: string | null;
  bed_id?: string | null;
  acuity_level?: number;
}
export interface PatientUpdate {
  admission_diagnosis?: string;
  allergies?: string | null;
  bed_id?: string | null;
  acuity_level?: number;
  status?: PatientStatus;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface MedicationResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  drug_name: string;
  dose: string;
  route: MedicationRoute;
  frequency: string;
  scheduled_time: string;
  instructions: string | null;
  status: MedicationStatus;
  is_controlled: boolean;
  administered_by: string | null;
  administered_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface MedicationCreate {
  patient_id: string;
  drug_name: string;
  dose: string;
  route: MedicationRoute;
  frequency: string;
  scheduled_time: string;
  instructions?: string | null;
  is_controlled?: boolean;
}
export interface MedicationUpdate {
  dose?: string;
  route?: MedicationRoute;
  frequency?: string;
  scheduled_time?: string;
  instructions?: string | null;
  status?: MedicationStatus;
}
export interface MedicationAdminister {
  administered_by: string;
  administered_at?: string;
  notes?: string | null;
}
export interface MedicationListParams {
  search?: string;
  patient_id?: string;
  status?: MedicationStatus;
  page?: number;
  page_size?: number;
}
export interface MedicationListResponse {
  items: MedicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface RoundResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  nurse_name: string;
  temperature: number | null;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  blood_pressure: string | null;
  heart_rate: number | null;
  respiratory_rate: number | null;
  oxygen_saturation: number | null;
  pain_level: number | null;
  assessment_notes: string | null;
  abnormal_findings: boolean;
  round_time: string;
  created_at: string;
  updated_at: string;
}
export interface RoundCreate {
  patient_id: string;
  nurse_name: string;
  temperature?: number | null;
  blood_pressure_systolic?: number | null;
  blood_pressure_diastolic?: number | null;
  heart_rate?: number | null;
  respiratory_rate?: number | null;
  oxygen_saturation?: number | null;
  pain_level?: number | null;
  assessment_notes?: string | null;
  abnormal_findings?: boolean;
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
  abnormal_findings?: boolean;
}
export interface RoundListParams {
  patient_id?: string;
  nurse_name?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface RoundListResponse {
  items: RoundResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DischargeResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  planned_discharge_date: string;
  actual_discharge_date: string | null;
  discharge_destination: DischargeDestination;
  follow_up_instructions: string | null;
  medication_reconciliation_complete: boolean;
  insurance_cleared: boolean;
  status: DischargeStatus;
  created_at: string;
  updated_at: string;
}
export interface DischargeCreate {
  patient_id: string;
  planned_discharge_date: string;
  discharge_destination?: DischargeDestination;
  follow_up_instructions?: string | null;
  medication_reconciliation_complete?: boolean;
  insurance_cleared?: boolean;
}
export interface DischargeUpdate {
  planned_discharge_date?: string;
  discharge_destination?: DischargeDestination;
  follow_up_instructions?: string | null;
  medication_reconciliation_complete?: boolean;
  insurance_cleared?: boolean;
  status?: DischargeStatus;
}
export interface DischargeListParams {
  patient_id?: string;
  status?: DischargeStatus;
  page?: number;
  page_size?: number;
}
export interface DischargeListResponse {
  items: DischargeResponse[];
  total: number;
  page: number;
  page_size: number;
}