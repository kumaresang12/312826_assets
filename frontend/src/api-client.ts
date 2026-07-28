/**
 * API client for the Feedback Form Application
 */

import type {
  FeedbackCreate,
  FeedbackWithMessage,
  FeedbackListResponse,
  FeedbackFilters,
  AnalyticsSummary,
  RatingDistributionResponse,
  TrendsResponse,
  Feedback,
} from "./types";

// Base URL from Vite environment
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Helper to build query string from object
 */
function buildQueryString(params: Record<string, string | number | undefined>): string {
  const filtered = Object.entries(params).filter(([, v]) => v !== undefined && v !== "");
  if (filtered.length === 0) return "";
  return "?" + filtered.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join("&");
}

// ============ Feedback API ============

/**
 * Submit new feedback
 */
export async function submitFeedback(data: FeedbackCreate): Promise<FeedbackWithMessage> {
  const response = await fetch(`${BASE}/api/v1/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Failed to submit feedback" }));
    throw new Error(error.detail || "Failed to submit feedback");
  }

  return response.json();
}

/**
 * Get paginated list of feedback
 */
export async function getFeedbackList(filters?: FeedbackFilters): Promise<FeedbackListResponse> {
  const params: Record<string, string | number | undefined> = {};

  if (filters) {
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.rating && filters.rating.length > 0) {
      params.rating = filters.rating.join(",");
    }
  }

  const queryString = buildQueryString(params);
  const response = await fetch(`${BASE}/api/v1/feedback${queryString}`);

  if (!response.ok) {
    throw new Error("Failed to fetch feedback list");
  }

  return response.json();
}

/**
 * Get single feedback by ID
 */
export async function getFeedbackById(id: string): Promise<Feedback> {
  const response = await fetch(`${BASE}/api/v1/feedback/${id}`);

  if (!response.ok) {
    throw new Error("Feedback not found");
  }

  return response.json();
}

/**
 * Delete feedback by ID
 */
export async function deleteFeedback(id: string): Promise<void> {
  const response = await fetch(`${BASE}/api/v1/feedback/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Failed to delete feedback");
  }
}

// ============ Analytics API ============

/**
 * Get analytics summary
 */
export async function getAnalyticsSummary(
  startDate?: string,
  endDate?: string
): Promise<AnalyticsSummary> {
  const params: Record<string, string | undefined> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const queryString = buildQueryString(params);
  const response = await fetch(`${BASE}/api/v1/analytics/summary${queryString}`);

  if (!response.ok) {
    throw new Error("Failed to fetch analytics summary");
  }

  return response.json();
}

/**
 * Get rating distribution
 */
export async function getRatingDistribution(
  startDate?: string,
  endDate?: string
): Promise<RatingDistributionResponse> {
  const params: Record<string, string | undefined> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const queryString = buildQueryString(params);
  const response = await fetch(`${BASE}/api/v1/analytics/distribution${queryString}`);

  if (!response.ok) {
    throw new Error("Failed to fetch rating distribution");
  }

  return response.json();
}

/**
 * Get trends data
 */
export async function getTrends(
  period: "day" | "week" | "month" = "day",
  startDate?: string,
  endDate?: string
): Promise<TrendsResponse> {
  const params: Record<string, string | undefined> = { period };
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const queryString = buildQueryString(params);
  const response = await fetch(`${BASE}/api/v1/analytics/trends${queryString}`);

  if (!response.ok) {
    throw new Error("Failed to fetch trends");
  }

  return response.json();
}

// ============ Export API ============

/**
 * Export feedback as CSV
 */
export async function exportFeedbackCSV(
  startDate?: string,
  endDate?: string,
  ratings?: number[]
): Promise<Blob> {
  const params: Record<string, string | undefined> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  if (ratings && ratings.length > 0) params.rating = ratings.join(",");

  const queryString = buildQueryString(params);
  const response = await fetch(`${BASE}/api/v1/export/csv${queryString}`);

  if (!response.ok) {
    throw new Error("Failed to export CSV");
  }

  return response.blob();
}

/**
 * Download CSV file
 */
export function downloadCSV(blob: Blob, filename?: string): void {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || `feedback_export_${new Date().toISOString().split("T")[0].replace(/-/g, "")}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}
