import type {
  AuthResponse,
  Booking,
  Paginated,
  Slot,
  User,
  Venue,
  VenueFilterOptions,
} from './types';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

const TOKEN_KEY = 'svb.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = false } = opts;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (auth) {
    const token = tokenStore.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(', ')
      : (data?.message ?? `Request failed (${res.status})`);
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, auth = false) => request<T>(path, { auth }),
  post: <T>(path: string, body?: unknown, auth = false) =>
    request<T>(path, { method: 'POST', body, auth }),
  patch: <T>(path: string, body?: unknown, auth = false) =>
    request<T>(path, { method: 'PATCH', body, auth }),
  del: <T>(path: string, auth = false) =>
    request<T>(path, { method: 'DELETE', auth }),
};

// ---- Auth endpoints ----
export const authApi = {
  register: (name: string, email: string, password: string) =>
    api.post<AuthResponse>('/auth/register', { name, email, password }),
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }),
  me: () => api.get<User>('/auth/me', true),
};

// ---- Venue endpoints ----
export interface VenueFilters {
  q?: string;
  sport?: string;
  city?: string;
  location?: string;
  page?: number;
  limit?: number;
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => [k, String(v)] as [string, string]);
  if (entries.length === 0) return '';
  return `?${new URLSearchParams(entries).toString()}`;
}

export const venuesApi = {
  list: (filters: VenueFilters = {}) =>
    api.get<Paginated<Venue>>(
      `/venues${toQuery({
        q: filters.q,
        sport: filters.sport,
        city: filters.city,
        location: filters.location,
        page: filters.page,
        limit: filters.limit,
      })}`,
    ),
  filterOptions: () => api.get<VenueFilterOptions>('/venues/filters'),
  get: (id: string) => api.get<Venue>(`/venues/${id}`),
};

export const amenitiesApi = {
  list: () => api.get<string[]>('/amenities'),
};

// ---- Slot endpoints ----
export const slotsApi = {
  availableDates: (venueId: string) =>
    api.get<string[]>(`/venues/${venueId}/slots/dates`),
  byDate: (venueId: string, date: string) =>
    api.get<Slot[]>(`/venues/${venueId}/slots?date=${date}`),
};

// ---- Booking endpoints ----
export const bookingsApi = {
  create: (slotId: string) => api.post<Booking>('/bookings', { slotId }, true),
  listMine: () => api.get<Booking[]>('/bookings', true),
  cancel: (id: string) => api.del<Booking>(`/bookings/${id}`, true),
};

// ---- Admin endpoints ----
export interface VenueInput {
  name: string;
  sport: string;
  city: string;
  location: string;
  pricePerSlot: number;
  description?: string;
  imageUrl?: string;
  openTime?: string;
  closeTime?: string;
  amenities?: string[];
}

export interface AdminBooking extends Booking {
  user?: { id: string; name: string; email: string };
}

export const adminApi = {
  createVenue: (data: VenueInput) =>
    api.post<Venue>('/admin/venues', data, true),
  updateVenue: (id: string, data: Partial<VenueInput>) =>
    api.patch<Venue>(`/admin/venues/${id}`, data, true),
  deleteVenue: (id: string) =>
    api.del<{ id: string }>(`/admin/venues/${id}`, true),
  createSlots: (
    venueId: string,
    date: string,
    slots: { startTime: string; endTime: string }[],
  ) => api.post<Slot[]>(`/admin/venues/${venueId}/slots`, { date, slots }, true),
  deleteSlot: (id: string) =>
    api.del<{ id: string }>(`/admin/slots/${id}`, true),
  bookings: (page = 1, limit = 20) =>
    api.get<Paginated<AdminBooking>>(
      `/admin/bookings?page=${page}&limit=${limit}`,
      true,
    ),
};

export interface HealthResponse {
  status: string;
  db: string;
  timestamp: string;
}
export const getHealth = () => api.get<HealthResponse>('/health');
