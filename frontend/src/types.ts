export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export const DOCUMENT_TYPE_OPTIONS = ['government_id', 'passport', 'student_id', 'drivers_license', 'birth_certificate', 'utility_bill'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const STATUS_OPTIONS = ['pending', 'under_review', 'verified', 'rejected', 'flagged', 'expired'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['urgent', 'high', 'normal', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['status_change', 'document_approved', 'document_rejected', 'system_alert'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const ACTION_OPTIONS = ['approve', 'reject', 'flag'] as const;
export type Action = typeof ACTION_OPTIONS[number];

export interface IdentitySubmissionResponse {
  id: string;
  document_type: DocumentType;
  status: Status;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  notes: string | null;
  rejection_reason: string | null;
  verified_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExtractedData {
  full_name: string | null;
  date_of_birth: string | null;
  document_number: string | null;
  expiration_date: string | null;
  issuing_country: string | null;
}

export interface QualityMetrics {
  dpi: number | null;
  blur_score: number | null;
  glare_detected: boolean | null;
  orientation_correct: boolean | null;
}

export interface ProcessingHistoryItem {
  action: string;
  reason: string | null;
  performed_by: string;
  performed_at: string;
}

export interface IdentitySubmissionDetailResponse extends IdentitySubmissionResponse {
  extracted_data: ExtractedData | null;
  quality_metrics: QualityMetrics | null;
  processing_history: ProcessingHistoryItem[];
}

export interface SubmissionHistoryResponse {
  items: IdentitySubmissionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ComplianceQueueItem extends IdentitySubmissionResponse {
  priority: Priority;
  days_pending: number;
  user_email: string;
}

export interface ComplianceQueueResponse {
  items: ComplianceQueueItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  related_submission_id: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  unread_count: number;
}

export interface CreateUploadDocumentInput {
  file: File;
  document_type: DocumentType;
  notes?: string;
}

export interface CreateVerificationInput {
  action: Action;
  reason: string;
  notes?: string;
}

export interface CreateBulkApprovalInput {
  submission_ids: string[];
  reason: string;
}

export interface HistoryListParams {
  page?: number;
  page_size?: number;
  status?: Status;
  document_type?: DocumentType;
}

export interface ComplianceQueueParams {
  page?: number;
  page_size?: number;
  priority?: Priority[];
  document_type?: DocumentType;
}

export interface NotificationListParams {
  page?: number;
  page_size?: number;
  unread_only?: boolean;
}

export interface HealthResponse {
  status: string;
}

export interface BulkApprovalResponse {
  approved_count: number;
  failed_submissions: string[];
}