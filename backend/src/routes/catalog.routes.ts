/**
 * Catalog Routes
 * Browse movies and series
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { optionalAuth, authenticate, requireSubscription } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';
import { plexService } from '../services/plex.service.js';

export const catalogRouter = Router();

// Query parameters schema
const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  type: z.enum(['movie', 'series', 'all']).default('all'),
  genre: z.string().optional(),
  year: z.coerce.number().int().optional(),
  search: z.string().optional(),
  sort: z.enum(['title', 'year', 'rating', 'addedAt']).default('addedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

/**
 * GET /api/catalog
 * Get paginated list of media items
 */
catalogRouter.get('/', optionalAuth, asyncHandler(async (req: Request, res: Response) => {
  const query = listQuerySchema.parse(req.query);
  const { page, limit, type, genre, year, search, sort, order } = query;

  // Build where clause
  const where: Record<string, unknown> = {};

  if (type !== 'all') {
    where.type = type;
  }

  if (genre) {
    where.genres = { has: genre };
  }

  if (year) {
    where.year = year;
  }

  if (search) {
    where.title = { contains: search, mode: 'insensitive' };
  }

  // Get total count
  const total = await prisma.mediaItem.count({ where });

  // Get items
  const items = await prisma.mediaItem.findMany({
    where,
    orderBy: { [sort]: order },
    skip: (page - 1) * limit,
    take: limit,
    select: {
      id: true,
      plexId: true,
      title: true,
      year: true,
      posterUrl: true,
      type: true,
      rating: true,
      genres: true,
    },
  });

  res.json({
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}));

/**
 * GET /api/catalog/featured
 * Get featured/recent items for homepage
 */
catalogRouter.get('/featured', asyncHandler(async (req: Request, res: Response) => {
  const [recentMovies, recentSeries, topRated] = await Promise.all([
    // Recent movies
    prisma.mediaItem.findMany({
      where: { type: 'movie' },
      orderBy: { addedAt: 'desc' },
      take: 12,
      select: {
        id: true,
        plexId: true,
        title: true,
        year: true,
        posterUrl: true,
        backdropUrl: true,
        type: true,
        rating: true,
      },
    }),
    // Recent series
    prisma.mediaItem.findMany({
      where: { type: 'series' },
      orderBy: { addedAt: 'desc' },
      take: 12,
      select: {
        id: true,
        plexId: true,
        title: true,
        year: true,
        posterUrl: true,
        type: true,
        rating: true,
      },
    }),
    // Top rated
    prisma.mediaItem.findMany({
      where: { rating: { not: null } },
      orderBy: { rating: 'desc' },
      take: 12,
      select: {
        id: true,
        plexId: true,
        title: true,
        year: true,
        posterUrl: true,
        type: true,
        rating: true,
      },
    }),
  ]);

  // Pick a random movie with backdrop for hero
  const heroItems = await prisma.mediaItem.findMany({
    where: {
      backdropUrl: { not: null },
      synopsis: { not: null },
    },
    take: 5,
    orderBy: { addedAt: 'desc' },
    select: {
      id: true,
      plexId: true,
      title: true,
      year: true,
      backdropUrl: true,
      synopsis: true,
      type: true,
      rating: true,
      genres: true,
    },
  });

  res.json({
    hero: heroItems[Math.floor(Math.random() * heroItems.length)] || null,
    recentMovies,
    recentSeries,
    topRated,
  });
}));

/**
 * GET /api/catalog/genres
 * Get list of all genres
 */
catalogRouter.get('/genres', asyncHandler(async (req: Request, res: Response) => {
  const items = await prisma.mediaItem.findMany({
    select: { genres: true },
  });

  // Extract unique genres
  const genreSet = new Set<string>();
  items.forEach((item) => {
    item.genres.forEach((genre) => genreSet.add(genre));
  });

  const genres = Array.from(genreSet).sort();

  res.json({ genres });
}));

/**
 * GET /api/catalog/stats
 * Get catalog statistics
 */
catalogRouter.get('/stats', asyncHandler(async (req: Request, res: Response) => {
  const [movieCount, seriesCount, lastSync] = await Promise.all([
    prisma.mediaItem.count({ where: { type: 'movie' } }),
    prisma.mediaItem.count({ where: { type: 'series' } }),
    prisma.syncLog.findFirst({
      where: { type: 'catalog', status: 'success' },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  res.json({
    movies: movieCount,
    series: seriesCount,
    total: movieCount + seriesCount,
    lastSync: lastSync?.createdAt || null,
  });
}));

/**
 * GET /api/catalog/:id
 * Get detailed info for a single item
 */
catalogRouter.get('/:id', optionalAuth, asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const item = await prisma.mediaItem.findUnique({
    where: { id },
  });

  if (!item) {
    throw new ApiError(404, 'Media item not found');
  }

  // Get similar items (same genre)
  const similar = item.genres.length > 0
    ? await prisma.mediaItem.findMany({
        where: {
          id: { not: item.id },
          type: item.type,
          genres: { hasSome: item.genres },
        },
        take: 6,
        select: {
          id: true,
          plexId: true,
          title: true,
          year: true,
          posterUrl: true,
          type: true,
          rating: true,
        },
      })
    : [];

  res.json({
    item,
    similar,
  });
}));

/**
 * GET /api/catalog/:id/watch
 * Get watch URL for a media item (requires subscription)
 */
catalogRouter.get(
  '/:id/watch',
  authenticate,
  requireSubscription,
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!req.user) {
      throw new ApiError(401, 'Not authenticated');
    }

    const item = await prisma.mediaItem.findUnique({
      where: { id },
    });

    if (!item) {
      throw new ApiError(404, 'Media item not found');
    }

    const platform = req.user.subscriptionPlatform;

    let watchUrl: string;

    if (platform === 'plex') {
      // Plex URL
      const serverId = process.env.PLEX_SERVER_ID || '';
      watchUrl = `https://app.plex.tv/desktop/#!/server/${serverId}/details?key=%2Flibrary%2Fmetadata%2F${item.plexId}`;
    } else if (platform === 'jellyfin') {
      // Jellyfin URL - use title search as fallback
      const jellyfinUrl = process.env.JELLYFIN_SERVER_URL || '';
      // Note: In production, you'd map plex IDs to jellyfin IDs
      // For now, redirect to search by title
      watchUrl = `${jellyfinUrl}/web/index.html#!/search.html?query=${encodeURIComponent(item.title)}`;
    } else {
      throw new ApiError(400, 'No platform configured');
    }

    res.json({
      watchUrl,
      platform,
      item: {
        id: item.id,
        title: item.title,
      },
    });
  })
);
