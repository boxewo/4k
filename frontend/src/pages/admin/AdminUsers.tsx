import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, MoreVertical, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', { page, search, status: statusFilter }],
    queryFn: () => adminApi.getUsers({ page, limit: 20, search, status: statusFilter }).then((res) => res.data),
  });

  const extendMutation = useMutation({
    mutationFn: ({ id, days }: { id: string; days: number }) => adminApi.extendSubscription(id, days),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      toast.success('Abonnement prolongé');
    },
    onError: () => toast.error('Erreur'),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => adminApi.revokeSubscription(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      toast.success('Abonnement révoqué');
    },
    onError: () => toast.error('Erreur'),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="heading-2 text-white">Utilisateurs</h1>
          <p className="text-text-secondary">{data?.pagination.total || 0} utilisateurs</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
          <input
            type="text"
            placeholder="Rechercher par email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-12 w-full"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input w-auto"
        >
          <option value="all">Tous les statuts</option>
          <option value="active">Actifs</option>
          <option value="expired">Expirés</option>
          <option value="pending">En attente</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-xl border border-background-tertiary overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : data?.users?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-background-tertiary bg-background">
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Email</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Plateforme</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Statut</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Expiration</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((user: any) => (
                  <tr key={user.id} className="border-b border-background-tertiary last:border-0 hover:bg-background/50">
                    <td className="py-4 px-6">
                      <div>
                        <div className="text-white font-medium">{user.email}</div>
                        <div className="text-sm text-text-muted">
                          {user._count.payments} paiement(s)
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      {user.subscriptionPlatform ? (
                        <span
                          className={`badge ${
                            user.subscriptionPlatform === 'plex' ? 'badge-plex' : 'badge-jellyfin'
                          }`}
                        >
                          {user.subscriptionPlatform}
                        </span>
                      ) : (
                        <span className="text-text-muted">-</span>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`badge ${
                          user.subscriptionStatus === 'active'
                            ? 'badge-success'
                            : user.subscriptionStatus === 'expired'
                            ? 'badge-error'
                            : 'badge-warning'
                        }`}
                      >
                        {user.subscriptionStatus}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-text-secondary">
                      {user.subscriptionEnd
                        ? new Date(user.subscriptionEnd).toLocaleDateString('fr-FR')
                        : '-'}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex gap-2">
                        <button
                          onClick={() => extendMutation.mutate({ id: user.id, days: 30 })}
                          className="p-2 text-text-secondary hover:text-success transition-colors"
                          title="Prolonger de 30 jours"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                        {user.subscriptionStatus === 'active' && (
                          <button
                            onClick={() => {
                              if (confirm('Révoquer cet abonnement ?')) {
                                revokeMutation.mutate(user.id);
                              }
                            }}
                            className="p-2 text-text-secondary hover:text-error transition-colors"
                            title="Révoquer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64 text-text-secondary">
            Aucun utilisateur trouvé
          </div>
        )}
      </div>

      {/* Pagination */}
      {data?.pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="btn-secondary disabled:opacity-50"
          >
            Précédent
          </button>
          <span className="flex items-center px-4 text-text-secondary">
            Page {page} / {data.pagination.totalPages}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= data.pagination.totalPages}
            className="btn-secondary disabled:opacity-50"
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}
