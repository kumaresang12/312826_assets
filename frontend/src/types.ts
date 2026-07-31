export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface DocumentCreateRequest {
  file: File;
  title: string;
  description?: string;
  regulatory_domain: RegulatoryDomain;
  tags?: string[];
}

export interface DocumentUpdateRequest {
  title?: string;
  description?: string;
  regulatory_domain?: RegulatoryDomain;
  tags?: string[];
}

export interface DocumentResponse {
  id: string;
  title: string;
  description: string;
  document_type: DocumentType;
  file_size: number;
  page_count: number;
  regulatory_domain: RegulatoryDomain;
  status: DocumentStatus;
  processing_progress: number;
  error_message: string | null;
  entities_count: number;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface EntityResponse {
  id: string;
  document_id: string;
  entity_type: string;
  entity_value: string;
  confidence_score: number;
  validation_status: ValidationStatus;
  validation_notes: string;
  start_position: number;
  end_position: number;
  page_number: number;
  context_text: string;
  regulatory_domain: RegulatoryDomain;
  created_at: string;
  updated_at: string;
}

export interface EntityUpdateRequest {
  entity_value?: string;
  validation_status?: ValidationStatus;
  validation_notes?: string;
}

export interface BulkValidateRequest {
  entity_ids: string[];
  validation_status: 'approved' | 'rejected' | 'under_review';
  validation_notes?: string;
}

export interface QASearchRequest {
  question: string;
  regulatory_domains?: RegulatoryDomain[];
  document_ids?: string[];
  max_results?: number;
}

export interface QASearchResponse {
  question: string;
  answer: string;
  confidence_score: number;
  citations: {
    document_id: string;
    document_title: string;
    page_number: number;
    text_snippet: string;
    relevance_score: number;
  }[];
  processing_time_ms: number;
}

export interface QASessionCreateRequest {
  title: string;
  description?: string;
}

export interface QASessionResponse {
  id: string;
  title: string;
  description: string;
  questions_count: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentListParams {
  search?: string;
  status?: DocumentStatus;
  document_type?: DocumentType;
  regulatory_domain?: RegulatoryDomain[];
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EntityListParams {
  search?: string;
  entity_type?: string;
  confidence_min?: number;
  validation_status?: ValidationStatus;
  document_id?: string;
  page?: number;
  page_size?: number;
}

export interface EntityListResponse {
  items: EntityResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface QASessionListParams {
  page?: number;
  page_size?: number;
}

export interface QASessionListResponse {
  items: QASessionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const DOCUMENT_STATUS_OPTIONS = ['uploaded', 'processing', 'completed', 'failed'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['pdf', 'word', 'excel', 'html', 'xml', 'json', 'text'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const REGULATORY_DOMAIN_OPTIONS = [
  'data_protection',
  'information_security', 
  'financial_compliance',
  'healthcare_compliance',
  'esg_sustainability',
  'regulatory_reporting',
  'vendor_management',
  'operational_compliance'
] as const;
export type RegulatoryDomain = typeof REGULATORY_DOMAIN_OPTIONS[number];

export const VALIDATION_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'under_review'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];