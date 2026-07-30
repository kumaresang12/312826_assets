export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const SPECIALTY_OPTIONS = ['general_practice', 'cardiology', 'dermatology', 'orthopedics', 'pediatrics'] as const;
export type Specialty = typeof SPECIALTY_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'checkup'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const UPDATE_STATUS_OPTIONS = ['scheduled', 'completed', 'no_show'] as const;
export type UpdateStatus = typeof UPDATE_STATUS_OPTIONS[number];
export interface PatientResponse {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string | null;
  address_street: string | null;
  address_city: string | null;
  address_state: string | null;
  address_zip: string | null;
  created_at: string;
  updated_at: string;
}
export interface PatientCreateRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email?: string | null;
  address_street?: string | null;
  address_city?: string | null;
  address_state?: string | null;
  address_zip?: string | null;
}
export interface PatientUpdateRequest {
  phone?: string;
  email?: string | null;
  address_street?: string | null;
  address_city?: string | null;
  address_state?: string | null;
  address_zip?: string | null;
}
export interface PatientListParams {
  search?: string;
  gender?: Gender;
  sort_by?: 'last_name' | 'first_name' | 'created_at' | 'date_of_birth';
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
export interface ProviderResponse {
  id: string;
  first_name: string;
  last_name: string;
  specialty: Specialty;
  phone: string;
  email: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProviderCreateRequest {
  first_name: string;
  last_name: string;
  specialty: Specialty;
  phone: string;
  email?: string | null;
  is_active?: boolean;
}
export interface ProviderUpdateRequest {
  phone?: string;
  email?: string | null;
  is_active?: boolean;
}
export interface ProviderListParams {
  specialty?: Specialty;
  is_active?: boolean;
  sort_by?: 'last_name' | 'first_name' | 'specialty';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProviderListResponse {
  items: ProviderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AvailabilitySlot {
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}
export interface ProviderAvailabilityResponse {
  provider_id: string;
  provider_name: string;
  slots: AvailabilitySlot[];
}
export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  provider_id: string;
  provider_name: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreateRequest {
  patient_id: string;
  provider_id: string;
  appointment_date: string;
  start_time: string;
  appointment_type: AppointmentType;
  reason?: string | null;
}
export interface AppointmentUpdateRequest {
  appointment_date?: string;
  start_time?: string;
  appointment_type?: AppointmentType;
  reason?: string | null;
  status?: UpdateStatus;
}
export interface AppointmentCancelRequest {
  cancellation_reason: string;
}
export interface AppointmentListParams {
  patient_id?: string;
  provider_id?: string;
  status?: AppointmentStatus;
  appointment_type?: AppointmentType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'appointment_date' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AppointmentListResponse {
  items: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}