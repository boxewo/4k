import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, Play } from 'lucide-react';

interface MediaItem {
  id: string;
  plexId: string;
  title: string;
  year?: number;
  posterUrl?: string | null;
  type: 'movie' | 'series';
  rating?: number | null;
  genres?: string[];
}

interface MediaCardProps {
  item: MediaItem;
  index?: number;
}

export default function MediaCard({ item, index = 0 }: MediaCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Link to={`/film/${item.id}`} className="group block">
        <div className="media-card aspect-[2/3] bg-surface-elevated relative">
          {item.posterUrl ? (
            <img
              src={item.posterUrl}
              alt={item.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-background-tertiary">
              <span className="text-4xl font-bold text-text-muted">
                {item.title.charAt(0)}
              </span>
            </div>
          )}

          {/* Overlay on hover */}
          <div className="media-card-overlay">
            <div className="w-full">
              <div className="flex items-center gap-2 mb-2">
                {item.rating && (
                  <div className="flex items-center gap-1 text-sm">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span>{item.rating}</span>
                  </div>
                )}
                <span className="text-xs text-text-secondary">
                  {item.type === 'movie' ? 'Film' : 'Série'}
                </span>
                {item.year && (
                  <span className="text-xs text-text-secondary">• {item.year}</span>
                )}
              </div>
              <h3 className="font-semibold text-white line-clamp-2">{item.title}</h3>
            </div>
          </div>

          {/* Play button on hover */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center shadow-lg transform scale-75 group-hover:scale-100 transition-transform">
              <Play className="w-6 h-6 text-background fill-background ml-1" />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

// Skeleton loading component
export function MediaCardSkeleton() {
  return (
    <div className="aspect-[2/3] rounded-lg overflow-hidden">
      <div className="w-full h-full skeleton" />
    </div>
  );
}
