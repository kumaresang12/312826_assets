export const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['Active', 'Inactive', 'Deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const ENCOUNTER_STATUS_OPTIONS = ['Draft', 'In Progress', 'Completed', 'Signed'] as const;
export type EncounterStatus = typeof ENCOUNTER_STATUS_OPTIONS[number];
export const PRESCRIPTION_STATUS_OPTIONS = ['Active', 'Completed', 'Cancelled', 'Expired'] as const;
export type PrescriptionStatus = typeof PRESCRIPTION_STATUS_OPTIONS[number];
export const ROUTE_OPTIONS = ['Oral', 'Topical', 'Intravenous', 'Intramuscular', 'Subcutaneous', 'Inhalation', 'Rectal', 'Ophthalmic'] as const;
export type Route = typeof ROUTE_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['CREATE', 'READ', 'UPDATE', 'DELETE'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['Patient', 'Encounter', 'Prescription'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  ssn: string | null;
  phone: string;
  email: string | null;
  address_line1: string | null;
  address_city: string | null;
  address_state: string | null;
  address_zip: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  insurance_group_number: string | null;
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
  phone: string;
  email?: string | null;
  address_line1?: string | null;
  address_city?: string | null;
  address_state?: string | null;
  address_zip?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  insurance_group_number?: string | null;
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  ssn?: string | null;
  phone?: string;
  email?: string | null;
  address_line1?: string | null;
  address_city?: string | null;
  address_state?: string | null;
  address_zip?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  insurance_group_number?: string | null;
  status?: PatientStatus;
}

export interface PatientListParams {
  search?: string;
  gender?: Gender;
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

export interface EncounterResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  encounter_date: string;
  chief_complaint: string;
  vitals_blood_pressure: string | null;
  vitals_temperature: number | null;
  vitals_pulse: number | null;
  vitals_weight: number | null;
  vitals_height: number | null;
  vitals_o2_saturation: number | null;
  soap_subjective: string | null;
  soap_objective: string | null;
  soap_assessment: string | null;
  soap_plan: string | null;
  icd10_codes: string | null;
  status: EncounterStatus;
  created_at: string;
  updated_at: string;
}

export interface EncounterCreate {
  patient_id: string;
  encounter_date: string;
  chief_complaint: string;
  vitals_blood_pressure?: string | null;
  vitals_temperature?: number | null;
  vitals_pulse?: number | null;
  vitals_weight?: number | null;
  vitals_height?: number | null;
  vitals_o2_saturation?: number | null;
  soap_subjective?: string | null;
  soap_objective?: string | null;
  soap_assessment?: string | null;
  soap_plan?: string | null;
  icd10_codes?: string | null;
}

export interface EncounterUpdate {
  encounter_date?: string;
  chief_complaint?: string;
  vitals_blood_pressure?: string | null;
  vitals_temperature?: number | null;
  vitals_pulse?: number | null;
  vitals_weight?: number | null;
  vitals_height?: number | null;
  vitals_o2_saturation?: number | null;
  soap_subjective?: string | null;
  soap_objective?: string | null;
  soap_assessment?: string | null;
  soap_plan?: string | null;
  icd10_codes?: string | null;
  status?: EncounterStatus;
}

export interface EncounterListParams {
  search?: string;
  status?: EncounterStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'encounter_date' | 'created_at' | 'status';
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

export interface PatientEncounterListParams {
  status?: EncounterStatus;
  page?: number;
  page_size?: number;
}

export interface PrescriptionResponse {
  id: string;
  rx_number: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  encounter_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  route: Route;
  duration_days: number;
  quantity: number;
  refills: number;
  instructions: string | null;
  prescribed_date: string;
  status: PrescriptionStatus;
  created_at: string;
  updated_at: string;
}

export interface PrescriptionCreate {
  patient_id: string;
  encounter_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  route?: Route;
  duration_days: number;
  quantity: number;
  refills?: number;
  instructions?: string | null;
}

export interface PrescriptionUpdate {
  medication_name?: string;
  dosage?: string;
  frequency?: string;
  route?: Route;
  duration_days?: number;
  quantity?: number;
  refills?: number;
  instructions?: string | null;
  status?: PrescriptionStatus;
}

export interface PrescriptionListParams {
  search?: string;
  status?: PrescriptionStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'prescribed_date' | 'created_at' | 'medication_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PrescriptionListResponse {
  items: PrescriptionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface EncounterPrescriptionListResponse {
  items: PrescriptionResponse[];
  total: number;
}

export interface DashboardStats {
  total_patients: number;
  active_patients: number;
  todays_encounters: number;
  pending_encounters: number;
  active_prescriptions: number;
  recent_patients: PatientResponse[];
  recent_encounters: EncounterResponse[];
}

export interface AuditLogResponse {
  id: string;
  action: AuditAction;
  entity_type: EntityType;
  entity_id: string;
  user_id: string;
  user_name: string;
  ip_address: string;
  changes: Record<string, unknown> | null;
  created_at: string;
}

export interface AuditLogListParams {
  search?: string;
  action?: AuditAction;
  entity_type?: EntityType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}