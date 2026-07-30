export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface StudentProfileCreate {
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  street_address: string;
  city: string;
  state_province: string;
  postal_code: string;
}
export interface StudentProfileUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  street_address?: string;
  city?: string;
  state_province?: string;
  postal_code?: string;
}
export interface StudentProfileResponse {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  street_address: string;
  city: string;
  state_province: string;
  postal_code: string;
  submitted_at: string;
  confirmation_message: string;
}
export interface StudentProfileList {
  items: StudentProfileResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentProfileListParams {
  search?: string;
  city?: string;
  state_province?: string;
  sort_by?: 'full_name' | 'email' | 'city' | 'submitted_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CityCount {
  city: string;
  count: number;
}
export interface StateCount {
  state_province: string;
  count: number;
}
export interface RegistrationStats {
  total_registrations: number;
  registrations_today: number;
  registrations_this_week: number;
  registrations_this_month: number;
  top_cities: CityCount[];
  top_states: StateCount[];
}