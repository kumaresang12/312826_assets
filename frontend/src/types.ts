/**
 * TypeScript types for the Feedback Form Application
 */

// ============ Feedback Types ============

export interface Feedback {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface FeedbackCreate {
  rating: number;
  comment?: string | null;
}

export interface FeedbackWithMessage extends Feedback {
  message: string;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

export interface FeedbackListResponse {
  data: Feedback[];
  pagination: PaginationInfo;
}

// ============ Analytics Types ============

export interface RecentActivity {
  last24Hours: number;
  last7Days: number;
}

export interface RatingBreakdown {
  [key: string]: number;
}

export interface AnalyticsSummary {
  totalSubmissions: number;
  averageRating: number;
  ratingBreakdown: RatingBreakdown;
  recentActivity: RecentActivity;
}

export interface RatingDistributionItem {
  rating: number;
  count: number;
  percentage: number;
}

export interface RatingDistributionResponse {
  distribution: RatingDistributionItem[];
}

export interface TrendDataPoint {
  date: string;
  averageRating: number;
  count: number;
}

export interface TrendsResponse {
  period: string;
  data: TrendDataPoint[];
}

// ============ Filter Types ============

export interface FeedbackFilters {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  rating?: number[];
}

export interface DateRange {
  startDate: string | null;
  endDate: string | null;
}

// ============ Health Types ============

export interface HealthResponse {
  status: string;
  service: string;
}
