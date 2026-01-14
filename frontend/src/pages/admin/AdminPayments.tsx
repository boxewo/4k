import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../services/api';

export default function AdminPayments() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'payments', { page, status: statusFilter }],
    queryFn: () => adminApi.getPayments({ page, limit: 20, status: statusFilter }).then((res) => res.data),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="heading-2 text-white">Paiements</h1>
          <p className="text-text-secondary">{data?.pagination.total || 0} paiements</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input w-auto"
        >
          <option value="all">Tous les statuts</option>
          <option value="confirmed">Confirmés</option>
          <option value="pending">En attente</option>
          <option value="expired">Expirés</option>
          <option value="cancelled">Annulés</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-xl border border-background-tertiary overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : data?.payments?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-background-tertiary bg-background">
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Email</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Plan</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Plateforme</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Montant</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Statut</th>
                  <th className="text-left py-4 px-6 text-sm text-text-muted font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.payments.map((payment: any) => (
                  <tr key={payment.id} className="border-b border-background-tertiary last:border-0 hover:bg-background/50">
                    <td className="py-4 px-6 text-white">{payment.user.email}</td>
                    <td className="py-4 px-6 text-white capitalize">{payment.planType}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`badge ${
                          payment.platform === 'plex' ? 'badge-plex' : 'badge-jellyfin'
                        }`}
                      >
                        {payment.platform}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-white">
                      {payment.amount} {payment.currency}
                    </td>
                    <td className="py-4 px-6">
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
                    <td className="py-4 px-6 text-text-secondary">
                      {new Date(payment.createdAt).toLocaleString('fr-FR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64 text-text-secondary">
            Aucun paiement trouvé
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
