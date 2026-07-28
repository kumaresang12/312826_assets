export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const INCIDENT_STATUS_OPTIONS = ['new', 'in_progress', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];

export const DRAFT_STATUS_OPTIONS = ['pending', 'manual_review', 'approved', 'rejected'] as const;
export type DraftStatus = typeof DRAFT_STATUS_OPTIONS[number];

export interface IncidentResponse {
  id: string;
  incident_number: string;
  short_description: string;
  description: string | null;
  resolution_notes: string | null;
  close_code: string | null;
  priority: Priority;
  status: IncidentStatus;
  occurrence_count: number;
  category: string | null;
  affected_component: string | null;
  created_at: string;
  updated_at: string;
}

export interface KbDraftCreateRequest {
  incident_id: string;
}

export interface KbDraftUpdateRequest {
  status?: DraftStatus;
  problem_headline?: string;
  problem_description?: string;
  problem_symptoms?: string;
  cause_root_cause?: string;
  cause_contributing_factors?: string;
  cause_affected_components?: string;
  resolution_steps?: string;
  resolution_prerequisites?: string;
  resolution_rollback?: string;
  validation_steps?: string;
  validation_success_criteria?: string;
  reviewer_notes?: string | null;
}

export interface KbDraftResponse {
  id: string;
  incident_id: string;
  incident_number: string;
  status: DraftStatus;
  accuracy_score: number;
  similarity_score: number;
  content_deviation: number;
  template_compliant: boolean;
  problem_headline: string;
  problem_description: string;
  problem_symptoms: string;
  cause_root_cause: string;
  cause_contributing_factors: string;
  cause_affected_components: string;
  resolution_steps: string;
  resolution_prerequisites: string;
  resolution_rollback: string;
  validation_steps: string;
  validation_success_criteria: string;
  reviewer_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MetricsResponse {
  generation_success_rate: number;
  average_accuracy: number;
  review_queue_count: number;
  approved_count: number;
  rejected_count: number;
  categories: Array<{
    name: string;
    draft_count: number;
    coverage_percentage: number;
  }>;
}

export interface IncidentListParams {
  priority?: Priority[];
  status?: IncidentStatus[];
  page?: number;
  page_size?: number;
}

export interface IncidentListResponse {
  incidents: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface KbDraftListParams {
  status?: DraftStatus[];
  accuracy_min?: number;
  page?: number;
  page_size?: number;
}

export interface KbDraftListResponse {
  drafts: KbDraftResponse[];
  total: number;
  page: number;
  page_size: number;
}