export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PatientRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  mrn: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  emergency_contact: string | null;
  insurance_info: string | null;
  status: PatientStatus;
}

export interface PatientResponse {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  mrn: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  emergency_contact: string | null;
  insurance_info: string | null;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export const PATIENT_STATUS_OPTIONS = ['active', 'discharged', 'transferred'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MedicationRequest {
  name: string;
  generic_name: string | null;
  dosage: number;
  unit: string;
  category: string;
  contraindications: string | null;
  side_effects: string | null;
  barcode: string | null;
}

export interface MedicationResponse {
  id: string;
  name: string;
  generic_name: string | null;
  dosage: number;
  unit: string;
  category: string;
  contraindications: string | null;
  side_effects: string | null;
  barcode: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicationListParams {
  search?: string;
  category?: string;
  page?: number;
  page_size?: number;
}

export interface MedicationListResponse {
  medications: MedicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdministrationRequest {
  patient_id: string;
  medication_id: string;
  dosage: number;
  scheduled_time: string;
  route: string | null;
  notes: string | null;
  status: AdministrationStatus;
}

export interface AdministrationResponse {
  id: string;
  patient_id: string;
  medication_id: string;
  patient_name: string;
  medication_name: string;
  dosage: number;
  scheduled_time: string;
  administered_time: string | null;
  route: string | null;
  notes: string | null;
  administered_by: string | null;
  status: AdministrationStatus;
  created_at: string;
  updated_at: string;
}

export const ADMINISTRATION_STATUS_OPTIONS = ['scheduled', 'administered', 'missed', 'cancelled'] as const;
export type AdministrationStatus = typeof ADMINISTRATION_STATUS_OPTIONS[number];

export interface AdministrationListParams {
  patient_id?: string;
  status?: AdministrationStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AdministrationListResponse {
  administrations: AdministrationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LabResultRequest {
  patient_id: string;
  test_type: string;
  test_name: string;
  result_value: string | null;
  reference_range: string | null;
  unit: string | null;
  status: LabResultStatus;
  notes: string | null;
  specimen_id: string | null;
}

export interface LabResultResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  test_type: string;
  test_name: string;
  result_value: string | null;
  reference_range: string | null;
  unit: string | null;
  status: LabResultStatus;
  notes: string | null;
  specimen_id: string | null;
  ordered_by: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const LAB_RESULT_STATUS_OPTIONS = ['pending', 'completed', 'critical'] as const;
export type LabResultStatus = typeof LAB_RESULT_STATUS_OPTIONS[number];

export interface LabResultListParams {
  patient_id?: string;
  test_type?: string;
  status?: LabResultStatus;
  page?: number;
  page_size?: number;
}

export interface LabResultListResponse {
  lab_results: LabResultResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AuditLogResponse {
  id: string;
  user_id: string;
  user_name: string;
  action_type: AuditActionType;
  resource_type: AuditResourceType;
  resource_id: string | null;
  ip_address: string;
  user_agent: string | null;
  details: Record<string, unknown> | null;
  timestamp: string;
}

export const AUDIT_ACTION_TYPE_OPTIONS = ['create', 'read', 'update', 'delete', 'login', 'logout'] as const;
export type AuditActionType = typeof AUDIT_ACTION_TYPE_OPTIONS[number];

export const AUDIT_RESOURCE_TYPE_OPTIONS = ['patient', 'medication', 'administration', 'lab_result'] as const;
export type AuditResourceType = typeof AUDIT_RESOURCE_TYPE_OPTIONS[number];

export interface AuditLogListParams {
  action_type?: AuditActionType;
  resource_type?: AuditResourceType;
  user_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  audit_logs: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthCheckResponse {
  status: string;
}