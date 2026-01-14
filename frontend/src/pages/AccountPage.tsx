import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CreditCard, Calendar, RefreshCw, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';

export default function AccountPage() {
  const { updateUser } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['user', 'profile'],
    queryFn: () => userApi.getProfile().then((res) => res.data),
  });

  const { data: payments } = useQuery({
    queryKey: ['user', 'payments'],
    queryFn: () => userApi.getPayments().then((res) => res.data),
  });

  const { data: subscription } = useQuery({
    queryKey: ['user', 'subscription'],
    queryFn: () => userApi.getSubscription().then((res) => res.data),
  });

  const changePlatformMutation = useMutation({
    mutationFn: (platform: string) => userApi.changePlatform(platform),
    onSuccess: (_response, platform) => {
      updateUser({ subscriptionPlatform: platform as 'plex' | 'jellyfin' });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast.success('Plateforme modifiée');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur');
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const userData = profile?.user;
  const isActive = userData?.subscriptionStatus === 'active';

  return (
    <div className="min-h-screen py-12">
      <div className="container-custom max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="heading-2 text-white mb-8">Mon compte</h1>

          <div className="grid gap-6">
            {/* Profile Card */}
            <div className="bg-surface rounded-2xl p-6 border border-background-tertiary">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center">
                  <span className="text-2xl font-bold text-white">
                    {userData?.email.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white">{userData?.email}</h2>
                  <p className="text-text-secondary">
                    Membre depuis {new Date(userData?.createdAt).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>
            </div>

            {/* Subscription Card */}
            <div className="bg-surface rounded-2xl p-6 border border-background-tertiary">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Abonnement
              </h3>

              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-background rounded-xl">
                  <p className="text-sm text-text-muted mb-1">Statut</p>
                  <p className={`font-semibold ${isActive ? 'text-success' : 'text-error'}`}>
                    {isActive ? 'Actif' : 'Inactif'}
                  </p>
                </div>
                <div className="p-4 bg-background rounded-xl">
                  <p className="text-sm text-text-muted mb-1">Plateforme</p>
                  <p className="font-semibold text-white capitalize">
                    {userData?.subscriptionPlatform || 'Non définie'}
                  </p>
                </div>
                <div className="p-4 bg-background rounded-xl">
                  <p className="text-sm text-text-muted mb-1">Expire le</p>
                  <p className="font-semibold text-white">
                    {userData?.subscriptionEnd
                      ? new Date(userData.subscriptionEnd).toLocaleDateString('fr-FR')
                      : '-'}
                  </p>
                </div>
                <div className="p-4 bg-background rounded-xl">
                  <p className="text-sm text-text-muted mb-1">Jours restants</p>
                  <p className="font-semibold text-white">
                    {subscription?.daysRemaining ?? '-'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/pricing" className="btn-primary">
                  {isActive ? 'Renouveler' : "S'abonner"}
                </Link>
                {isActive && userData?.subscriptionPlatform && (
                  <button
                    onClick={() =>
                      changePlatformMutation.mutate(
                        userData.subscriptionPlatform === 'plex' ? 'jellyfin' : 'plex'
                      )
                    }
                    disabled={changePlatformMutation.isPending}
                    className="btn-secondary"
                  >
                    {changePlatformMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    Changer vers {userData.subscriptionPlatform === 'plex' ? 'Jellyfin' : 'Plex'}
                  </button>
                )}
              </div>
            </div>

            {/* Payment History */}
            <div className="bg-surface rounded-2xl p-6 border border-background-tertiary">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Historique des paiements
              </h3>

              {payments?.payments?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-background-tertiary">
                        <th className="text-left py-3 text-sm text-text-muted font-medium">Date</th>
                        <th className="text-left py-3 text-sm text-text-muted font-medium">Plan</th>
                        <th className="text-left py-3 text-sm text-text-muted font-medium">Montant</th>
                        <th className="text-left py-3 text-sm text-text-muted font-medium">Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.payments.map((payment: any) => (
                        <tr key={payment.id} className="border-b border-background-tertiary last:border-0">
                          <td className="py-3 text-white">
                            {new Date(payment.createdAt).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="py-3 text-white capitalize">{payment.planType}</td>
                          <td className="py-3 text-white">
                            {payment.amount} {payment.currency}
                          </td>
                          <td className="py-3">
                            <span
                              className={`badge ${
                                payment.status === 'confirmed'
                                  ? 'badge-success'
                                  : payment.status === 'pending'
                                  ? 'badge-warning'
                                  : 'badge-error'
                              }`}
                            >
                              {payment.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-text-secondary">Aucun paiement</p>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
