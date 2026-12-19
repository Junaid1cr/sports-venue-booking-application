/** Minimal fetch wrapper around the API. Auth + typed endpoints come in later phases. */
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Request failed: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export interface HealthResponse {
  status: string;
  db: string;
  timestamp: string;
}

export const getHealth = () => apiGet<HealthResponse>('/health');
