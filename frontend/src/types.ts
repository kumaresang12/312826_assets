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
  gender: Gender;
  phone: string;
  email: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_number: string | null;
  room_number: string | null;
  admission_status: AdmissionStatus;
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_number: string | null;
  room_number: string | null;
  admission_status: AdmissionStatus;
  created_at: string;
  updated_at: string;
}

export interface MedicationRequest {
  name: string;
  ndc: string;
  strength: string;
  dosage_form: DosageForm;
  therapeutic_class: string;
  manufacturer: string | null;
  warnings: string | null;
  interactions: string | null;
  is_controlled: boolean;
  is_active: boolean;
}

export interface MedicationResponse {
  id: string;
  name: string;
  ndc: string;
  strength: string;
  dosage_form: DosageForm;
  therapeutic_class: string;
  manufacturer: string | null;
  warnings: string | null;
  interactions: string | null;
  is_controlled: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface VitalSignRequest {
  patient_id: string;
  type: VitalSignType;
  value: string;
  unit: string | null;
  notes: string | null;
  recorded_by: string | null;
}

export interface VitalSignResponse {
  id: string;
  patient_id: string;
  type: VitalSignType;
  value: string;
  unit: string | null;
  notes: string | null;
  recorded_by: string | null;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: AdmissionStatus;
  room?: string;
  sort_by?: 'name' | 'mrn' | 'admission_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MedicationListParams {
  search?: string;
  form?: DosageForm;
  class?: string;
  sort_by?: 'name' | 'ndc' | 'strength';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MedicationListResponse {
  medications: MedicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface VitalSignListParams {
  patient_id?: string;
  type?: VitalSignType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'recorded_at' | 'type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface VitalSignListResponse {
  vital_signs: VitalSignResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const ADMISSION_STATUS_OPTIONS = ['active', 'discharged', 'admitted'] as const;
export type AdmissionStatus = typeof ADMISSION_STATUS_OPTIONS[number];

export const DOSAGE_FORM_OPTIONS = ['tablet', 'capsule', 'liquid', 'injection', 'topical'] as const;
export type DosageForm = typeof DOSAGE_FORM_OPTIONS[number];

export const VITAL_SIGN_TYPE_OPTIONS = ['blood_pressure', 'heart_rate', 'temperature', 'respiratory_rate', 'oxygen_saturation'] as const;
export type VitalSignType = typeof VITAL_SIGN_TYPE_OPTIONS[number];

export type CreatePatientInput = Omit<PatientRequest, 'admission_status'> & { admission_status?: AdmissionStatus };
export type UpdatePatientInput = PatientRequest;
export type CreateMedicationInput = Omit<MedicationRequest, 'is_controlled' | 'is_active'> & { is_controlled?: boolean; is_active?: boolean };
export type UpdateMedicationInput = MedicationRequest;
export type CreateVitalSignInput = VitalSignRequest;
export type UpdateVitalSignInput = VitalSignRequest;