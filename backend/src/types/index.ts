/**
 * TypeScript Type Definitions
 */

export interface PlexMediaItem {
  ratingKey: string;
  title: string;
  year?: number;
  thumb?: string;
  art?: string;
  summary?: string;
  Genre?: { tag: string }[];
  rating?: number;
  duration?: number;
  type: 'movie' | 'show';
  Director?: { tag: string }[];
  Role?: { tag: string }[];
  studio?: string;
  addedAt?: number;
}

export interface PlexLibraryResponse {
  MediaContainer: {
    size: number;
    Metadata?: PlexMediaItem[];
  };
}

export interface BTCPayInvoice {
  id: string;
  checkoutLink: string;
  status: string;
  amount: string;
  currency: string;
  metadata: InvoiceMetadata;
  expirationTime: number;
  createdTime: number;
}

export interface InvoiceMetadata {
  userId: string;
  userEmail: string;
  planType: 'monthly' | 'yearly';
  platform: 'plex' | 'jellyfin';
}

export interface WebhookPayload {
  deliveryId: string;
  webhookId: string;
  originalDeliveryId: string;
  isRedelivery: boolean;
  type: string;
  timestamp: number;
  storeId: string;
  invoiceId: string;
  metadata?: InvoiceMetadata;
}

export interface WizarrInvitationResponse {
  code: string;
  expires: string;
  used: boolean;
}

export interface PaginationParams {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  pagination?: PaginationParams;
}

export type Platform = 'plex' | 'jellyfin';
export type SubscriptionStatus = 'active' | 'expired' | 'pending' | 'cancelled';
export type PaymentStatus = 'pending' | 'processing' | 'confirmed' | 'expired' | 'cancelled';
export type PlanType = 'monthly' | 'yearly';
export type MediaType = 'movie' | 'series';
export type UserRole = 'user' | 'admin';
