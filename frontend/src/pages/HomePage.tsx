import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Star, ChevronRight, Film, Tv, Users, Zap, Shield, Clock } from 'lucide-react';
import { catalogApi } from '../services/api';
import MediaRow from '../components/MediaRow';

export default function HomePage() {
  const { data: featured } = useQuery({
    queryKey: ['catalog', 'featured'],
    queryFn: () => catalogApi.getFeatured().then((res) => res.data),
  });

  const { data: stats } = useQuery({
    queryKey: ['catalog', 'stats'],
    queryFn: () => catalogApi.getStats().then((res) => res.data),
  });

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[80vh] min-h-[600px] flex items-center">
        {/* Background */}
        {featured?.hero ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${featured.hero.backdropUrl})`,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-background" />
        )}

        <div className="relative container-custom">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-2xl"
          >
            {featured?.hero ? (
              <>
                <div className="flex items-center gap-2 mb-4">
                  {featured.hero.type === 'movie' ? (
                    <Film className="w-5 h-5 text-primary" />
                  ) : (
                    <Tv className="w-5 h-5 text-primary" />
                  )}
                  <span className="text-sm text-text-secondary uppercase tracking-wider">
                    {featured.hero.type === 'movie' ? 'Film' : 'Série'} • {featured.hero.year}
                  </span>
                </div>
                <h1 className="heading-1 text-white mb-4">{featured.hero.title}</h1>
                <div className="flex items-center gap-4 mb-6">
                  {featured.hero.rating && (
                    <div className="flex items-center gap-1">
                      <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                      <span className="font-medium">{featured.hero.rating}</span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    {featured.hero.genres?.slice(0, 3).map((genre: string) => (
                      <span
                        key={genre}
                        className="px-2 py-1 text-xs bg-white/10 rounded"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-lg text-text-secondary mb-8 line-clamp-3">
                  {featured.hero.synopsis}
                </p>
              </>
            ) : (
              <>
                <h1 className="heading-1 text-white mb-6">
                  Votre bibliothèque de streaming
                  <span className="text-primary"> personnelle</span>
                </h1>
                <p className="text-xl text-text-secondary mb-8">
                  Accédez à des milliers de films et séries via Plex ou Jellyfin.
                  Choisissez votre plateforme préférée.
                </p>
              </>
            )}
            <div className="flex flex-wrap gap-4">
              <Link to="/catalogue" className="btn-primary text-lg px-8 py-4">
                <Play className="w-5 h-5" />
                Explorer le catalogue
              </Link>
              <Link to="/pricing" className="btn-secondary text-lg px-8 py-4">
                Voir les tarifs
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 border-b border-background-tertiary">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <Film className="w-10 h-10 text-primary mx-auto mb-3" />
              <div className="text-3xl font-bold text-white mb-1">
                {stats?.movies || '500+'}
              </div>
              <div className="text-text-secondary">Films</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-center"
            >
              <Tv className="w-10 h-10 text-primary mx-auto mb-3" />
              <div className="text-3xl font-bold text-white mb-1">
                {stats?.series || '100+'}
              </div>
              <div className="text-text-secondary">Séries</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-center"
            >
              <Users className="w-10 h-10 text-primary mx-auto mb-3" />
              <div className="text-3xl font-bold text-white mb-1">4K</div>
              <div className="text-text-secondary">Qualité max</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="text-center"
            >
              <Zap className="w-10 h-10 text-primary mx-auto mb-3" />
              <div className="text-3xl font-bold text-white mb-1">2</div>
              <div className="text-text-secondary">Plateformes</div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Recent Movies */}
      {featured?.recentMovies && featured.recentMovies.length > 0 && (
        <MediaRow title="Films récents" items={featured.recentMovies} />
      )}

      {/* Recent Series */}
      {featured?.recentSeries && featured.recentSeries.length > 0 && (
        <MediaRow title="Séries récentes" items={featured.recentSeries} />
      )}

      {/* Top Rated */}
      {featured?.topRated && featured.topRated.length > 0 && (
        <MediaRow title="Les mieux notés" items={featured.topRated} />
      )}

      {/* Platforms Section */}
      <section className="py-20 bg-surface">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="heading-2 text-white mb-4">
              Choisissez votre plateforme
            </h2>
            <p className="text-text-secondary text-lg max-w-2xl mx-auto">
              Même contenu, différentes interfaces. Sélectionnez celle qui vous convient le mieux.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Plex */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-background rounded-2xl p-8 border border-plex/30 hover:border-plex transition-colors"
            >
              <div className="w-16 h-16 rounded-xl bg-plex/20 flex items-center justify-center mb-6">
                <span className="text-2xl font-bold text-plex">P</span>
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Plex</h3>
              <p className="text-text-secondary mb-6">
                Interface élégante avec fonctionnalités avancées pour une expérience premium.
              </p>
              <ul className="space-y-3">
                {['Applications mobiles et TV', 'Synchronisation hors-ligne', 'Collections personnalisées', 'Interface moderne'].map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-text-secondary">
                    <div className="w-5 h-5 rounded-full bg-plex/20 flex items-center justify-center">
                      <ChevronRight className="w-3 h-3 text-plex" />
                    </div>
                    {feature}
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Jellyfin */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-background rounded-2xl p-8 border border-jellyfin/30 hover:border-jellyfin transition-colors"
            >
              <div className="w-16 h-16 rounded-xl bg-jellyfin/20 flex items-center justify-center mb-6">
                <span className="text-2xl font-bold text-jellyfin">J</span>
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Jellyfin</h3>
              <p className="text-text-secondary mb-6">
                Solution open-source légère et personnalisable sans compte externe.
              </p>
              <ul className="space-y-3">
                {['Aucun compte externe requis', 'Interface personnalisable', 'Léger et rapide', '100% open-source'].map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-text-secondary">
                    <div className="w-5 h-5 rounded-full bg-jellyfin/20 flex items-center justify-center">
                      <ChevronRight className="w-3 h-3 text-jellyfin" />
                    </div>
                    {feature}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="heading-2 text-white mb-4">Pourquoi nous choisir ?</h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center p-6"
            >
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Shield className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Paiement sécurisé</h3>
              <p className="text-text-secondary">
                Paiement en crypto-monnaie via BTCPay Server. Anonyme et sécurisé.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-center p-6"
            >
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Clock className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Accès instantané</h3>
              <p className="text-text-secondary">
                Recevez votre invitation immédiatement après confirmation du paiement.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-center p-6"
            >
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Zap className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Qualité 4K</h3>
              <p className="text-text-secondary">
                Profitez de vos contenus préférés en haute qualité selon votre connexion.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent">
        <div className="container-custom text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="heading-2 text-white mb-6">
              Prêt à commencer ?
            </h2>
            <p className="text-xl text-text-secondary mb-8 max-w-2xl mx-auto">
              Rejoignez notre communauté et accédez à une bibliothèque de contenus premium.
            </p>
            <Link to="/pricing" className="btn-primary text-lg px-10 py-4">
              Voir les offres
              <ChevronRight className="w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
