export const CANDIDATE_STATUS_OPTIONS = ['active', 'rejected', 'hired', 'withdrawn'] as const;
export type CandidateStatus = typeof CANDIDATE_STATUS_OPTIONS[number];
export const CANDIDATE_TYPE_OPTIONS = ['external', 'internal', 'referral', 'agency'] as const;
export type CandidateType = typeof CANDIDATE_TYPE_OPTIONS[number];
export const REGION_OPTIONS = ['US', 'EU', 'APAC', 'LATAM'] as const;
export type Region = typeof REGION_OPTIONS[number];
export const STAGE_OPTIONS = ['application_review', 'phone_screen', 'technical_interview', 'onsite_interview', 'final_round', 'offer_stage', 'background_check'] as const;
export type Stage = typeof STAGE_OPTIONS[number];
export const TEMPLATE_STATUS_OPTIONS = ['draft', 'pending_approval', 'approved', 'archived'] as const;
export type TemplateStatus = typeof TEMPLATE_STATUS_OPTIONS[number];
export const TIER_OPTIONS = ['tier_1', 'tier_2', 'tier_3', 'tier_4'] as const;
export type Tier = typeof TIER_OPTIONS[number];
export const AUDIENCE_TYPE_OPTIONS = ['external', 'internal', 'referral', 'executive', 'agency', 'intern'] as const;
export type AudienceType = typeof AUDIENCE_TYPE_OPTIONS[number];
export const REJECTION_EMAIL_STATUS_OPTIONS = ['pending', 'in_review', 'approved', 'rejected', 'sent', 'failed'] as const;
export type RejectionEmailStatus = typeof REJECTION_EMAIL_STATUS_OPTIONS[number];
export const SLA_STATUS_OPTIONS = ['on_track', 'at_risk', 'breached'] as const;
export type SlaStatus = typeof SLA_STATUS_OPTIONS[number];
export const TRIGGER_POINT_OPTIONS = ['DT-01', 'DT-02', 'DT-03', 'DT-04', 'DT-05', 'DT-06', 'DT-07'] as const;
export type TriggerPoint = typeof TRIGGER_POINT_OPTIONS[number];
export const EXCEPTION_TYPE_OPTIONS = ['none', 'EX-01', 'EX-02', 'EX-03', 'EX-04', 'EX-05', 'EX-06', 'EX-07', 'EX-08'] as const;
export type ExceptionType = typeof EXCEPTION_TYPE_OPTIONS[number];
export const EVENT_TYPE_OPTIONS = ['email_created', 'email_approved', 'email_rejected', 'email_sent', 'email_failed', 'template_created', 'template_updated', 'candidate_updated', 'exception_triggered'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['rejection_email', 'email_template', 'candidate'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export interface Candidate {
  id: string;
  name: string;
  email: string;
  candidate_type: CandidateType;
  region: Region;
  status: CandidateStatus;
  current_stage: Stage;
  position_title: string;
  is_internal: boolean;
  is_silver_medalist: boolean;
  has_legal_hold: boolean;
  referrer_employee_id: string | null;
  employee_id: string | null;
  ats_candidate_id: string;
  created_at: string;
  updated_at: string;
}
export interface CandidateCreate {
  name: string;
  email: string;
  candidate_type: CandidateType;
  region: Region;
  current_stage: Stage;
  position_title: string;
  is_internal?: boolean;
  is_silver_medalist?: boolean;
  has_legal_hold?: boolean;
  referrer_employee_id?: string | null;
  employee_id?: string | null;
  ats_candidate_id: string;
}
export interface CandidateUpdate {
  name?: string;
  email?: string;
  candidate_type?: CandidateType;
  region?: Region;
  status?: CandidateStatus;
  current_stage?: Stage;
  position_title?: string;
  is_internal?: boolean;
  is_silver_medalist?: boolean;
  has_legal_hold?: boolean;
  referrer_employee_id?: string | null;
  employee_id?: string | null;
}
export interface CandidateListParams {
  search?: string;
  status?: CandidateStatus;
  candidate_type?: CandidateType;
  region?: Region;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CandidateListResponse {
  items: Candidate[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EmailTemplate {
  id: string;
  name: string;
  tier: Tier;
  stage: Stage;
  audience_type: AudienceType;
  subject: string;
  body_html: string;
  body_text: string;
  status: TemplateStatus;
  version: number;
  created_at: string;
  updated_at: string;
}
export interface EmailTemplateCreate {
  name: string;
  tier: Tier;
  stage: Stage;
  audience_type: AudienceType;
  subject: string;
  body_html: string;
  body_text: string;
}
export interface EmailTemplateUpdate {
  name?: string;
  tier?: Tier;
  stage?: Stage;
  audience_type?: AudienceType;
  subject?: string;
  body_html?: string;
  body_text?: string;
  status?: TemplateStatus;
}
export interface EmailTemplateListParams {
  search?: string;
  tier?: Tier;
  stage?: Stage;
  audience_type?: AudienceType;
  status?: TemplateStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EmailTemplateListResponse {
  items: EmailTemplate[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RejectionEmail {
  id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  template_id: string;
  template_name: string;
  trigger_point: TriggerPoint;
  exception_type: ExceptionType;
  status: RejectionEmailStatus;
  sla_status: SlaStatus;
  rejection_reason: string;
  subject: string;
  body_preview: string;
  scheduled_at: string | null;
  sent_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  approval_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface RejectionEmailCreate {
  candidate_id: string;
  template_id: string;
  trigger_point: TriggerPoint;
  exception_type?: ExceptionType;
  rejection_reason: string;
  scheduled_at?: string | null;
}
export interface RejectionEmailUpdate {
  template_id?: string;
  exception_type?: ExceptionType;
  rejection_reason?: string;
  scheduled_at?: string | null;
}
export interface RejectionEmailListParams {
  search?: string;
  status?: RejectionEmailStatus;
  exception_type?: ExceptionType;
  trigger_point?: TriggerPoint;
  sla_status?: SlaStatus;
  sort_by?: 'scheduled_at' | 'created_at' | 'candidate_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RejectionEmailListResponse {
  items: RejectionEmail[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLog {
  id: string;
  event_type: EventType;
  entity_type: EntityType;
  entity_id: string;
  actor: string;
  description: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}
export interface AuditLogListParams {
  search?: string;
  event_type?: EventType;
  entity_type?: EntityType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLog[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_pending: number;
  total_in_review: number;
  total_sent_today: number;
  total_failed: number;
  sla_on_track: number;
  sla_at_risk: number;
  sla_breached: number;
  automation_rate: number;
  avg_time_to_rejection_hours: number;
}
export interface RecentActivityResponse {
  items: AuditLog[];
}