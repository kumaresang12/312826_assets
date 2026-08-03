export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, any> | null;
}

export interface CloudAccountRequest {
  account_name: string;
  cloud_provider: 'aws' | 'azure' | 'gcp';
  external_account_id: string;
  credentials?: Record<string, any>;
  is_active?: boolean;
}

export interface CloudAccountResponse {
  id: string;
  account_name: string;
  cloud_provider: 'aws' | 'azure' | 'gcp';
  external_account_id: string;
  is_active: boolean;
  status: 'active' | 'inactive' | 'error';
  last_sync_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CostDataResponse {
  id: string;
  date: string;
  cloud_provider: 'aws' | 'azure' | 'gcp';
  account_id: string;
  account_name: string;
  total_cost: number;
  currency: string;
  validation_status: 'validated' | 'pending' | 'failed';
  data_source: string;
  ingestion_timestamp: string;
}

export interface CostAlertRequest {
  name: string;
  description?: string;
  alert_type: 'threshold_breach' | 'month_over_month' | 'anomaly';
  threshold_value: number;
  threshold_type: 'percentage' | 'absolute';
  account_id?: string | null;
  cloud_provider?: 'aws' | 'azure' | 'gcp' | null;
  is_enabled?: boolean;
}

export interface CostAlertResponse {
  id: string;
  name: string;
  description: string;
  alert_type: 'threshold_breach' | 'month_over_month' | 'anomaly';
  threshold_value: number;
  threshold_type: 'percentage' | 'absolute';
  account_id: string | null;
  cloud_provider: 'aws' | 'azure' | 'gcp' | null;
  is_enabled: boolean;
  status: 'active' | 'resolved' | 'snoozed';
  severity: 'low' | 'medium' | 'high';
  last_triggered_at: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CloudAccountListResponse {
  accounts: CloudAccountResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CostDataListResponse {
  cost_records: CostDataResponse[];
  total: number;
  page: number;
  page_size: number;
  summary: {
    total_cost: number;
    avg_daily_cost: number;
    cost_by_provider: Record<string, number>;
  };
}

export interface CostAlertListResponse {
  alerts: CostAlertResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardSummaryResponse {
  total_spend: number;
  spend_by_provider: {
    aws: number;
    azure: number;
    gcp: number;
  };
  month_over_month_change: number;
  active_alerts: number;
  top_spending_accounts: Array<{
    account_name: string;
    provider: string;
    cost: number;
  }>;
  monthly_trend: Array<{
    month: string;
    total_cost: number;
    aws_cost: number;
    azure_cost: number;
    gcp_cost: number;
  }>;
}

export interface CloudAccountListParams {
  provider?: 'aws' | 'azure' | 'gcp';
  status?: 'active' | 'inactive' | 'error';
  page?: number;
  page_size?: number;
}

export interface CostDataListParams {
  account_id?: string;
  provider?: string[];
  date_from?: string;
  date_to?: string;
  group_by?: 'provider' | 'account' | 'month';
  page?: number;
  page_size?: number;
}

export interface CostAlertListParams {
  account_id?: string;
  status?: string[];
  severity?: string[];
  page?: number;
  page_size?: number;
}

export interface ExportCostDataParams {
  account_id?: string;
  provider?: 'aws' | 'azure' | 'gcp';
  date_from?: string;
  date_to?: string;
  format?: 'csv' | 'excel';
}

export interface ResolveAlertRequest {
  resolution_notes?: string;
}

export interface HealthCheckResponse {
  status: string;
}

export const CLOUD_PROVIDER_OPTIONS = ['aws', 'azure', 'gcp'] as const;
export type CloudProvider = typeof CLOUD_PROVIDER_OPTIONS[number];

export const ACCOUNT_STATUS_OPTIONS = ['active', 'inactive', 'error'] as const;
export type AccountStatus = typeof ACCOUNT_STATUS_OPTIONS[number];

export const ALERT_TYPE_OPTIONS = ['threshold_breach', 'month_over_month', 'anomaly'] as const;
export type AlertType = typeof ALERT_TYPE_OPTIONS[number];

export const THRESHOLD_TYPE_OPTIONS = ['percentage', 'absolute'] as const;
export type ThresholdType = typeof THRESHOLD_TYPE_OPTIONS[number];

export const ALERT_STATUS_OPTIONS = ['active', 'resolved', 'snoozed'] as const;
export type AlertStatus = typeof ALERT_STATUS_OPTIONS[number];

export const SEVERITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export const VALIDATION_STATUS_OPTIONS = ['validated', 'pending', 'failed'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];

export const GROUP_BY_OPTIONS = ['provider', 'account', 'month'] as const;
export type GroupBy = typeof GROUP_BY_OPTIONS[number];

export const EXPORT_FORMAT_OPTIONS = ['csv', 'excel'] as const;
export type ExportFormat = typeof EXPORT_FORMAT_OPTIONS[number];

export const DASHBOARD_PERIOD_OPTIONS = ['current_month', 'last_month', 'last_3_months', 'last_12_months'] as const;
export type DashboardPeriod = typeof DASHBOARD_PERIOD_OPTIONS[number];