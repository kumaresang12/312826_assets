// Feedback types

export type FeedbackCategory = "customer_feedback" | "employee_satisfaction";

export type FeedbackTag =
  | "product"
  | "support"
  | "workplace"
  | "management"
  | "compensation"
  | "general";

export interface FeedbackCreate {
  rating: number;
  comment: string;
  category: FeedbackCategory;
  tags: FeedbackTag[];
}

export interface Feedback {
  id: string;
  rating: number;
  comment: string;
  category: FeedbackCategory;
  tags: FeedbackTag[];
  createdAt: string;
}

export interface FeedbackResponse {
  success: boolean;
  data: Feedback;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

export interface FeedbackListData {
  feedback: Feedback[];
  pagination: PaginationInfo;
}

export interface FeedbackListResponse {
  success: boolean;
  data: FeedbackListData;
}

export interface AuthVerifyRequest {
  password: string;
}

export interface AuthVerifyResponse {
  success: boolean;
  token: string;
  expiresIn: number;
}

export interface ErrorDetail {
  code: string;
  message: string;
  attemptsRemaining?: number;
}

export interface ErrorResponse {
  success: boolean;
  error: ErrorDetail;
}

// Category display names
export const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  customer_feedback: "Customer Feedback",
  employee_satisfaction: "Employee Satisfaction Survey",
};

// Tag display names
export const TAG_LABELS: Record<FeedbackTag, string> = {
  product: "Product/Service",
  support: "Customer Support",
  workplace: "Workplace Environment",
  management: "Management",
  compensation: "Compensation & Benefits",
  general: "General",
};

// Rating labels
export const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};
