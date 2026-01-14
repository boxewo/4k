import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Users, CreditCard, Film, Tv, RefreshCw } from 'lucide-react';
import { adminApi } from '../../services/api';

export default function AdminDashboard() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => adminApi.getDashboard().then((res) => res.data),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="heading-2 text-white">Dashboard</h1>
          <p className="text-text-secondary">Vue d'ensemble de votre service</p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary">
          <RefreshCw className="w-4 h-4" />
          Actualiser
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-surface rounded-xl p-6 border border-background-tertiary"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <span className="text-sm text-success">+{data?.users.active || 0} actifs</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{data?.users.total || 0}</h3>
          <p className="text-text-secondary text-sm">Utilisateurs totaux</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-surface rounded-xl p-6 border border-background-tertiary"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center">
              <CreditCard className="w-6 h-6 text-success" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">
            {data?.revenue.month || 0}€
          </h3>
          <p className="text-text-secondary text-sm">Revenus du mois</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-surface rounded-xl p-6 border border-background-tertiary"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
              <Film className="w-6 h-6 text-blue-500" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{data?.catalog.movies || 0}</h3>
          <p className="text-text-secondary text-sm">Films</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-surface rounded-xl p-6 border border-background-tertiary"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center">
              <Tv className="w-6 h-6 text-purple-500" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{data?.catalog.series || 0}</h3>
          <p className="text-text-secondary text-sm">Séries</p>
        </motion.div>
      </div>

      {/* Platform Distribution */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-surface rounded-xl p-6 border border-background-tertiary"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Répartition des plateformes</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-text-secondary">Plex</span>
                <span className="text-plex font-medium">{data?.platforms.plex || 0}</span>
              </div>
              <div className="h-2 bg-background rounded-full overflow-hidden">
                <div
                  className="h-full bg-plex rounded-full"
                  style={{
                    width: `${
                      ((data?.platforms.plex || 0) /
                        ((data?.platforms.plex || 0) + (data?.platforms.jellyfin || 0) || 1)) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-text-secondary">Jellyfin</span>
                <span className="text-jellyfin font-medium">{data?.platforms.jellyfin || 0}</span>
              </div>
              <div className="h-2 bg-background rounded-full overflow-hidden">
                <div
                  className="h-full bg-jellyfin rounded-full"
                  style={{
                    width: `${
                      ((data?.platforms.jellyfin || 0) /
                        ((data?.platforms.plex || 0) + (data?.platforms.jellyfin || 0) || 1)) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-surface rounded-xl p-6 border border-background-tertiary"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Statut des abonnements</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-background rounded-xl">
              <div className="text-2xl font-bold text-success">{data?.users.active || 0}</div>
              <div className="text-sm text-text-secondary">Actifs</div>
            </div>
            <div className="text-center p-4 bg-background rounded-xl">
              <div className="text-2xl font-bold text-error">{data?.users.expired || 0}</div>
              <div className="text-sm text-text-secondary">Expirés</div>
            </div>
            <div className="text-center p-4 bg-background rounded-xl">
              <div className="text-2xl font-bold text-warning">{data?.users.pending || 0}</div>
              <div className="text-sm text-text-secondary">En attente</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Payments */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="bg-surface rounded-xl p-6 border border-background-tertiary"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Paiements récents</h3>
        {data?.recentPayments?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-background-tertiary">
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Email</th>
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Plan</th>
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Plateforme</th>
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Montant</th>
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recentPayments.map((payment: any) => (
                  <tr key={payment.id} className="border-b border-background-tertiary last:border-0">
                    <td className="py-3 text-white">{payment.email}</td>
                    <td className="py-3 text-white capitalize">{payment.planType}</td>
                    <td className="py-3">
                      <span
                        className={`badge ${
                          payment.platform === 'plex' ? 'badge-plex' : 'badge-jellyfin'
                        }`}
                      >
                        {payment.platform}
                      </span>
                    </td>
                    <td className="py-3 text-white">{payment.amount}€</td>
                    <td className="py-3 text-text-secondary">
                      {new Date(payment.confirmedAt).toLocaleDateString('fr-FR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-text-secondary">Aucun paiement récent</p>
        )}
      </motion.div>
    </div>
  );
}
