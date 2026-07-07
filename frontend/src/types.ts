export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export const GENDER_OPTIONS = ['male', 'female', 'other', 'unknown'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export interface PatientRequest {
  mrn?: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_id?: string;
  status?: PatientStatus;
}

export interface PatientResponse {
  id: string;
  mrn?: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_id?: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ENCOUNTER_TYPE_OPTIONS = ['inpatient', 'outpatient', 'emergency', 'telehealth'] as const;
export type EncounterType = typeof ENCOUNTER_TYPE_OPTIONS[number];

export const ENCOUNTER_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type EncounterStatus = typeof ENCOUNTER_STATUS_OPTIONS[number];

export interface EncounterRequest {
  patient_id: string;
  type: EncounterType;
  scheduled_date: string;
  provider_name?: string;
  department?: string;
  chief_complaint?: string;
  notes?: string;
  status?: EncounterStatus;
}

export interface EncounterResponse {
  id: string;
  patient_id: string;
  type: EncounterType;
  scheduled_date: string;
  provider_name?: string;
  department?: string;
  chief_complaint?: string;
  notes?: string;
  status: EncounterStatus;
  encounter_number?: string;
  created_at: string;
  updated_at: string;
}

export interface EncounterListParams {
  patient_id?: string;
  type?: string;
  status?: string[];
  page?: number;
  page_size?: number;
}

export interface EncounterListResponse {
  encounters: EncounterResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ORDER_TYPE_OPTIONS = ['lab', 'imaging', 'medication', 'procedure'] as const;
export type OrderType = typeof ORDER_TYPE_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['ordered', 'in_progress', 'completed', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['routine', 'urgent', 'stat'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface OrderRequest {
  patient_id: string;
  encounter_id: string;
  type: OrderType;
  description: string;
  provider_name?: string;
  priority?: Priority;
  instructions?: string;
  status?: OrderStatus;
}

export interface OrderResponse {
  id: string;
  patient_id: string;
  encounter_id: string;
  type: OrderType;
  description: string;
  provider_name?: string;
  priority: Priority;
  instructions?: string;
  status: OrderStatus;
  order_number?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderListParams {
  patient_id?: string;
  encounter_id?: string;
  type?: string[];
  status?: string;
  page?: number;
  page_size?: number;
}

export interface OrderListResponse {
  orders: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreatePatientRequest extends Omit<PatientRequest, 'id' | 'created_at' | 'updated_at'> {}
export interface UpdatePatientRequest extends Omit<PatientRequest, 'id' | 'created_at' | 'updated_at'> {}
export interface CreateEncounterRequest extends Omit<EncounterRequest, 'id' | 'created_at' | 'updated_at' | 'encounter_number'> {}
export interface UpdateEncounterRequest extends Omit<EncounterRequest, 'id' | 'created_at' | 'updated_at' | 'encounter_number'> {}
export interface CreateOrderRequest extends Omit<OrderRequest, 'id' | 'created_at' | 'updated_at' | 'order_number'> {}
export interface UpdateOrderRequest extends Omit<OrderRequest, 'id' | 'created_at' | 'updated_at' | 'order_number'> {}