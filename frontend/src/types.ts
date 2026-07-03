export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface FarmerRequest {
  name: string;
  phone: string;
  location: string;
  preferred_language: PreferredLanguage;
  bank_account_number: string;
  bank_ifsc_code?: string;
  bank_name?: string;
}

export interface FarmerResponse {
  id: string;
  name: string;
  phone: string;
  location: string;
  preferred_language: PreferredLanguage;
  bank_account_number: string;
  bank_ifsc_code: string | null;
  bank_name: string | null;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface CropRequest {
  farmer_id: string;
  crop_type: CropType;
  variety: string;
  quantity_kg: number;
  price_per_kg: number;
  harvest_date: string;
  quality_grade: QualityGrade;
  description?: string;
  certification_documents?: string[];
}

export interface CropResponse {
  id: string;
  farmer_id: string;
  farmer_name: string;
  crop_type: CropType;
  variety: string;
  quantity_kg: number;
  price_per_kg: number;
  harvest_date: string;
  quality_grade: QualityGrade;
  description: string | null;
  certification_documents: string[];
  certification_status: CertificationStatus;
  msp_price: number;
  created_at: string;
  updated_at: string;
}

export interface ProcurementOrderRequest {
  crop_id: string;
  quantity_requested: number;
  offered_price_per_kg: number;
  delivery_location?: string;
  delivery_date?: string;
  notes?: string;
}

export interface ProcurementOrderResponse {
  id: string;
  order_number: string;
  crop_id: string;
  crop_type: CropType;
  farmer_id: string;
  farmer_name: string;
  quantity_requested: number;
  offered_price_per_kg: number;
  total_amount: number;
  delivery_location: string | null;
  delivery_date: string | null;
  notes: string | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface FarmerListParams {
  search?: string;
  location?: string;
  verification_status?: VerificationStatus;
  page?: number;
  page_size?: number;
}

export interface FarmerListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: FarmerResponse[];
}

export interface CropListParams {
  search?: string;
  crop_type?: CropType;
  location?: string;
  min_price?: number;
  max_price?: number;
  quality_grade?: QualityGrade;
  certification_status?: CertificationStatus;
  farmer_id?: string;
  page?: number;
  page_size?: number;
}

export interface CropListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: CropResponse[];
}

export interface ProcurementOrderListParams {
  search?: string;
  status?: OrderStatus;
  farmer_id?: string;
  crop_id?: string;
  page?: number;
  page_size?: number;
}

export interface ProcurementOrderListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ProcurementOrderResponse[];
}

export interface VerifyFarmerRequest {
  otp_code: string;
}

export interface RejectOrderRequest {
  reason: string;
}

export interface HealthResponse {
  status: string;
}

export const PREFERRED_LANGUAGE_OPTIONS = ['en', 'hi', 'ta', 'te', 'kn'] as const;
export type PreferredLanguage = typeof PREFERRED_LANGUAGE_OPTIONS[number];

export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];

export const CROP_TYPE_OPTIONS = ['rice', 'wheat', 'sugarcane', 'cotton', 'maize', 'pulses'] as const;
export type CropType = typeof CROP_TYPE_OPTIONS[number];

export const QUALITY_GRADE_OPTIONS = ['A', 'B', 'C'] as const;
export type QualityGrade = typeof QUALITY_GRADE_OPTIONS[number];

export const CERTIFICATION_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'none'] as const;
export type CertificationStatus = typeof CERTIFICATION_STATUS_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['pending', 'accepted', 'rejected', 'completed', 'paid'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'verified', 'processing', 'completed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];