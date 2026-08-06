export const LEAD_STATUS_OPTIONS = ['new', 'pending_review', 'in_progress', 'qualified', 'disqualified'] as const;
export type LeadStatus = typeof LEAD_STATUS_OPTIONS[number];
export const INDUSTRY_OPTIONS = ['technology', 'healthcare', 'finance', 'manufacturing', 'retail', 'education', 'government', 'other'] as const;
export type Industry = typeof INDUSTRY_OPTIONS[number];
export const LEAD_SOURCE_OPTIONS = ['website', 'referral', 'trade_show', 'cold_call', 'social_media', 'advertising', 'partner', 'other'] as const;
export type LeadSource = typeof LEAD_SOURCE_OPTIONS[number];
export const BUDGET_RANGE_OPTIONS = ['under_10k', '10k_50k', '50k_100k', '100k_500k', 'over_500k'] as const;
export type BudgetRange = typeof BUDGET_RANGE_OPTIONS[number];
export const TIMELINE_OPTIONS = ['immediate', '1_3_months', '3_6_months', '6_12_months', 'over_12_months'] as const;
export type Timeline = typeof TIMELINE_OPTIONS[number];
export const PRODUCT_INTEREST_OPTIONS = ['crm', 'erp', 'analytics', 'marketing_automation', 'customer_service', 'field_service', 'multiple'] as const;
export type ProductInterest = typeof PRODUCT_INTEREST_OPTIONS[number];
export const DECISION_AUTHORITY_OPTIONS = ['decision_maker', 'influencer', 'evaluator', 'end_user'] as const;
export type DecisionAuthority = typeof DECISION_AUTHORITY_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['sales_rep', 'manager'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const ASSIGNMENT_REASON_OPTIONS = ['territory', 'expertise', 'availability', 'other'] as const;
export type AssignmentReason = typeof ASSIGNMENT_REASON_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['lead_submitted', 'lead_assigned', 'assignment_confirmed'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface LeadCreate {
  full_name: string;
  email: string;
  phone: string;
  company_name: string;
  industry: Industry;
  lead_source: LeadSource;
  budget_range: BudgetRange;
  timeline: Timeline;
  product_interest: ProductInterest;
  decision_authority: DecisionAuthority;
  qualification_notes: string;
}
export interface LeadUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  company_name?: string;
  industry?: Industry;
  lead_source?: LeadSource;
  budget_range?: BudgetRange;
  timeline?: Timeline;
  product_interest?: ProductInterest;
  decision_authority?: DecisionAuthority;
  qualification_notes?: string;
  status?: LeadStatus;
}
export interface LeadResponse {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  company_name: string;
  industry: string;
  lead_source: string;
  budget_range: string;
  timeline: string;
  product_interest: string;
  decision_authority: string;
  qualification_notes: string;
  quality_score: number;
  status: LeadStatus;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  submitted_by_id: string | null;
  submitted_by_name: string | null;
  assignment_reason: string | null;
  assignment_notes: string | null;
  assignment_date: string | null;
  submitted_at: string | null;
  reassignment_count: number;
  created_at: string;
  updated_at: string;
}
export interface LeadListResponse {
  items: LeadResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LeadListParams {
  status?: LeadStatus;
  lead_source?: string;
  product_interest?: string;
  min_quality_score?: number;
  max_quality_score?: number;
  assigned_to_id?: string;
  submitted_by_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LeadAssignment {
  assigned_to_id: string;
  assignment_reason: AssignmentReason;
  assignment_notes?: string;
}
export interface QualityScoreBreakdown {
  total_score: number;
  field_completeness_score: number;
  budget_score: number;
  timeline_score: number;
  authority_score: number;
  is_submittable: boolean;
  missing_fields: string[];
}
export interface AssignmentHistoryResponse {
  id: string;
  lead_id: string;
  previous_owner_id: string | null;
  previous_owner_name: string | null;
  new_owner_id: string;
  new_owner_name: string;
  assignment_reason: string;
  assignment_notes: string | null;
  assigned_by_id: string;
  assigned_by_name: string;
  created_at: string;
}
export interface TeamMemberCreate {
  full_name: string;
  email: string;
  role: TeamRole;
  is_active?: boolean;
}
export interface TeamMemberUpdate {
  full_name?: string;
  email?: string;
  role?: TeamRole;
  is_active?: boolean;
}
export interface TeamMemberResponse {
  id: string;
  full_name: string;
  email: string;
  role: TeamRole;
  is_active: boolean;
  active_leads_count: number;
  total_assigned_count: number;
  has_high_workload: boolean;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberListParams {
  role?: TeamRole;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface NotificationResponse {
  id: string;
  recipient_id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
  lead_id: string | null;
  is_read: boolean;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  unread_count: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface NotificationListParams {
  is_read?: boolean;
  notification_type?: NotificationType;
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_leads: number;
  pending_review_count: number;
  in_progress_count: number;
  qualified_count: number;
  disqualified_count: number;
  average_quality_score: number;
  leads_submitted_today: number;
  leads_assigned_today: number;
}