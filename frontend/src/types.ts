export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const CAMPAIGN_TYPE_OPTIONS = ['welcome', 'nurture', 'scoring', 'alert'] as const;
export type CampaignType = typeof CAMPAIGN_TYPE_OPTIONS[number];

export const CAMPAIGN_STATUS_OPTIONS = ['draft', 'active', 'paused', 'completed'] as const;
export type CampaignStatus = typeof CAMPAIGN_STATUS_OPTIONS[number];

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  type: CampaignType;
  status: CampaignStatus;
  triggers: string[];
  constraints: Record<string, unknown> | null;
  flow_steps: Record<string, unknown>[];
  created_at: string;
  updated_at: string;
}

export interface CampaignCreate {
  name: string;
  description: string | null;
  type: CampaignType;
  triggers: string[];
  constraints: Record<string, unknown> | null;
  flow_steps: Record<string, unknown>[];
}

export interface CampaignUpdate {
  name?: string;
  description?: string | null;
  status?: CampaignStatus;
  constraints?: Record<string, unknown> | null;
  flow_steps?: Record<string, unknown>[];
}

export interface CampaignListParams {
  status?: CampaignStatus;
  type?: CampaignType;
  page?: number;
  page_size?: number;
}

export interface CampaignListResponse {
  campaigns: Campaign[];
  total: number;
  page: number;
  page_size: number;
}

export const COMPANY_SIZE_OPTIONS = ['1-100', '101-1000', '1001-5000', '5001-10000', '10000+'] as const;
export type CompanySize = typeof COMPANY_SIZE_OPTIONS[number];

export const LEAD_STATUS_OPTIONS = ['inquiry', 'marketing_engaged', 'mql', 'sal', 'sql', 'sales_engaged'] as const;
export type LeadStatus = typeof LEAD_STATUS_OPTIONS[number];

export interface Lead {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  company: string;
  job_title: string | null;
  company_size: CompanySize | null;
  industry: string | null;
  phone: string | null;
  lead_score: number;
  lead_status: LeadStatus;
  territory: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  consent_gdpr: boolean;
  consent_ccpa: boolean;
  consent_casl: boolean;
  do_not_contact: boolean;
  last_engagement_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadCreate {
  email: string;
  first_name: string;
  last_name: string;
  company: string;
  job_title: string | null;
  company_size: CompanySize | null;
  industry: string | null;
  phone: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  consent_gdpr: boolean;
  consent_ccpa: boolean;
  consent_casl: boolean;
}

export interface LeadUpdate {
  first_name?: string;
  last_name?: string;
  company?: string;
  job_title?: string | null;
  company_size?: CompanySize | null;
  industry?: string | null;
  phone?: string | null;
  lead_score?: number;
  lead_status?: LeadStatus;
  territory?: string | null;
  do_not_contact?: boolean;
  last_engagement_date?: string | null;
}

export interface LeadListParams {
  status?: LeadStatus;
  score_min?: number;
  score_max?: number;
  territory?: string;
  page?: number;
  page_size?: number;
}

export interface LeadListResponse {
  leads: Lead[];
  total: number;
  page: number;
  page_size: number;
}

export const ALERT_STATUS_OPTIONS = ['pending', 'sent', 'acknowledged', 'failed'] as const;
export type AlertStatus = typeof ALERT_STATUS_OPTIONS[number];

export const ALERT_TYPE_OPTIONS = ['demo_request', 'email_reply', 'high_score', 'pricing_visit', 'high_value_account'] as const;
export type AlertType = typeof ALERT_TYPE_OPTIONS[number];

export interface SalesAlert {
  id: string;
  lead_id: string;
  alert_type: AlertType;
  status: AlertStatus;
  territory: string;
  assigned_to: string | null;
  message: string | null;
  metadata: Record<string, unknown> | null;
  sent_at: string | null;
  acknowledged_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SalesAlertCreate {
  lead_id: string;
  alert_type: AlertType;
  territory: string;
  assigned_to: string | null;
  message: string | null;
  metadata: Record<string, unknown> | null;
}

export interface SalesAlertUpdate {
  status?: AlertStatus;
  assigned_to?: string | null;
  acknowledged_at?: string | null;
}

export interface SalesAlertListParams {
  status?: AlertStatus;
  alert_type?: AlertType;
  territory?: string;
  page?: number;
  page_size?: number;
}

export interface SalesAlertListResponse {
  alerts: SalesAlert[];
  total: number;
  page: number;
  page_size: number;
}