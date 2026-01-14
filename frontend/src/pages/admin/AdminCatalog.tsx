import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Film, Tv, Clock, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';
import { catalogApi } from '../../services/api';

export default function AdminCatalog() {
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ['catalog', 'stats'],
    queryFn: () => catalogApi.getStats().then((res) => res.data),
  });

  const { data: logs } = useQuery({
    queryKey: ['admin', 'catalog', 'logs'],
    queryFn: () => adminApi.getSyncLogs().then((res) => res.data),
  });

  const syncMutation = useMutation({
    mutationFn: () => adminApi.syncCatalog(),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'catalog'] });
      toast.success(`Sync terminée: ${response.data.added} ajoutés, ${response.data.updated} mis à jour`);
    },
    onError: () => toast.error('Erreur lors de la synchronisation'),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="heading-2 text-white">Catalogue</h1>
          <p className="text-text-secondary">Gestion et synchronisation du contenu</p>
        </div>
        <button
          onClick={() => syncMutation.mutate()}
          disabled={syncMutation.isPending}
          className="btn-primary"
        >
          {syncMutation.isPending ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Synchroniser maintenant
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-surface rounded-xl p-6 border border-background-tertiary">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
              <Film className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <div className="text-3xl font-bold text-white">{stats?.movies || 0}</div>
              <div className="text-text-secondary">Films</div>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-xl p-6 border border-background-tertiary">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center">
              <Tv className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <div className="text-3xl font-bold text-white">{stats?.series || 0}</div>
              <div className="text-text-secondary">Séries</div>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-xl p-6 border border-background-tertiary">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-success" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">
                {stats?.lastSync
                  ? new Date(stats.lastSync).toLocaleString('fr-FR')
                  : 'Jamais'}
              </div>
              <div className="text-text-secondary">Dernière sync</div>
            </div>
          </div>
        </div>
      </div>

      {/* Sync Logs */}
      <div className="bg-surface rounded-xl p-6 border border-background-tertiary">
        <h3 className="text-lg font-semibold text-white mb-4">Historique des synchronisations</h3>

        {logs?.logs?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-background-tertiary">
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Date</th>
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Type</th>
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Statut</th>
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Éléments</th>
                  <th className="text-left py-3 text-sm text-text-muted font-medium">Durée</th>
                </tr>
              </thead>
              <tbody>
                {logs.logs.slice(0, 20).map((log: any) => (
                  <tr key={log.id} className="border-b border-background-tertiary last:border-0">
                    <td className="py-3 text-white">
                      {new Date(log.createdAt).toLocaleString('fr-FR')}
                    </td>
                    <td className="py-3 text-text-secondary capitalize">{log.type}</td>
                    <td className="py-3">
                      {log.status === 'success' ? (
                        <span className="flex items-center gap-1 text-success">
                          <CheckCircle className="w-4 h-4" />
                          Succès
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-error">
                          <XCircle className="w-4 h-4" />
                          Erreur
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-text-secondary">{log.itemsCount || '-'}</td>
                    <td className="py-3 text-text-secondary">
                      {log.duration ? `${(log.duration / 1000).toFixed(1)}s` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-text-secondary">Aucun historique de synchronisation</p>
        )}
      </div>
    </div>
  );
}
