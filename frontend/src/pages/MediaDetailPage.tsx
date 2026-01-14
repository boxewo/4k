import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Play, Star, Clock, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { catalogApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import MediaCard from '../components/MediaCard';
import SubscribeModal from '../components/SubscribeModal';
import { useState } from 'react';

export default function MediaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, user } = useAuthStore();
  const [showModal, setShowModal] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['catalog', id],
    queryFn: () => catalogApi.getById(id!).then((res) => res.data),
    enabled: !!id,
  });

  const watchMutation = useMutation({
    mutationFn: () => catalogApi.getWatchUrl(id!),
    onSuccess: (response) => {
      window.open(response.data.watchUrl, '_blank');
    },
    onError: () => {
      toast.error('Erreur lors de la redirection');
    },
  });

  const handleWatch = () => {
    if (!isAuthenticated) {
      setShowModal(true);
      return;
    }

    if (user?.subscriptionStatus !== 'active') {
      setShowModal(true);
      return;
    }

    watchMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data?.item) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-text-secondary text-lg mb-4">Contenu non trouvé</p>
          <Link to="/catalogue" className="btn-primary">
            Retour au catalogue
          </Link>
        </div>
      </div>
    );
  }

  const { item, similar } = data;
  const platformName = user?.subscriptionPlatform === 'jellyfin' ? 'Jellyfin' : 'Plex';

  return (
    <>
      <div className="min-h-screen">
        {/* Hero with backdrop */}
        <div className="relative h-[60vh] min-h-[400px]">
          {item.backdropUrl ? (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${item.backdropUrl})` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
            </div>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-background" />
          )}

          {/* Back button */}
          <Link
            to="/catalogue"
            className="absolute top-6 left-6 flex items-center gap-2 text-text-secondary hover:text-white transition-colors z-10"
          >
            <ArrowLeft className="w-5 h-5" />
            Retour
          </Link>

          {/* Content */}
          <div className="absolute bottom-0 left-0 right-0 container-custom pb-8">
            <div className="flex flex-col md:flex-row gap-8">
              {/* Poster */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-shrink-0"
              >
                <div className="w-48 md:w-64 aspect-[2/3] rounded-lg overflow-hidden shadow-2xl">
                  {item.posterUrl ? (
                    <img
                      src={item.posterUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-surface-elevated flex items-center justify-center">
                      <span className="text-4xl font-bold text-text-muted">
                        {item.title.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="flex-1"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="badge bg-primary/20 text-primary">
                    {item.type === 'movie' ? 'Film' : 'Série'}
                  </span>
                  {item.year && (
                    <span className="text-text-secondary">{item.year}</span>
                  )}
                </div>

                <h1 className="heading-1 text-white mb-4">{item.title}</h1>

                <div className="flex flex-wrap items-center gap-4 mb-6">
                  {item.rating && (
                    <div className="flex items-center gap-1.5">
                      <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                      <span className="font-semibold">{item.rating}/10</span>
                    </div>
                  )}
                  {item.duration && (
                    <div className="flex items-center gap-1.5 text-text-secondary">
                      <Clock className="w-5 h-5" />
                      <span>{item.duration} min</span>
                    </div>
                  )}
                  {item.director && (
                    <span className="text-text-secondary">
                      Réalisé par {item.director}
                    </span>
                  )}
                </div>

                {item.genres && item.genres.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-6">
                    {item.genres.map((genre: string) => (
                      <span
                        key={genre}
                        className="px-3 py-1 text-sm bg-white/10 rounded-full"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  onClick={handleWatch}
                  disabled={watchMutation.isPending}
                  className="btn-primary text-lg px-8 py-4"
                >
                  <Play className="w-5 h-5" />
                  {isAuthenticated && user?.subscriptionStatus === 'active'
                    ? `Regarder sur ${platformName}`
                    : 'Regarder'}
                  {watchMutation.isPending && (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                </button>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Synopsis and details */}
        <div className="container-custom py-12">
          <div className="grid lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2">
              <h2 className="text-xl font-semibold text-white mb-4">Synopsis</h2>
              <p className="text-text-secondary leading-relaxed">
                {item.synopsis || 'Aucun synopsis disponible.'}
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-white mb-4">Informations</h2>
              <dl className="space-y-3">
                {item.studio && (
                  <div>
                    <dt className="text-sm text-text-muted">Studio</dt>
                    <dd className="text-white">{item.studio}</dd>
                  </div>
                )}
                {item.cast && item.cast.length > 0 && (
                  <div>
                    <dt className="text-sm text-text-muted">Casting</dt>
                    <dd className="text-white">{item.cast.join(', ')}</dd>
                  </div>
                )}
                {item.addedAt && (
                  <div>
                    <dt className="text-sm text-text-muted">Ajouté le</dt>
                    <dd className="text-white">
                      {new Date(item.addedAt).toLocaleDateString('fr-FR')}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* Similar */}
          {similar && similar.length > 0 && (
            <div className="mt-16">
              <h2 className="text-xl font-semibold text-white mb-6">Titres similaires</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {similar.map((item: any, index: number) => (
                  <MediaCard key={item.id} item={item} index={index} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subscribe Modal */}
      <SubscribeModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </>
  );
}
