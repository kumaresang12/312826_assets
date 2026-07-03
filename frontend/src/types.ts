export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface PatientRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact?: string;
  insurance_id?: string;
  status?: 'active' | 'inactive' | 'admitted';
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address: string;
  emergency_contact: string;
  insurance_id: string;
  status: 'active' | 'inactive' | 'admitted';
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: 'active' | 'inactive' | 'admitted';
  sort_by?: 'name' | 'mrn' | 'admission_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MedicationRequest {
  patient_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  route: 'oral' | 'iv' | 'im' | 'topical' | 'sublingual';
  prescribed_by: string;
  start_date?: string;
  end_date?: string;
  instructions?: string;
  status?: 'active' | 'completed' | 'held' | 'discontinued';
}

export interface MedicationResponse {
  id: string;
  order_number: string;
  patient_id: string;
  patient_name: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  route: 'oral' | 'iv' | 'im' | 'topical' | 'sublingual';
  prescribed_by: string;
  prescriber_name: string;
  start_date: string;
  end_date: string;
  instructions: string;
  status: 'active' | 'completed' | 'held' | 'discontinued';
  last_administered: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicationListParams {
  search?: string;
  patient_id?: string;
  status?: 'active' | 'completed' | 'held' | 'discontinued';
  page?: number;
  page_size?: number;
}

export interface MedicationListResponse {
  items: MedicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LabOrderRequest {
  patient_id: string;
  test_name: string;
  test_code?: string;
  ordered_by: string;
  priority: 'routine' | 'urgent' | 'stat';
  clinical_notes?: string;
  collection_date?: string;
  status?: 'pending' | 'collected' | 'processing' | 'completed' | 'cancelled';
}

export interface LabOrderResponse {
  id: string;
  order_number: string;
  patient_id: string;
  patient_name: string;
  test_name: string;
  test_code: string;
  ordered_by: string;
  ordering_physician: string;
  priority: 'routine' | 'urgent' | 'stat';
  clinical_notes: string;
  collection_date: string;
  status: 'pending' | 'collected' | 'processing' | 'completed' | 'cancelled';
  results: string | null;
  created_at: string;
  updated_at: string;
}

export interface LabOrderListParams {
  patient_id?: string;
  status?: 'pending' | 'collected' | 'processing' | 'completed' | 'cancelled';
  priority?: 'routine' | 'urgent' | 'stat';
  page?: number;
  page_size?: number;
}

export interface LabOrderListResponse {
  items: LabOrderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserRequest {
  first_name: string;
  last_name: string;
  email: string;
  role: 'physician' | 'nurse' | 'lab_tech' | 'pharmacist' | 'admin';
  department?: string;
  license_number?: string;
  phone?: string;
  status?: 'active' | 'inactive';
}

export interface UserResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'physician' | 'nurse' | 'lab_tech' | 'pharmacist' | 'admin';
  department: string;
  license_number: string;
  phone: string;
  status: 'active' | 'inactive';
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserListParams {
  search?: string;
  role?: 'physician' | 'nurse' | 'lab_tech' | 'pharmacist' | 'admin';
  status?: 'active' | 'inactive';
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'admitted'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const MEDICATION_ROUTE_OPTIONS = ['oral', 'iv', 'im', 'topical', 'sublingual'] as const;
export type MedicationRoute = typeof MEDICATION_ROUTE_OPTIONS[number];

export const MEDICATION_STATUS_OPTIONS = ['active', 'completed', 'held', 'discontinued'] as const;
export type MedicationStatus = typeof MEDICATION_STATUS_OPTIONS[number];

export const LAB_ORDER_STATUS_OPTIONS = ['pending', 'collected', 'processing', 'completed', 'cancelled'] as const;
export type LabOrderStatus = typeof LAB_ORDER_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['routine', 'urgent', 'stat'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['physician', 'nurse', 'lab_tech', 'pharmacist', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];