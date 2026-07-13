export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Guest {
  id: string;
  email: string;
  phone: string | null;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  nationality: string | null;
  id_type: 'passport' | 'drivers_license' | 'national_id' | null;
  id_number: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface GuestCreateRequest {
  email: string;
  phone?: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  nationality?: string;
  id_type?: 'passport' | 'drivers_license' | 'national_id';
  id_number?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}

export interface GuestUpdateRequest {
  email?: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  nationality?: string;
  id_type?: 'passport' | 'drivers_license' | 'national_id';
  id_number?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}

export interface GuestListParams {
  search?: string;
  status?: 'checked_in' | 'checked_out' | 'reserved';
  page?: number;
  page_size?: number;
}

export interface GuestListResponse {
  items: Guest[];
  total: number;
  page: number;
  page_size: number;
}

export interface Reservation {
  id: string;
  guest_id: string;
  check_in_date: string;
  check_out_date: string;
  room_type_id: string;
  room_id: string | null;
  confirmation_number: string;
  base_rate: number;
  total_reserved_amount: number;
  status: 'reserved' | 'checked_in' | 'checked_out' | 'cancelled';
  check_in_time: string | null;
  check_out_time: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReservationCreateRequest {
  guest_id: string;
  check_in_date: string;
  check_out_date: string;
  room_type_id: string;
  base_rate: number;
  total_reserved_amount: number;
  notes?: string;
}

export interface ReservationListParams {
  status?: 'reserved' | 'checked_in' | 'checked_out' | 'cancelled';
  check_in_date?: string;
  check_out_date?: string;
  page?: number;
  page_size?: number;
}

export interface ReservationListResponse {
  items: Reservation[];
  total: number;
  page: number;
  page_size: number;
}

export interface CheckInRequest {
  room_id: string;
  notes?: string;
}

export interface CheckOutRequest {
  notes?: string;
}

export interface CheckOutResponse {
  reservation: Reservation;
  final_charges: Charge[];
  total_amount: number;
  invoice_id: string | null;
}

export interface BillingAccount {
  id: string;
  guest_id: string;
  account_type: 'individual' | 'corporate';
  credit_limit: number | null;
  current_balance: number;
  payment_terms: 'immediate' | 'net_15' | 'net_30';
  status: 'active' | 'closed' | 'suspended';
  created_at: string;
  updated_at: string;
}

export interface BillingAccountListParams {
  guest_id?: string;
  status?: 'active' | 'closed' | 'suspended';
  page?: number;
  page_size?: number;
}

export interface BillingAccountListResponse {
  items: BillingAccount[];
  total: number;
  page: number;
  page_size: number;
}

export interface Charge {
  id: string;
  billing_account_id: string;
  charge_type: 'room' | 'tax' | 'service' | 'incidental' | 'fee';
  amount: number;
  description: string;
  reference: string | null;
  applied_date: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChargeCreateRequest {
  charge_type: 'room' | 'tax' | 'service' | 'incidental' | 'fee';
  amount: number;
  description: string;
  reference?: string;
  applied_date: string;
}

export interface ChargeListParams {
  charge_type?: 'room' | 'tax' | 'service' | 'incidental' | 'fee';
  page?: number;
  page_size?: number;
}

export interface ChargeListResponse {
  items: Charge[];
  total: number;
  page: number;
  page_size: number;
}

export interface Invoice {
  id: string;
  billing_account_id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string | null;
  total_amount: number;
  paid_amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  charge_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface InvoiceCreateRequest {
  billing_account_id: string;
  invoice_date: string;
  due_date?: string;
  charge_ids: string[];
}

export interface InvoiceListParams {
  billing_account_id?: string;
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  page?: number;
  page_size?: number;
}

export interface InvoiceListResponse {
  items: Invoice[];
  total: number;
  page: number;
  page_size: number;
}

export interface SendInvoiceRequest {
  delivery_method: 'email' | 'sms' | 'both';
  email?: string;
  phone?: string;
}

export interface Payment {
  id: string;
  billing_account_id: string;
  invoice_ids: string[];
  amount: number;
  payment_method: 'card' | 'cash' | 'check' | 'digital_wallet' | 'corporate';
  payment_gateway: 'stripe' | 'manual' | null;
  transaction_id: string | null;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  failure_reason: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentCreateRequest {
  billing_account_id: string;
  invoice_ids?: string[];
  amount: number;
  payment_method: 'card' | 'cash' | 'check' | 'digital_wallet' | 'corporate';
  payment_gateway?: 'stripe' | 'manual';
  card_token?: string;
}

export interface PaymentListParams {
  billing_account_id?: string;
  status?: 'pending' | 'completed' | 'failed' | 'refunded';
  page?: number;
  page_size?: number;
}

export interface PaymentListResponse {
  items: Payment[];
  total: number;
  page: number;
  page_size: number;
}

export const ID_TYPE_OPTIONS = ['passport', 'drivers_license', 'national_id'] as const;
export type IdType = typeof ID_TYPE_OPTIONS[number];

export const GUEST_STATUS_OPTIONS = ['checked_in', 'checked_out', 'reserved'] as const;
export type GuestStatus = typeof GUEST_STATUS_OPTIONS[number];

export const RESERVATION_STATUS_OPTIONS = ['reserved', 'checked_in', 'checked_out', 'cancelled'] as const;
export type ReservationStatus = typeof RESERVATION_STATUS_OPTIONS[number];

export const ACCOUNT_TYPE_OPTIONS = ['individual', 'corporate'] as const;
export type AccountType = typeof ACCOUNT_TYPE_OPTIONS[number];

export const PAYMENT_TERMS_OPTIONS = ['immediate', 'net_15', 'net_30'] as const;
export type PaymentTerms = typeof PAYMENT_TERMS_OPTIONS[number];

export const BILLING_STATUS_OPTIONS = ['active', 'closed', 'suspended'] as const;
export type BillingStatus = typeof BILLING_STATUS_OPTIONS[number];

export const CHARGE_TYPE_OPTIONS = ['room', 'tax', 'service', 'incidental', 'fee'] as const;
export type ChargeType = typeof CHARGE_TYPE_OPTIONS[number];

export const INVOICE_STATUS_OPTIONS = ['draft', 'sent', 'paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];

export const DELIVERY_METHOD_OPTIONS = ['email', 'sms', 'both'] as const;
export type DeliveryMethod = typeof DELIVERY_METHOD_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['card', 'cash', 'check', 'digital_wallet', 'corporate'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_GATEWAY_OPTIONS = ['stripe', 'manual'] as const;
export type PaymentGateway = typeof PAYMENT_GATEWAY_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];