/**
 * API client for Feedback endpoints
 */
import type {
  FeedbackCreate,
  FeedbackResponse,
  FeedbackListResponse,
  FeedbackFilters,
  HealthResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Submit new feedback
 */
export async function submitFeedback(data: FeedbackCreate): Promise<FeedbackResponse> {
  const response = await fetch(`${BASE}/api/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to submit feedback");
  }

  return response.json();
}

/**
 * Get all feedback with pagination
 */
export async function getFeedback(filters?: FeedbackFilters): Promise<FeedbackListResponse> {
  const params = new URLSearchParams();
  
  if (filters?.page) params.set("page", filters.page.toString());
  if (filters?.limit) params.set("limit", filters.limit.toString());
  if (filters?.sort) params.set("sort", filters.sort);
  if (filters?.order) params.set("order", filters.order);

  const queryString = params.toString();
  const url = `${BASE}/api/feedback${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to fetch feedback");
  }

  return response.json();
}

/**
 * Health check
 */
export async function healthCheck(): Promise<HealthResponse> {
  const response = await fetch(`${BASE}/api/health`);

  if (!response.ok) {
    throw new Error("Health check failed");
  }

  return response.json();
}
