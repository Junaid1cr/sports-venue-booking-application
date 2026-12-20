export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Venue {
  id: string;
  name: string;
  sport: string;
  city: string;
  location: string;
  pricePerSlot: number;
  description?: string | null;
  imageUrl?: string | null;
  openTime: string;
  closeTime: string;
  amenities: string[];
  rating?: number | null;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface VenueFilterOptions {
  sports: string[];
  cities: string[];
  locations: string[];
}

export type SlotStatus = 'AVAILABLE' | 'BOOKED' | 'BLOCKED';

export interface Slot {
  id: string;
  venueId: string;
  startTime: string; // ISO instant
  endTime: string; // ISO instant
  status: SlotStatus;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  slotId: string;
  userId: string;
  status: BookingStatus;
  createdAt: string;
  slot?: Slot & { venue?: Venue };
}
