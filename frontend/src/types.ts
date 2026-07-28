/**
 * Types for Feedback API
 */

export interface FeedbackCreate {
  name: string;
  email: string;
  rating: number;
  comment: string;
}

export interface Feedback {
  id: string;
  name: string;
  email: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Pagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

export interface FeedbackResponse {
  success: boolean;
  data: Feedback;
  message: string;
}

export interface FeedbackListResponse {
  success: boolean;
  data: Feedback[];
  pagination: Pagination;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ErrorResponse {
  success: boolean;
  errors: ValidationError[];
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  services: {
    database: string;
    api: string;
  };
}

export interface FeedbackFormData {
  name: string;
  email: string;
  rating: number;
  comment: string;
}

export interface FeedbackFilters {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
}
