export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const GENDER_OPTIONS = ['male', 'female', 'other', 'unknown'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const ADMISSION_STATUS_OPTIONS = ['admitted', 'discharged', 'observation'] as const;
export type AdmissionStatus = typeof ADMISSION_STATUS_OPTIONS[number];

export const DEPARTMENT_OPTIONS = ['emergency', 'icu', 'medical', 'surgical', 'pacu'] as const;
export type Department = typeof DEPARTMENT_OPTIONS[number];

export const OBSERVATION_TYPE_OPTIONS = ['vital_signs', 'assessment', 'intake_output'] as const;
export type ObservationType = typeof OBSERVATION_TYPE_OPTIONS[number];

export const MEDICATION_STATUS_OPTIONS = ['active', 'completed', 'discontinued', 'draft'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];

export interface PatientRequest {
  mrn?: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  date_of_birth: string;
  gender: Gender;
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_member_id?: string;
  admission_status?: AdmissionStatus;
  department?: Department;
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  date_of_birth: string;
  gender: Gender;
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_member_id?: string;
  admission_status: AdmissionStatus;
  department?: Department;
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: AdmissionStatus;
  department?: Department;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ObservationRequest {
  patient_id: string;
  observation_type: ObservationType;
  code?: string;
  display?: string;
  value: string;
  unit?: string;
  notes?: string;
  recorded_by?: string;
  recorded_at?: string;
}

export interface ObservationResponse {
  id: string;
  patient_id: string;
  observation_type: ObservationType;
  code?: string;
  display?: string;
  value: string;
  unit?: string;
  notes?: string;
  recorded_by?: string;
  recorded_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ObservationListParams {
  patient_id?: string;
  observation_type?: ObservationType;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface ObservationListResponse {
  observations: ObservationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MedicationOrderRequest {
  patient_id: string;
  medication_name: string;
  rxnorm_code?: string;
  dosage: string;
  frequency: string;
  route?: string;
  instructions?: string;
  indication?: string;
  start_date?: string;
  end_date?: string;
  ordered_by: string;
  status?: MedicationStatus;
}

export interface MedicationOrderResponse {
  id: string;
  order_number: string;
  patient_id: string;
  medication_name: string;
  rxnorm_code?: string;
  dosage: string;
  frequency: string;
  route?: string;
  instructions?: string;
  indication?: string;
  start_date?: string;
  end_date?: string;
  ordered_by: string;
  status: MedicationStatus;
  created_at: string;
  updated_at: string;
}

export interface MedicationOrderListParams {
  patient_id?: string;
  status?: MedicationStatus[];
  page?: number;
  page_size?: number;
}

export interface MedicationOrderListResponse {
  orders: MedicationOrderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MedicationOrderStatusUpdate {
  status: MedicationStatus;
  reason?: string;
}