import type {
  AuthVerifyRequest,
  AuthVerifyResponse,
  FeedbackCreate,
  FeedbackListResponse,
  FeedbackResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export async function submitFeedback(
  data: FeedbackCreate
): Promise<FeedbackResponse> {
  const response = await fetch(`${BASE}/api/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail?.error?.message || "Failed to submit feedback");
  }

  return response.json();
}

export async function verifyPassword(
  data: AuthVerifyRequest
): Promise<AuthVerifyResponse> {
  const response = await fetch(`${BASE}/api/auth/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.detail?.error?.message || "Authentication failed"
    );
  }

  return response.json();
}

export interface FeedbackListParams {
  page?: number;
  limit?: number;
  category?: string;
  minRating?: number;
  maxRating?: number;
  startDate?: string;
  endDate?: string;
}

export async function getFeedbackList(
  token: string,
  params?: FeedbackListParams
): Promise<FeedbackListResponse> {
  const queryParams = new URLSearchParams();

  if (params?.page) queryParams.set("page", params.page.toString());
  if (params?.limit) queryParams.set("limit", params.limit.toString());
  if (params?.category) queryParams.set("category", params.category);
  if (params?.minRating) queryParams.set("minRating", params.minRating.toString());
  if (params?.maxRating) queryParams.set("maxRating", params.maxRating.toString());
  if (params?.startDate) queryParams.set("startDate", params.startDate);
  if (params?.endDate) queryParams.set("endDate", params.endDate);

  const url = queryParams.toString()
    ? `${BASE}/api/feedback?${queryParams.toString()}`
    : `${BASE}/api/feedback`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail?.error?.message || "Failed to fetch feedback");
  }

  return response.json();
}
