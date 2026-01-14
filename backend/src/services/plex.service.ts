/**
 * Plex API Service
 * Handles communication with Plex Media Server for catalog sync
 */

import axios, { AxiosInstance } from 'axios';
import { prisma } from '../utils/prisma.js';
import { logger } from '../utils/logger.js';

interface PlexMediaItem {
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

interface PlexLibraryResponse {
  MediaContainer: {
    size: number;
    Metadata?: PlexMediaItem[];
  };
}

class PlexService {
  private client: AxiosInstance;
  private serverUrl: string;
  private token: string;
  private librarySectionId: string;
  private serverId: string;

  constructor() {
    this.serverUrl = process.env.PLEX_SERVER_URL || '';
    this.token = process.env.PLEX_TOKEN || '';
    this.librarySectionId = process.env.PLEX_LIBRARY_SECTION_ID || '1';
    this.serverId = process.env.PLEX_SERVER_ID || '';

    this.client = axios.create({
      baseURL: this.serverUrl,
      headers: {
        Accept: 'application/json',
        'X-Plex-Token': this.token,
      },
      timeout: 30000,
    });
  }

  /**
   * Get all media items from Plex library
   */
  async getAllMedia(): Promise<PlexMediaItem[]> {
    try {
      // Get movies
      const moviesResponse = await this.client.get<PlexLibraryResponse>(
        `/library/sections/${this.librarySectionId}/all`
      );

      const movies = moviesResponse.data.MediaContainer.Metadata || [];
      logger.info(`Fetched ${movies.length} items from Plex library`);

      return movies;
    } catch (error) {
      logger.error('Failed to fetch Plex library:', error);
      throw error;
    }
  }

  /**
   * Get detailed metadata for a specific item
   */
  async getMediaDetails(ratingKey: string): Promise<PlexMediaItem | null> {
    try {
      const response = await this.client.get<PlexLibraryResponse>(
        `/library/metadata/${ratingKey}`
      );

      const metadata = response.data.MediaContainer.Metadata;
      return metadata ? metadata[0] : null;
    } catch (error) {
      logger.error(`Failed to fetch Plex item ${ratingKey}:`, error);
      return null;
    }
  }

  /**
   * Sync Plex library to database
   */
  async syncLibrary(): Promise<{ added: number; updated: number; total: number }> {
    const startTime = Date.now();
    let added = 0;
    let updated = 0;

    try {
      const mediaItems = await this.getAllMedia();

      for (const item of mediaItems) {
        const mediaData = {
          plexId: item.ratingKey,
          title: item.title,
          year: item.year || null,
          posterUrl: item.thumb ? `${this.serverUrl}${item.thumb}?X-Plex-Token=${this.token}` : null,
          backdropUrl: item.art ? `${this.serverUrl}${item.art}?X-Plex-Token=${this.token}` : null,
          synopsis: item.summary || null,
          genres: item.Genre?.map((g) => g.tag) || [],
          rating: item.rating ? parseFloat(item.rating.toString()) : null,
          duration: item.duration ? Math.round(item.duration / 60000) : null, // Convert ms to minutes
          type: item.type === 'show' ? 'series' : 'movie',
          director: item.Director?.[0]?.tag || null,
          cast: item.Role?.slice(0, 10).map((r) => r.tag) || [],
          studio: item.studio || null,
          addedAt: item.addedAt ? new Date(item.addedAt * 1000) : null,
          lastSynced: new Date(),
        } as const;

        const existing = await prisma.mediaItem.findUnique({
          where: { plexId: item.ratingKey },
        });

        if (existing) {
          await prisma.mediaItem.update({
            where: { plexId: item.ratingKey },
            data: mediaData,
          });
          updated++;
        } else {
          await prisma.mediaItem.create({
            data: mediaData,
          });
          added++;
        }
      }

      const duration = Date.now() - startTime;

      // Log sync result
      await prisma.syncLog.create({
        data: {
          type: 'catalog',
          status: 'success',
          itemsCount: mediaItems.length,
          duration,
        },
      });

      logger.info(`Plex sync completed: ${added} added, ${updated} updated, ${mediaItems.length} total`);

      return { added, updated, total: mediaItems.length };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      await prisma.syncLog.create({
        data: {
          type: 'catalog',
          status: 'error',
          errorMessage,
          duration,
        },
      });

      logger.error('Plex sync failed:', error);
      throw error;
    }
  }

  /**
   * Get Plex watch URL for a media item
   */
  getWatchUrl(plexId: string): string {
    return `https://app.plex.tv/desktop/#!/server/${this.serverId}/details?key=%2Flibrary%2Fmetadata%2F${plexId}`;
  }

  /**
   * Get server info
   */
  async getServerInfo(): Promise<{ name: string; version: string } | null> {
    try {
      const response = await this.client.get('/');
      const container = response.data.MediaContainer;
      return {
        name: container.friendlyName,
        version: container.version,
      };
    } catch (error) {
      logger.error('Failed to get Plex server info:', error);
      return null;
    }
  }

  /**
   * Test connection to Plex server
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.client.get('/');
      return true;
    } catch {
      return false;
    }
  }
}

export const plexService = new PlexService();
export default plexService;
