import type { RateResponse, ConvertRequest, ConvertResponse } from './types';

/** Base URL for API calls - matches the backend BASE_PATH prefix */
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * Get the current exchange rate
 */
export async function getRate(): Promise<RateResponse> {
  const response = await fetch(`${BASE}/api/rate`);
  if (!response.ok) {
    throw new Error('Failed to fetch exchange rate');
  }
  return response.json();
}

/**
 * Convert an amount between currencies
 */
export async function convert(request: ConvertRequest): Promise<ConvertResponse> {
  const response = await fetch(`${BASE}/api/convert`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    throw new Error('Failed to convert amount');
  }
  return response.json();
}

/**
 * Health check endpoint
 */
export async function healthCheck(): Promise<{ status: string; service: string }> {
  const response = await fetch(`${BASE}/api/health`);
  if (!response.ok) {
    throw new Error('Service unavailable');
  }
  return response.json();
}
