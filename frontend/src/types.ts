export const SEGMENT_OPTIONS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10'] as const;
export type Segment = typeof SEGMENT_OPTIONS[number];
export const SOURCE_OPTIONS = ['LC-01', 'LC-02', 'LC-03', 'LC-04', 'LC-05', 'LC-06', 'LC-07'] as const;
export type Source = typeof SOURCE_OPTIONS[number];
export const LEAD_STATUS_OPTIONS = ['new', 'contacted', 'qualified', 'nurturing', 'converted', 'disqualified'] as const;
export type LeadStatus = typeof LEAD_STATUS_OPTIONS[number];
export const TRACK_OPTIONS = ['A', 'B', 'C', 'D'] as const;
export type Track = typeof TRACK_OPTIONS[number];
export const CAMPAIGN_STATUS_OPTIONS = ['draft', 'active', 'paused', 'completed'] as const;
export type CampaignStatus = typeof CAMPAIGN_STATUS_OPTIONS[number];
export const TEMPLATE_TYPE_OPTIONS = ['welcome', 'nurture', 'trigger', 'notification'] as const;
export type TemplateType = typeof TEMPLATE_TYPE_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['active', 'completed', 'unsubscribed'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export interface LeadResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  company_name: string;
  phone: string;
  job_title: string;
  source: Source;
  score: number;
  segment: Segment;
  status: LeadStatus;
  assigned_to: string | null;
  gdpr_consent: boolean;
  ccpa_do_not_sell: boolean;
  last_activity_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface LeadCreate {
  email: string;
  first_name?: string;
  last_name?: string;
  company_name?: string;
  phone?: string;
  job_title?: string;
  source: Source;
  gdpr_consent?: boolean;
  ccpa_do_not_sell?: boolean;
}
export interface LeadUpdate {
  first_name?: string;
  last_name?: string;
  company_name?: string;
  phone?: string;
  job_title?: string;
  status?: LeadStatus;
  assigned_to?: string;
  gdpr_consent?: boolean;
  ccpa_do_not_sell?: boolean;
}
export interface LeadListParams {
  search?: string;
  segment?: Segment;
  source?: Source;
  status?: LeadStatus;
  min_score?: number;
  max_score?: number;
  sort_by?: 'score' | 'created_at' | 'last_activity_at' | 'company_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LeadListResponse {
  items: LeadResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CampaignResponse {
  id: string;
  name: string;
  description: string | null;
  track: Track;
  target_segments: string[];
  status: CampaignStatus;
  enrolled_count: number;
  created_at: string;
  updated_at: string;
}
export interface CampaignCreate {
  name: string;
  description?: string;
  track: Track;
  target_segments?: Segment[];
  status?: CampaignStatus;
}
export interface CampaignUpdate {
  name?: string;
  description?: string;
  target_segments?: Segment[];
  status?: CampaignStatus;
}
export interface CampaignListParams {
  search?: string;
  track?: Track;
  status?: CampaignStatus;
  sort_by?: 'name' | 'created_at' | 'enrolled_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CampaignListResponse {
  items: CampaignResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EnrollmentResponse {
  id: string;
  lead_id: string;
  campaign_id: string;
  enrolled_at: string;
  status: EnrollmentStatus;
}
export interface EmailTemplateResponse {
  id: string;
  name: string;
  template_code: string | null;
  subject: string;
  body_html: string;
  body_text: string | null;
  template_type: TemplateType;
  track: Track | null;
  sequence_order: number | null;
  created_at: string;
  updated_at: string;
}
export interface EmailTemplateCreate {
  name: string;
  template_code?: string;
  subject: string;
  body_html: string;
  body_text?: string;
  template_type: TemplateType;
  track?: Track | null;
  sequence_order?: number | null;
}
export interface EmailTemplateUpdate {
  name?: string;
  subject?: string;
  body_html?: string;
  body_text?: string;
  track?: Track | null;
  sequence_order?: number | null;
}
export interface EmailTemplateListParams {
  search?: string;
  template_type?: TemplateType;
  track?: Track;
  page?: number;
  page_size?: number;
}
export interface EmailTemplateListResponse {
  items: EmailTemplateResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_leads: number;
  hot_leads: number;
  active_campaigns: number;
  email_templates: number;
  avg_score: number;
  leads_today: number;
  conversion_rate: number;
}
export interface SegmentDistribution {
  segment: Segment;
  count: number;
  percentage: number;
}