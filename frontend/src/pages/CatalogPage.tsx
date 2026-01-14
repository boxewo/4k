
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { catalogApi } from '../services/api';
import MediaCard, { MediaCardSkeleton } from '../components/MediaCard';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Get params from URL
  const page = parseInt(searchParams.get('page') || '1');
  const type = searchParams.get('type') || 'all';
  const genre = searchParams.get('genre') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'addedAt';

  // Fetch catalog
  const { data, isLoading } = useQuery({
    queryKey: ['catalog', { page, type, genre, search, sort }],
    queryFn: () =>
      catalogApi.getAll({ page, limit: 24, type, genre, search, sort }).then((res) => res.data),
  });

  // Fetch genres
  const { data: genresData } = useQuery({
    queryKey: ['catalog', 'genres'],
    queryFn: () => catalogApi.getGenres().then((res) => res.data),
  });

  const updateParams = (updates: Record<string, string>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        newParams.set(key, value);
      } else {
        newParams.delete(key);
      }
    });
    // Reset page when filters change
    if (!updates.page) {
      newParams.set('page', '1');
    }
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchParams({ page: '1' });
  };

  const hasActiveFilters = type !== 'all' || genre || search;

  return (
    <div className="min-h-screen py-8">
      <div className="container-custom">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="heading-2 text-white mb-2">Catalogue</h1>
          <p className="text-text-secondary">
            {data?.pagination.total || 0} titres disponibles
          </p>
        </motion.div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
            <input
              type="text"
              placeholder="Rechercher un titre..."
              value={search}
              onChange={(e) => updateParams({ search: e.target.value })}
              className="input pl-12 pr-4"
            />
            {search && (
              <button
                onClick={() => updateParams({ search: '' })}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Filter bar */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Type filter */}
            <select
              value={type}
              onChange={(e) => updateParams({ type: e.target.value })}
              className="input w-auto min-w-[140px]"
            >
              <option value="all">Tous les types</option>
              <option value="movie">Films</option>
              <option value="series">Séries</option>
            </select>

            {/* Genre filter */}
            <select
              value={genre}
              onChange={(e) => updateParams({ genre: e.target.value })}
              className="input w-auto min-w-[160px]"
            >
              <option value="">Tous les genres</option>
              {genresData?.genres?.map((g: string) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            {/* Sort */}
            <select
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="input w-auto min-w-[180px]"
            >
              <option value="addedAt">Date d'ajout</option>
              <option value="title">Alphabétique</option>
              <option value="year">Année</option>
              <option value="rating">Note</option>
            </select>

            {/* Clear filters */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-2 px-4 py-2 text-sm text-text-secondary hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
                Effacer les filtres
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 24 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : data?.items?.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {data.items.map((item: any, index: number) => (
                <MediaCard key={item.id} item={item} index={index} />
              ))}
            </div>

            {/* Pagination */}
            {data.pagination.totalPages > 1 && (
              <div className="mt-12 flex justify-center gap-2">
                <button
                  onClick={() => updateParams({ page: String(page - 1) })}
                  disabled={page <= 1}
                  className="btn-secondary disabled:opacity-50"
                >
                  Précédent
                </button>
                <div className="flex items-center gap-2">
                  {Array.from({ length: Math.min(5, data.pagination.totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (data.pagination.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= data.pagination.totalPages - 2) {
                      pageNum = data.pagination.totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => updateParams({ page: String(pageNum) })}
                        className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                          page === pageNum
                            ? 'bg-primary text-white'
                            : 'bg-surface-elevated text-text-secondary hover:text-white'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => updateParams({ page: String(page + 1) })}
                  disabled={page >= data.pagination.totalPages}
                  className="btn-secondary disabled:opacity-50"
                >
                  Suivant
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-20">
            <p className="text-text-secondary text-lg mb-4">Aucun résultat trouvé</p>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="btn-primary">
                Effacer les filtres
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
