/**
 * TypeScript Type Definitions for Frontend
 */

export interface User {
  id: string;
  email: string;
  role: 'user' | 'admin';
  subscriptionPlatform: 'plex' | 'jellyfin' | null;
  subscriptionStatus: 'active' | 'expired' | 'pending';
  subscriptionEnd: string | null;
  createdAt?: string;
  lastLogin?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface MediaItem {
  id: string;
  plexId: string;
  title: string;
  year?: number;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  synopsis?: string | null;
  genres: string[];
  rating?: number | null;
  duration?: number | null;
  type: 'movie' | 'series';
  director?: string | null;
  cast?: string[];
  studio?: string | null;
  addedAt?: string | null;
}

export interface Payment {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  planType: 'monthly' | 'yearly';
  platform: 'plex' | 'jellyfin';
  btcpayInvoiceId?: string;
  status: 'pending' | 'processing' | 'confirmed' | 'expired' | 'cancelled';
  createdAt: string;
  confirmedAt?: string | null;
}

export interface Plan {
  id: 'monthly' | 'yearly';
  name: string;
  price: number;
  currency: string;
  duration: number;
  durationUnit: string;
  features: string[];
  savings?: string;
}

export interface Platform {
  id: 'plex' | 'jellyfin';
  name: string;
  description: string;
  features: string[];
  color: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CatalogFilters {
  page?: number;
  limit?: number;
  type?: 'movie' | 'series' | 'all';
  genre?: string;
  year?: number;
  search?: string;
  sort?: 'title' | 'year' | 'rating' | 'addedAt';
  order?: 'asc' | 'desc';
}

export interface DashboardStats {
  users: {
    total: number;
    active: number;
    expired: number;
    pending: number;
  };
  platforms: {
    plex: number;
    jellyfin: number;
  };
  revenue: {
    month: number;
    currency: string;
  };
  catalog: {
    movies: number;
    series: number;
    lastSync: string | null;
    lastSyncStatus: string | null;
  };
  recentPayments: Array<{
    id: string;
    email: string;
    amount: number;
    planType: string;
    platform: string;
    confirmedAt: string;
  }>;
}

export interface SyncLog {
  id: string;
  type: string;
  status: string;
  itemsCount?: number;
  errorMessage?: string;
  duration?: number;
  createdAt: string;
}

export interface WizarrInvitation {
  id: string;
  invitationCode: string;
  platform: 'plex' | 'jellyfin';
  used: boolean;
  createdAt: string;
  usedAt?: string | null;
}
